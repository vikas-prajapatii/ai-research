package com.noir.research.chunk;
public record Chunk(
        int chunkIndex,
        String content,
        int tokenCount,
        int charStart,
        int charEnd,
        Integer pageNumber
) {
}