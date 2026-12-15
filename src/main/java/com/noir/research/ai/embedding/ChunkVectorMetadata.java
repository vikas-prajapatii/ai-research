package com.noir.research.ai.embedding;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

public final class ChunkVectorMetadata {

    public static final String DOCUMENT_ID = "document_id";
    public static final String WORKSPACE_ID = "workspace_id";
    public static final String CHUNK_INDEX = "chunk_index";
    public static final String CHAR_START = "char_start";
    public static final String CHAR_END = "char_end";
    public static final String PAGE_NUMBER = "page_number";

    private ChunkVectorMetadata() {
    }

    public static String vectorId(UUID documentId, int chunkIndex) {
        return UUID.nameUUIDFromBytes((documentId + ":" + chunkIndex).getBytes(StandardCharsets.UTF_8)).toString();
    }
}
