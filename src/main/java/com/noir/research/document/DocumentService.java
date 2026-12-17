package com.noir.research.document;
import com.noir.research.chat.ChatDocumentRepository;
import com.noir.research.ai.embed.ChunkEmbeddingService;
import com.noir.research.ai.chunk.DocumentChunkRepository;
import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.config.LimitsProperties;
import com.noir.research.config.StorageProperties;
import com.noir.research.document.dto.DocumentContentResponse;
import com.noir.research.document.storage.PresignedUrl;
import com.noir.research.document.storage.StorageKeyFactory;
import com.noir.research.document.storage.StorageService;
import com.noir.research.workspace.Workspace;
import com.noir.research.workspace.WorkspaceService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Duration;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DocumentService {

    private static final Duration DOWNLOAD_URL_TTL = Duration.ofMinutes(10);

    private final DocumentRepository documentRepository;
    private final DocumentValidator documentValidator;
    private final WorkspaceService workspaceService;
    private final StorageService storageService;
    private final StorageKeyFactory storageKeyFactory;
    private final StorageProperties storageProperties;
    private final LimitsProperties limitsProperties;
    private final DocumentIngestionService documentIngestionService;
    private final ChatDocumentRepository chatDocumentRepository;
    private final DocumentChunkRepository documentChunkRepository;
    private final ChunkEmbeddingService chunkEmbeddingService;

    @Transactional
    public Document upload(UUID workspaceId,
                           UUID ownerId,
                           MultipartFile file,
                           String displayNameOverride) {
        Workspace workspace = workspaceService.get(workspaceId, ownerId);
        DocumentValidator.ValidatedUpload validated = documentValidator.validate(file);
        assertWithinQuota(workspace, validated.sizeBytes());

        Document existing = documentRepository
                .findByWorkspace_IdAndChecksumSha256AndDeletedAtIsNull(workspaceId, validated.checksumSha256())
                .orElse(null);
        if (existing != null) {
            return existing;
        }

        String displayName = displayNameOverride != null
                && !displayNameOverride.isBlank()
                ? displayNameOverride : file.getOriginalFilename();

        Document doc = Document.create(workspace, ownerId, displayName, file.getOriginalFilename(),
                validated.sourceType(), validated.mimeType(), validated.sizeBytes(),
                validated.checksumSha256(), storageProperties.bucket(),
                "pending");
        doc = documentRepository.save(doc); // assigns the id we need to build the real storage key

        String storageKey = storageKeyFactory.originalKey(workspaceId, doc.getId(),
                file.getOriginalFilename());
        doc.setStorageKey(storageKey);

        try {
            storageService.put(storageKey, file.getInputStream(), file.getSize(),
                    file.getContentType() != null ? file.getContentType() : validated.mimeType());
        } catch (IOException e) {
            doc.markFailed("STORAGE_WRITE_FAILED",
                    "Could not upload the file - please try again");
            documentRepository.save(doc);
            throw new UncheckedIOException(e);
        }

        doc.setStatus(DocumentStatus.UPLOADED);
        documentRepository.save(doc);

        workspaceService.adjustCounters(workspaceId, 1, validated.sizeBytes());
        ingestAfterCommit(doc.getId(), workspaceId);

        return doc;
    }

    @Transactional(readOnly = true)
    public Document get(UUID documentId, UUID ownerId) {
        return documentRepository.findByIdAndWorkspace_OwnerIdAndDeletedAtIsNull(documentId, ownerId)
                .orElseThrow(() -> ApiException.notFound("Document"));
    }

    @Transactional(readOnly = true)
    public Page<Document> search(UUID workspaceId, UUID ownerId,
                                 DocumentStatus status,
                                 SourceType sourceType,
                                 String q, Pageable pageable) {
        workspaceService.get(workspaceId, ownerId); // ownership check

        String normalizedQ = q == null ? "" : q;
        return documentRepository.search(workspaceId, status, sourceType, normalizedQ, pageable);
    }

    @Transactional(readOnly = true)
    public PresignedUrl presignDownload(UUID documentId, UUID ownerId) {
        Document doc = get(documentId, ownerId);
        return storageService.presignGet(doc.getStorageKey(), DOWNLOAD_URL_TTL);
    }

    @Transactional(readOnly = true)
    public DocumentContentResponse getContent(UUID documentId,
                                              UUID ownerId, int offset, int limit) {

        Document doc = get(documentId, ownerId);
        if (doc.getStatus() != DocumentStatus.READY
                || doc.getExtractedKey() == null) {
            throw new ApiException(ErrorCode.DOCUMENT_NOT_READY,
                    "This document hasn't finished processing yet");
        }
        String full = storageService.getAsString(doc.getExtractedKey());
        int from = Math.min(Math.max(offset, 0), full.length());
        int to = Math.min(from + Math.max(limit, 0), full.length());
        return new DocumentContentResponse(
                full.substring(from, to), from, to - from, full.length());
    }

    @Transactional
    public Document retry(UUID documentId, UUID ownerId) {
        Document doc = get(documentId, ownerId);
        if (doc.getStatus() != DocumentStatus.FAILED) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Only a failed document can be retried");
        }
        doc.setStatus(DocumentStatus.UPLOADED);
        doc.setErrorCode(null);
        doc.setErrorMessage(null);
        documentRepository.save(doc);
        ingestAfterCommit(documentId, doc.getWorkspace().getId());
        return doc;
    }

    @Transactional
    public void delete(UUID documentId, UUID ownerId) {
        Document doc = get(documentId, ownerId);
        doc.softDelete();
        documentRepository.save(doc);
        chatDocumentRepository.deleteAllByDocumentId(documentId);
        documentChunkRepository.deleteByDocumentId(documentId);
        workspaceService.adjustCounters(doc.getWorkspace().getId(), -1, -doc.getSizeBytes());
        deleteVectorsAfterCommit(documentId);
    }

    private void ingestAfterCommit(UUID documentId, UUID workspaceId) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            documentIngestionService.ingest(documentId, workspaceId);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        documentIngestionService.ingest(documentId, workspaceId);
                    }
                }
        );
    }

    private void deleteVectorsAfterCommit(UUID documentId) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            chunkEmbeddingService.deleteDocument(documentId);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                chunkEmbeddingService.deleteDocument(documentId);
            }
        });
    }

    private void assertWithinQuota(Workspace workspace, long additionalBytes) {
        long limit = limitsProperties.workspaceBytes();
        if (workspace.getBytesUsed() + additionalBytes > limit) {
            throw new ApiException(ErrorCode.QUOTA_EXCEEDED,
                    "This workspace is using " + (workspace.getBytesUsed() / (1024 * 1024)) + " MB of its "
                            + (limit / (1024 * 1024)) + " MB limit.");
        }
    }
}
