package com.noir.research.ai.context;

import com.noir.research.ai.retrieve.RetrievedChunk;

import java.util.UUID;

public record Citation(
        int marker,
        UUID documentId,
        int chunkIndex,
        Integer pageNumber,
        Integer charStart,
        Integer charEnd,
        double score
) {
    public static Citation of(int marker, RetrievedChunk chunk) {
        return new Citation(
                marker,
                chunk.documentId(),
                chunk.chunkIndex(),
                chunk.pageNumber(),
                chunk.charStart(),
                chunk.charEnd(),
                chunk.score()
        );
    }
}
