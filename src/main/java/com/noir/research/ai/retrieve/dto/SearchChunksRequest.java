package com.noir.research.ai.retrieve.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public record SearchChunksRequest(
        @NotBlank @Size(max = 2000) String query,
        List<UUID> documentIds,
        @Positive Integer topK
) {
}
