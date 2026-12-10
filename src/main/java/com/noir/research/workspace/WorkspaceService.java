package com.noir.research.workspace;

import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.workspace.dto.CreateWorkspaceRequest;
import com.noir.research.workspace.dto.UpdateWorkspaceRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class WorkspaceService {

    private final WorkspaceRepository workspaceRepository;

    @Transactional
    public Workspace create(UUID ownerId,
                            CreateWorkspaceRequest request) {
        if (workspaceRepository.existsByOwnerAndName(ownerId, request.name().trim())) {
            throw new ApiException(ErrorCode.ALREADY_EXISTS, "A workspace with this name already exists");
        }
        Workspace ws = Workspace.create(ownerId, request.name().trim(), request.description());
        if (request.color() != null) {
            ws.setColor(request.color());
        }
        return workspaceRepository.save(ws);
    }

    @Transactional(readOnly = true)
    public List<Workspace> listForOwner(UUID ownerId) {
        return workspaceRepository.findAllByOwnerIdAndDeletedAtIsNullOrderByCreatedAtDesc(ownerId);
    }

    @Transactional(readOnly = true)
    public Workspace get(UUID workspaceId, UUID ownerId) {
        return workspaceRepository.findByIdAndOwnerIdAndDeletedAtIsNull(workspaceId, ownerId)
                .orElseThrow(() -> ApiException.notFound("Workspace"));
    }

    @Transactional
    public Workspace update(UUID workspaceId, UUID ownerId, UpdateWorkspaceRequest request) {
        Workspace ws = get(workspaceId, ownerId);
        if (request.name() != null
                && !request.name().isBlank()
                && !request.name().equals(ws.getName())) {
            if (workspaceRepository.existsByOwnerAndName(ownerId, request.name().trim())) {
                throw new ApiException(ErrorCode.ALREADY_EXISTS, "A workspace with this name already exists");
            }
            ws.setName(request.name().trim());
        }
        if (request.description() != null) {
            ws.setDescription(request.description());
        }
        if (request.color() != null) {
            ws.setColor(request.color());
        }
        return workspaceRepository.save(ws);
    }

    @Transactional
    public void delete(UUID workspaceId, UUID ownerId) {
        Workspace ws = get(workspaceId, ownerId);
        ws.softDelete();
        workspaceRepository.save(ws);
    }

    /** Adjusts the storage/doc counters. Called by DocumentService on upload, delete, and dedupe reuse. */
    @Transactional
    public void adjustCounters(UUID workspaceId, int docDelta, long bytesDelta) {
        Workspace ws = workspaceRepository.findById(workspaceId).orElseThrow(() -> ApiException.notFound("Workspace"));
        ws.setDocCount(Math.max(0, ws.getDocCount() + docDelta));
        ws.setBytesUsed(Math.max(0, ws.getBytesUsed() + bytesDelta));
        workspaceRepository.save(ws);
    }

    @Transactional
    public void adjustChatCount(UUID workspaceId, int delta) {
        Workspace ws = workspaceRepository.findById(workspaceId).orElseThrow(() -> ApiException.notFound("Workspace"));
        ws.setChatCount(Math.max(0, ws.getChatCount() + delta));
        workspaceRepository.save(ws);
    }
}
