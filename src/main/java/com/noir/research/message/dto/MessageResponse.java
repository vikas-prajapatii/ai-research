package com.noir.research.message.dto;

import com.noir.research.message.Message;
import com.noir.research.message.MessageRole;
import com.noir.research.message.MessageStatus;

import java.time.Instant;
import java.util.UUID;

public record MessageResponse(
        UUID id,
        UUID chatId,
        UUID authorId,
        long seq,
        MessageRole role,
        MessageStatus status,
        String content,
        Instant createdAt
) {
    public static MessageResponse from(Message message) {
        return new MessageResponse(
                message.getId(),
                message.getChat().getId(),
                message.getAuthorId(),
                message.getSeq(),
                message.getRole(),
                message.getStatus(),
                message.getContent(),
                message.getCreatedAt()
        );
    }
}
