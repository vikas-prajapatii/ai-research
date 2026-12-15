package com.noir.research.document;
import com.noir.research.common.ApiResponse;
import com.noir.research.common.PageResponse;
import com.noir.research.document.dto.DocumentContentResponse;
import com.noir.research.document.dto.DocumentResponse;
import com.noir.research.document.dto.PresignedUrlResponse;
import com.noir.research.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentService documentService;

    @PostMapping("/api/v1/workspaces/{wsId}/documents")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<DocumentResponse> upload(@CurrentUser UUID userId,
                                                @PathVariable UUID wsId,
                                                @RequestPart("file") MultipartFile file,
                                                @RequestParam(required = false) String displayName) {
        Document doc = documentService.upload(wsId, userId, file, displayName);
        return ApiResponse.ok(DocumentResponse.from(doc));
    }

    @GetMapping("/api/v1/workspaces/{wsId}/documents")
    public ApiResponse<PageResponse<DocumentResponse>> list(
            @CurrentUser UUID userId, @PathVariable UUID wsId,
            @RequestParam(required = false) DocumentStatus status,
            @RequestParam(required = false) SourceType sourceType,
            @RequestParam(required = false) String q,
            Pageable pageable) {
        var page = documentService.search(wsId, userId, status, sourceType, q, pageable)
                .map(DocumentResponse::from);
        return ApiResponse.ok(PageResponse.of(page));
    }

    @GetMapping("/api/v1/documents/{docId}")
    public ApiResponse<DocumentResponse> get(@CurrentUser UUID userId,
                                             @PathVariable UUID docId) {
        return ApiResponse.ok(DocumentResponse.from(documentService.get(docId, userId)));
    }

    @GetMapping("/api/v1/documents/{docId}/download")
    public ApiResponse<PresignedUrlResponse> download(@CurrentUser UUID userId,
                                                      @PathVariable UUID docId) {
        var url = documentService.presignDownload(docId, userId);
        return ApiResponse.ok(new PresignedUrlResponse(url.url(), url.expiresAt()));
    }

    @GetMapping("/api/v1/documents/{docId}/content")
    public ApiResponse<DocumentContentResponse> content(
            @CurrentUser UUID userId, @PathVariable UUID docId,
            @RequestParam(defaultValue = "0") int offset,
            @RequestParam(defaultValue = "20000") int limit) {
        return ApiResponse.ok(documentService.getContent(docId, userId, offset, limit));
    }

    @PostMapping("/api/v1/documents/{docId}/retry")
    public ApiResponse<DocumentResponse> retry(@CurrentUser UUID userId, @PathVariable UUID docId) {
        return ApiResponse.ok(DocumentResponse.from(documentService.retry(docId, userId)));
    }

    @DeleteMapping("/api/v1/documents/{docId}")
    public ApiResponse<Void> delete(@CurrentUser UUID userId, @PathVariable UUID docId) {
        documentService.delete(docId, userId);
        return ApiResponse.ok(null);
    }
}
