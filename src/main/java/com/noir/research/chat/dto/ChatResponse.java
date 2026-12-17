package com.noir.research.chat.dto;

import com.noir.research.chat.Chat;

import java.time.Instant;
import java.util.UUID;

public record ChatResponse(
        UUID id,
        String title,
        int messageCount,
        Instant lastMessageAt,
        Instant createdAt,
        Instant updatedAt
) {
    public static ChatResponse from(Chat chat) {
        return new ChatResponse(chat.getId(),
                chat.getTitle(), chat.getMessageCount(),
                chat.getLastMessageAt(), chat.getCreatedAt(), chat.getUpdatedAt());
    }
}
