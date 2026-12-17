package com.noir.research.ai.retrieve.dto;

import com.noir.research.ai.retrieve.RetrievedChunk;

import java.util.UUID;

public record RetrievedChunkResponse(
        UUID documentId,
        int chunkIndex,
        String content,
        double score,
        Integer pageNumber,
        Integer charStart,
        Integer charEnd
) {
    public static RetrievedChunkResponse from(RetrievedChunk chunk) {
        return new RetrievedChunkResponse(
                chunk.documentId(),
                chunk.chunkIndex(),
                chunk.content(),
                chunk.score(),
                chunk.pageNumber(),
                chunk.charStart(),
                chunk.charEnd()
        );
    }
}
