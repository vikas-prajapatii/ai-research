package com.noir.research.ai.retrieve;

import com.noir.research.ai.retrieve.dto.RetrievedChunkResponse;
import com.noir.research.ai.retrieve.dto.SearchChunksRequest;
import com.noir.research.common.ApiResponse;
import com.noir.research.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class SearchController {

    private final ChunkSearchService chunkSearchService;

    @PostMapping("/api/v1/workspaces/{wsId}/search")
    public ApiResponse<List<RetrievedChunkResponse>> search(
            @CurrentUser UUID userId,
            @PathVariable UUID wsId,
            @Valid @RequestBody SearchChunksRequest request) {
        List<RetrievedChunkResponse> results = chunkSearchService.searchWorkspace(
                wsId, userId, request).stream()
                .map(RetrievedChunkResponse::from)
                .toList();
        return ApiResponse.ok(results);
    }
}
