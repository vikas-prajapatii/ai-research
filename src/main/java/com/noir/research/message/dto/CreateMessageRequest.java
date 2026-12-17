package com.noir.research.message.dto;

import jakarta.validation.constraints.NotBlank;

public record CreateMessageRequest(
        @NotBlank
        String content
) {
}
