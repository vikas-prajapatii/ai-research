package com.noir.research.ai.retrieve;

import com.noir.research.ai.embed.ChunkVectorMetadata;
import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.config.RetrievalProperties;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChunkRetrievalService {

    private static final Logger log = LoggerFactory.getLogger(ChunkRetrievalService.class);

    private final VectorStore vectorStore;
    private final RetrievalProperties retrievalProperties;

    public List<RetrievedChunk> retrieve(UUID workspaceId, String query,
                                          List<UUID> documentIds, Integer topK) {
        if (query == null || query.isBlank()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    "A search needs a question");
        }

        int limit = resolveTopK(topK);
        SearchRequest request = SearchRequest.builder()
                .query(query)
                .topK(limit)
                .similarityThreshold(retrievalProperties.similarityThreshold())
                .filterExpression(scopeFilter(workspaceId, documentIds))
                .build();

        List<Document> matches = vectorStore.similaritySearch(request);
        if (matches == null || matches.isEmpty()) {
            log.debug("No chunks matched in workspace {}", workspaceId);
            return List.of();
        }

        log.debug("Retrieved {} chunks in workspace {} (topK={})", matches.size(), workspaceId, limit);
        return matches.stream().map(ChunkRetrievalService::toRetrievedChunk).toList();
    }

    private Filter.Expression scopeFilter(UUID workspaceId,
                                          List<UUID> documentIds) {
        FilterExpressionBuilder b = new FilterExpressionBuilder();
        FilterExpressionBuilder.Op scope = b.eq(
                ChunkVectorMetadata.WORKSPACE_ID, workspaceId.toString());

        if (documentIds != null && !documentIds.isEmpty()) {
            List<Object> ids = documentIds.stream().map(
                    id -> (Object) id.toString()).toList();
            scope = b.and(scope, b.in(ChunkVectorMetadata.DOCUMENT_ID, ids));
        }
        return scope.build();
    }

    private int resolveTopK(Integer requested) {
        int value = requested != null ? requested : retrievalProperties.topK();
        return Math.clamp(value, 1, retrievalProperties.maxTopK());
    }

    private static RetrievedChunk toRetrievedChunk(Document match) {
        Map<String, Object> metadata = match.getMetadata();
        return new RetrievedChunk(
                UUID.fromString((String) metadata.get(ChunkVectorMetadata.DOCUMENT_ID)),
                intValue(metadata.get(ChunkVectorMetadata.CHUNK_INDEX)),
                match.getText(),
                match.getScore() != null ? match.getScore() : 0d,
                nullableInt(metadata.get(ChunkVectorMetadata.PAGE_NUMBER)),
                nullableInt(metadata.get(ChunkVectorMetadata.CHAR_START)),
                nullableInt(metadata.get(ChunkVectorMetadata.CHAR_END)));
    }

    private static int intValue(Object value) {
        return value instanceof Number n ? n.intValue() : 0;
    }

    private static Integer nullableInt(Object value) {
        return value instanceof Number n ? n.intValue() : null;
    }
}
