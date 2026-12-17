package com.noir.research.ai.retrieve;

import com.noir.research.ai.retrieve.dto.SearchChunksRequest;
import com.noir.research.workspace.WorkspaceService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChunkSearchService {

    private final WorkspaceService workspaceService;
    private final ChunkRetrievalService chunkRetrievalService;

    @Transactional(readOnly = true)
    public List<RetrievedChunk> searchWorkspace(UUID workspaceId,
                                                UUID ownerId,
                                                SearchChunksRequest request) {
        workspaceService.get(workspaceId, ownerId);
        return chunkRetrievalService.retrieve(workspaceId,
                request.query(),
                request.documentIds(), request.topK());
    }
}
