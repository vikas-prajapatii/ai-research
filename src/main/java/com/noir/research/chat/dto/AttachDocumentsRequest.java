package com.noir.research.chat.dto;

import jakarta.validation.constraints.NotEmpty;

import java.util.List;
import java.util.UUID;

public record AttachDocumentsRequest(

        @NotEmpty
        List<UUID> documentIds
) {
}
