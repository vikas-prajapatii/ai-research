package com.noir.research.document;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class DocumentIngestionService {

    private final DocumentIngestionSteps steps;

    @Async
    public void ingest(UUID documentId, UUID workspaceId) {
        try {
            if (!steps.extract(documentId, workspaceId)) {
                return;
            }
            steps.chunk(documentId);
            if (!steps.embed(documentId, workspaceId)) {
                return;
            }
            steps.markReady(documentId);
        } catch (Exception e) {
            log.error("Ingestion failed for document {}", documentId, e);
            try {
                steps.discardVectors(documentId);
            } catch (Exception cleanupError) {
                log.warn("Failed to discard partial vectors for document {}", documentId, cleanupError);
            }
            steps.markFailed(documentId, e, "INGESTION_FAILED", "Document ingestion failed");
        }
    }
}
