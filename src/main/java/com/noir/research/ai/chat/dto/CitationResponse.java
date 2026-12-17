package com.noir.research.ai.chat.dto;

import com.noir.research.ai.context.Citation;

import java.util.UUID;

public record CitationResponse(
        int marker,
        UUID documentId,
        int chunkIndex,
        Integer pageNumber,
        Integer charStart,
        Integer charEnd,
        double score
) {
    public static CitationResponse from(Citation c) {
        return new CitationResponse(c.marker(), c.documentId(), c.chunkIndex(),
                c.pageNumber(), c.charStart(), c.charEnd(), c.score());
    }
}
