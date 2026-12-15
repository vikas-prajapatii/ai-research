package com.noir.research.ai.embedding;

import com.noir.research.chunk.DocumentChunk;
import com.noir.research.config.EmbeddingProperties;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Turns stored {@link DocumentChunk} rows into vectors in the pgvector
 * store. The embedding call itself belongs to Spring AI: {@code VectorStore.add}
 * runs each batch through the configured {@code EmbeddingModel} and writes
 * the resulting vectors, so nothing here talks to a model provider directly.
 *
 * <p>Deliberately not {@code @Transactional}. Embedding a long document is
 * many seconds of network calls, and a database transaction held open across
 * them pins a pooled connection for the whole time for no benefit — the
 * vector store is not part of our JPA persistence context anyway.
 */
@Service
@RequiredArgsConstructor
public class ChunkEmbeddingService {

    private static final Logger log = LoggerFactory.getLogger(ChunkEmbeddingService.class);

    private final VectorStore vectorStore;
    private final EmbeddingProperties embeddingProperties;

    /**
     * Replaces every vector belonging to a document. Existing vectors are
     * dropped first: chunk ids are stable, but a re-chunked document can
     * produce <em>fewer</em> chunks than last time, and without the delete
     * the tail vectors of the previous run would survive and keep being
     * retrieved as if they were still part of the document.
     */
    public void embedDocument(UUID documentId,
                              UUID workspaceId,
                              List<DocumentChunk> chunks) {
        deleteDocument(documentId);
        if (chunks.isEmpty()) {
            return;
        }

        int batchSize = Math.max(embeddingProperties.batchSize(), 1);
        for (int from = 0; from < chunks.size(); from += batchSize) {
            int to = Math.min(from + batchSize, chunks.size());
            List<Document> batch = toDocuments(documentId,
                    workspaceId,
                    chunks.subList(from, to));
            vectorStore.add(batch);
            log.debug("Embedded chunks {}-{} of {} for document {}", from, to - 1, chunks.size(), documentId);
        }
        log.info("Embedded {} chunks for document {}", chunks.size(), documentId);
    }

    /**
     * Removes a document's vectors. Called when a document is deleted —
     * a soft-deleted document that still has vectors would go on answering
     * questions the user believes they removed.
     */
    public void deleteDocument(UUID documentId) {
        Filter.Expression byDocument = new FilterExpressionBuilder()
                .eq(ChunkVectorMetadata.DOCUMENT_ID, documentId.toString())
                .build();
        vectorStore.delete(byDocument);
    }

    private List<Document> toDocuments(
            UUID documentId,
            UUID workspaceId,
            List<DocumentChunk> chunks) {
        List<Document> documents = new ArrayList<>(chunks.size());
        for (DocumentChunk chunk : chunks) {
            Map<String, Object> metadata = new HashMap<>();
            metadata.put(ChunkVectorMetadata.DOCUMENT_ID, documentId.toString());
            metadata.put(ChunkVectorMetadata.WORKSPACE_ID, workspaceId.toString());
            metadata.put(ChunkVectorMetadata.CHUNK_INDEX, chunk.getChunkIndex());
            metadata.put(ChunkVectorMetadata.CHAR_START, chunk.getCharStart());
            metadata.put(ChunkVectorMetadata.CHAR_END, chunk.getCharEnd());

            if (chunk.getPageNumber() != null) {
                metadata.put(ChunkVectorMetadata.PAGE_NUMBER, chunk.getPageNumber());
            }

            documents.add(Document.builder()
                    .id(ChunkVectorMetadata.vectorId(documentId, chunk.getChunkIndex()))
                    .text(chunk.getContent())
                    .metadata(metadata)
                    .build());
        }
        return documents;
    }
}
