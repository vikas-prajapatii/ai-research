package com.noir.research.workspace.dto;


import com.noir.research.workspace.Workspace;

import java.time.Instant;
import java.util.UUID;

public record WorkspaceResponse(
        UUID id,
        String name,
        String description,
        String color,
        int docCount,
        int chatCount,
        long bytesUsed,
        Instant createdAt,
        Instant updatedAt
) {
    public static WorkspaceResponse from(Workspace ws) {
        return new WorkspaceResponse(
                ws.getId(), ws.getName(), ws.getDescription(), ws.getColor(),
                ws.getDocCount(), ws.getChatCount(), ws.getBytesUsed(),
                ws.getCreatedAt(), ws.getUpdatedAt()
        );
    }
}
