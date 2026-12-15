package com.noir.research.ai.chunk;
import com.noir.research.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;


@Entity
@Table(name = "document_chunks")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DocumentChunk extends BaseEntity {

    @Column(name = "document_id", nullable = false, updatable = false)
    private UUID documentId;

    @Column(name = "chunk_index", nullable = false, updatable = false)
    private int chunkIndex;

    @Column(nullable = false, updatable = false, columnDefinition = "text")
    private String content;

    @Column(name = "token_count", nullable = false, updatable = false)
    private int tokenCount;

    @Column(name = "char_start", nullable = false, updatable = false)
    private int charStart;

    @Column(name = "char_end", nullable = false, updatable = false)
    private int charEnd;

    @Column(name = "page_number", updatable = false)
    private Integer pageNumber;

    public static DocumentChunk from(UUID documentId, Chunk chunk) {
        DocumentChunk row = new DocumentChunk();
        row.documentId = documentId;
        row.chunkIndex = chunk.chunkIndex();
        row.content = chunk.content();
        row.tokenCount = chunk.tokenCount();
        row.charStart = chunk.charStart();
        row.charEnd = chunk.charEnd();
        row.pageNumber = chunk.pageNumber();
        return row;
    }
}
