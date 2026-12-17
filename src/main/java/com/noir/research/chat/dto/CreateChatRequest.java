package com.noir.research.chat.dto;

import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public record CreateChatRequest(

        @Size(max = 200)
        String title,

        List<UUID> documentIds
) {
}
