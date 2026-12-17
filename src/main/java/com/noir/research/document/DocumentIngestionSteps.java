package com.noir.research.document;

import com.noir.research.ai.embed.ChunkEmbeddingService;
import com.noir.research.ai.chunk.Chunk;
import com.noir.research.ai.chunk.Chunker;
import com.noir.research.ai.chunk.DocumentChunk;
import com.noir.research.ai.chunk.DocumentChunkRepository;
import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.document.extract.ExtractionResult;
import com.noir.research.document.extract.PdfTextExtractor;
import com.noir.research.document.storage.StorageKeyFactory;
import com.noir.research.document.storage.StorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
class DocumentIngestionSteps {

    private static final int MIN_CHARS_PER_PAGE = 100;

    private final DocumentRepository documentRepository;
    private final DocumentChunkRepository chunkRepository;
    private final StorageService storageService;
    private final StorageKeyFactory storageKeyFactory;
    private final PdfTextExtractor pdfTextExtractor;
    private final Chunker chunker;
    private final ChunkEmbeddingService chunkEmbeddingService;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public boolean extract(UUID documentId, UUID workspaceId) throws Exception {
        Document document = documentRepository
                .findByIdAndDeletedAtIsNull(documentId).orElse(null);
        if (document == null) {
            return false;
        }

        document.setStatus(DocumentStatus.EXTRACTING);
        documentRepository.save(document);

        ExtractionResult result;
        try (InputStream original = storageService.get(document.getStorageKey())) {
            result = pdfTextExtractor.extract(original);
        }

        if (looksLikeScan(result)) {
            throw new ApiException(ErrorCode.NO_TEXT_LAYER,
                    "This PDF has no extractable text layer — it looks like a scanned image. "
                            + "OCR isn't supported yet.");
        }

        String extractedKey = storageKeyFactory.extractedKey(workspaceId,
                document.getId());
        byte[] textBytes = result.text().getBytes(StandardCharsets.UTF_8);
        storageService.put(extractedKey, new ByteArrayInputStream(textBytes),
                textBytes.length, "text/plain");

        document.setExtractedKey(extractedKey);
        document.setPageCount(result.pageCount());
        document.setCharCount(result.charCount());
        document.setStatus(DocumentStatus.CHUNKING);
        documentRepository.save(document);
        return true;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void chunk(UUID documentId) {
        Document document = documentRepository.findByIdAndDeletedAtIsNull(documentId).orElse(null);
        if (document == null) {
            return;
        }

        String text = storageService.getAsString(document.getExtractedKey());
        List<Chunk> chunks = chunker.chunk(text);

        chunkRepository.deleteByDocumentId(document.getId());
        chunkRepository.saveAll(chunks.stream()
                .map(chunk -> DocumentChunk.from(document.getId(), chunk))
                .toList());

        document.setStatus(DocumentStatus.EMBEDDING);
        documentRepository.save(document);
    }

    public boolean embed(UUID documentId, UUID workspaceId) {
        Document document = documentRepository.findByIdAndDeletedAtIsNull(documentId).orElse(null);
        if (document == null) {
            return false;
        }

        List<DocumentChunk> chunks = chunkRepository.findByDocumentIdOrderByChunkIndex(documentId);
        chunkEmbeddingService.embedDocument(documentId, workspaceId, chunks);
        return true;
    }

    public void discardVectors(UUID documentId) {
        chunkEmbeddingService.deleteDocument(documentId);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void markReady(UUID documentId) {
        documentRepository.findByIdAndDeletedAtIsNull(documentId).ifPresent(document -> {
            document.setStatus(DocumentStatus.READY);
            documentRepository.save(document);
        });
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void markFailed(UUID documentId, Exception error, String fallbackCode, String fallbackMessage) {
        documentRepository.findByIdAndDeletedAtIsNull(documentId).ifPresent(document -> {
            String code = error instanceof ApiException apiEx ? apiEx.getCode().name() : fallbackCode;
            String message = error.getMessage() != null ? error.getMessage() : fallbackMessage;
            document.markFailed(code, message);
            documentRepository.save(document);
        });
    }

    private boolean looksLikeScan(ExtractionResult result) {
        if (result.pageCount() == null || result.pageCount() <= 0) {
            return false;
        }
        return (double) result.charCount() / result.pageCount() < MIN_CHARS_PER_PAGE;
    }
}
