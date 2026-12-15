package com.noir.research.ai.chunk;
public record Chunk(
        int chunkIndex,
        String content,
        int tokenCount,
        int charStart,
        int charEnd,
        Integer pageNumber
) {
}