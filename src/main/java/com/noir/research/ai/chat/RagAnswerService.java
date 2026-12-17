package com.noir.research.ai.chat;

import com.noir.research.ai.context.ContextAssembler;
import com.noir.research.ai.context.PromptContext;
import com.noir.research.ai.retrieve.ChunkRetrievalService;
import com.noir.research.ai.retrieve.RetrievedChunk;
import com.noir.research.ai.token.TokenCounter;
import com.noir.research.chat.Chat;
import com.noir.research.chat.ChatDocument;
import com.noir.research.chat.ChatDocumentRepository;
import com.noir.research.config.ChatModelProperties;
import com.noir.research.message.Message;
import com.noir.research.message.MessageRole;
import com.noir.research.message.MessageService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

/**
 * Retrieval-augmented answering: find the evidence, fit it to a budget,
 * then ask the model — in that order, every time.
 *
 * <p>The ordering is the whole point. The model is never asked a question
 * it could answer from memory; by the time it is called, the answer has
 * already been narrowed to passages from the user's own documents.
 */
@Service
@RequiredArgsConstructor
public class RagAnswerService {

    private static final Logger log = LoggerFactory.getLogger(RagAnswerService.class);

    private static final int HISTORY_MESSAGE_LIMIT = 20;

    private static final String NO_EVIDENCE_REPLY =
            "I couldn't find anything in this workspace's documents that answers that. "
                    + "Try rephrasing the question, or check that the relevant document "
                    + "has finished processing.";

    private final ChatDocumentRepository chatDocumentRepository;
    private final ChunkRetrievalService chunkRetrievalService;
    private final ContextAssembler contextAssembler;
    private final AnswerGenerator answerGenerator;
    private final MessageService messageService;
    private final TokenCounter tokenCounter;
    private final ChatModelProperties chatModelProperties;

    /**
     * @param userMessage the already-persisted question; its seq bounds the
     *                    history so the question is not sent twice
     */
    public GroundedAnswer answer(Chat chat, Message userMessage) {
        String question = userMessage.getContent();
        UUID workspaceId = chat.getWorkspace().getId();
        List<UUID> scope = retrievalScope(chat.getId());

        List<RetrievedChunk> chunks = chunkRetrievalService.retrieve(
                workspaceId,
                question,
                scope,
                null
        );

        List<org.springframework.ai.chat.messages.Message> history =
                trimmedHistory(chat.getId(), userMessage.getSeq());
        int historyTokens = history.stream()
                .mapToInt(m -> tokenCounter.count(m.getText()))
                .sum();

        PromptContext context = contextAssembler
                .assemble(question, chunks, historyTokens);

        if (!context.grounded()) {
            // No model call. Handed an empty context it would answer from its
            // training data and sound exactly as confident as when quoting a
            // real source — which is the failure this check exists to prevent.
            log.debug("No usable evidence for chat {}; skipping the model", chat.getId());
            return new GroundedAnswer(NO_EVIDENCE_REPLY, List.of(),
                    false, false);
        }

        String content = answerGenerator.generate(question, context, history);
        log.info("Answered chat {} from {} sources ({} tokens of context)",
                chat.getId(), context.citations().size(), context.tokensUsed());

        return new GroundedAnswer(content, context.citations(), true,
                context.truncated());
    }

    /**
     * A chat's attached documents narrow retrieval to them. A chat with
     * nothing attached searches the whole workspace, so a user can ask a
     * question before deciding which documents matter.
     *
     * <p>Documents still processing need no special handling: they have no
     * vectors yet, so they contribute nothing rather than erroring.
     */
    private List<UUID> retrievalScope(UUID chatId) {
        return chatDocumentRepository.findAllById_ChatId(chatId).stream()
                .map(ChatDocument::getId)
                .map(id -> id.getDocumentId())
                .toList();
    }

    /**
     * Recent turns, oldest first, trimmed from the newest backwards until the
     * history budget is spent. Trimming from the new end keeps the turns that
     * matter most for follow-up questions like "what about the second one?".
     */
    private List<org.springframework.ai.chat.messages.Message> trimmedHistory(
            UUID chatId, long beforeSeq) {
        List<Message> stored = messageService.historyBefore(chatId,
                beforeSeq, HISTORY_MESSAGE_LIMIT);

        List<org.springframework.ai.chat.messages.Message> kept = new ArrayList<>();
        int spent = 0;

        for (int i = stored.size() - 1; i >= 0; i--) {
            Message message = stored.get(i);
            int cost = tokenCounter.count(message.getContent());
            if (spent + cost > chatModelProperties.historyBudget()) {
                break;
            }
            kept.add(toSpringAiMessage(message));
            spent += cost;
        }

        Collections.reverse(kept);
        return kept;
    }

    private static org.springframework.ai.chat.messages.Message toSpringAiMessage(Message message) {
        return message.getRole() == MessageRole.ASSISTANT
                ? new AssistantMessage(message.getContent())
                : new UserMessage(message.getContent());
    }
}
