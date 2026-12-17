package com.noir.research.ai.context;

import com.noir.research.ai.retrieve.RetrievedChunk;
import com.noir.research.ai.token.TokenCounter;
import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.config.ChatModelProperties;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ContextAssembler {

    private static final Logger log = LoggerFactory.getLogger(ContextAssembler.class);

    private static final int HEADER_TOKEN_ALLOWANCE = 16;

    private final ChatModelProperties chatModelProperties;
    private final TokenCounter tokenCounter;

    public PromptContext assemble(String question,
                                  List<RetrievedChunk> chunks,
                                  int historyTokens) {
        int considered = chunks == null ? 0 : chunks.size();
        if (considered == 0) {
            return PromptContext.noEvidence(0);
        }

        List<RetrievedChunk> usable = chunks.stream()
                .filter(c -> c.score() >= chatModelProperties.minEvidenceScore())
                .sorted(Comparator.comparingDouble(RetrievedChunk::score).reversed())
                .toList();

        if (usable.isEmpty()) {
            log.debug("All {} retrieved chunks scored below the evidence floor {}",
                    considered, chatModelProperties.minEvidenceScore());
            return PromptContext.noEvidence(considered);
        }

        int budget = availableTokens(question, historyTokens);
        List<RetrievedChunk> admitted = admitWithinBudget(usable, budget);

        if (admitted.isEmpty()) {
            throw new ApiException(ErrorCode.CONTEXT_TOO_LARGE,
                    "This conversation has grown too long to include any source material. "
                            + "Start a new chat to continue.");
        }

        List<RetrievedChunk> ordered = admitted.stream()
                .sorted(Comparator.comparing(RetrievedChunk::documentId)
                        .thenComparingInt(RetrievedChunk::chunkIndex))
                .toList();

        return render(ordered, considered - ordered.size());
    }

    private int availableTokens(String question, int historyTokens) {
        int budget = chatModelProperties.contextWindow()
                - chatModelProperties.maxOutputTokens()
                - chatModelProperties.systemPromptReserve()
                - tokenCounter.count(question)
                - Math.min(historyTokens, chatModelProperties.historyBudget());

        if (budget <= 0) {
            throw new ApiException(ErrorCode.CONTEXT_TOO_LARGE,
                    "This conversation has grown too long to answer. Start a new chat to continue.");
        }
        return budget;
    }

    private List<RetrievedChunk> admitWithinBudget(
            List<RetrievedChunk> ranked, int budget) {
        List<RetrievedChunk> admitted = new ArrayList<>();
        int spent = 0;

        for (RetrievedChunk chunk : ranked) {
            int cost = tokenCounter.count(chunk.content()) + HEADER_TOKEN_ALLOWANCE;
            if (spent + cost > budget) {
                continue;
            }
            admitted.add(chunk);
            spent += cost;
        }
        return admitted;
    }

    private PromptContext render(List<RetrievedChunk> ordered,
                                 int omitted) {
        StringBuilder text = new StringBuilder();
        List<Citation> citations = new ArrayList<>(ordered.size());

        for (int i = 0; i < ordered.size(); i++) {
            RetrievedChunk chunk = ordered.get(i);
            int marker = i + 1;

            if (i > 0) {
                text.append("\n\n");
            }
            text.append('[').append(marker).append("] (document ")
                    .append(shortId(chunk))
                    .append(chunk.pageNumber() != null ? ", page " + chunk.pageNumber() : "")
                    .append(")\n")
                    .append(chunk.content());

            citations.add(Citation.of(marker, chunk));
        }

        String rendered = text.toString();
        int tokensUsed = tokenCounter.count(rendered);
        log.debug("Assembled {} chunks into {} tokens ({} omitted)",
                ordered.size(), tokensUsed, omitted);

        return new PromptContext(rendered, citations, tokensUsed,
                ordered.size() + omitted, omitted, true);
    }

    private static String shortId(RetrievedChunk chunk) {
        return chunk.documentId().toString().substring(0, 8);
    }
}
