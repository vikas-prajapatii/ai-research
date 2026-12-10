package com.noir.research.workspace;

import com.noir.research.common.ApiResponse;
import com.noir.research.security.CurrentUser;
import com.noir.research.workspace.dto.CreateWorkspaceRequest;
import com.noir.research.workspace.dto.UpdateWorkspaceRequest;
import com.noir.research.workspace.dto.WorkspaceResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/workspaces")
@RequiredArgsConstructor
public class WorkspaceController {

    private final WorkspaceService workspaceService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<WorkspaceResponse> create(
            @CurrentUser UUID userId,
            @Valid @RequestBody CreateWorkspaceRequest request) {
        Workspace ws = workspaceService.create(userId, request);
        return ApiResponse.ok(WorkspaceResponse.from(ws));
    }

    @GetMapping
    public ApiResponse<List<WorkspaceResponse>> list(
            @CurrentUser UUID userId
    ) {
        List<WorkspaceResponse> items = workspaceService.listForOwner(userId).stream()
                .map(WorkspaceResponse::from).toList();
        return ApiResponse.ok(items);
    }

    @GetMapping("/{wsId}")
    public ApiResponse<WorkspaceResponse> get(
            @CurrentUser UUID userId,
            @PathVariable UUID wsId) {
        return ApiResponse.ok(WorkspaceResponse.from(workspaceService.get(wsId, userId)));
    }

    @PatchMapping("/{wsId}")
    public ApiResponse<WorkspaceResponse> update(
            @CurrentUser UUID userId,
            @PathVariable UUID wsId,
            @Valid @RequestBody UpdateWorkspaceRequest request) {
        return ApiResponse.ok(WorkspaceResponse.from(workspaceService.update(wsId, userId, request)));
    }

    @DeleteMapping("/{wsId}")
    public ApiResponse<Void> delete(
            @CurrentUser UUID userId,
            @PathVariable UUID wsId
    ) {
        workspaceService.delete(wsId, userId);
        return ApiResponse.ok(null);
    }
}
