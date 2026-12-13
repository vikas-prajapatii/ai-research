package com.noir.research.document;

import com.noir.research.common.SoftDeletable;
import com.noir.research.workspace.Workspace;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "documents")
@Getter
@Setter
@NoArgsConstructor
public class Document extends SoftDeletable {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workspace_id", nullable = false)
    private Workspace workspace;

    @Column(name = "uploaded_by", nullable = false)
    private UUID uploadedBy;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    @Column(name = "original_filename")
    private String originalFilename;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 20)
    private SourceType sourceType;

    @Column(name = "mime_type", nullable = false, length = 128)
    private String mimeType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(name = "checksum_sha256", nullable = false, length = 64)
    private String checksumSha256;

    @Column(name = "storage_bucket", nullable = false, length = 64)
    private String storageBucket;

    @Column(name = "storage_key", nullable = false, columnDefinition = "text")
    private String storageKey;

    @Column(name = "extracted_key",
            columnDefinition = "text")
    private String extractedKey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private DocumentStatus status = DocumentStatus.PENDING;

    @Column(name = "page_count")
    private Integer pageCount;

    @Column(name = "char_count")
    private Integer charCount;

    @Column(name = "error_code", length = 48)
    private String errorCode;

    @Column(name = "error_message", columnDefinition = "text")
    private String errorMessage;

    public static Document create(
            Workspace workspace,
            UUID uploadedBy, String displayName,
            String originalFilename,
            SourceType sourceType, String mimeType,
            long sizeBytes,
            String checksumSha256,
            String storageBucket, String storageKey) {
        Document doc = new Document();
        doc.setWorkspace(workspace);
        doc.setUploadedBy(uploadedBy);
        doc.setDisplayName(displayName);
        doc.setOriginalFilename(originalFilename);
        doc.setSourceType(sourceType);
        doc.setMimeType(mimeType);
        doc.setSizeBytes(sizeBytes);
        doc.setChecksumSha256(checksumSha256);
        doc.setStorageBucket(storageBucket);
        doc.setStorageKey(storageKey);
        return doc;
    }

    public void markFailed(String code, String message) {
        this.status = DocumentStatus.FAILED;
        this.errorCode = code;
        this.errorMessage = message;
    }
}
