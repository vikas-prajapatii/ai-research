package com.noir.research.ai.chat.dto;

import com.noir.research.message.dto.MessageResponse;

import java.util.List;


public record ChatTurnResponse(
        MessageResponse userMessage,
        MessageResponse assistantMessage,
        List<CitationResponse> citations,
        boolean grounded,
        boolean truncated
) {
}
