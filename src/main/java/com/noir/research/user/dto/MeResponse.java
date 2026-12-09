package com.noir.research.user.dto;

public record MeResponse(
        UserResponse user,
        long workspaceCount
) {
}
