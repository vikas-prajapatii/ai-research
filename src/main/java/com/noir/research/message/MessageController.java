package com.noir.research.message;

import com.noir.research.ai.chat.ChatTurnService;
import com.noir.research.ai.chat.dto.ChatTurnResponse;
import com.noir.research.ai.chat.dto.CitationResponse;
import com.noir.research.common.ApiResponse;
import com.noir.research.common.CursorPage;
import com.noir.research.message.dto.CreateMessageRequest;
import com.noir.research.message.dto.MessageResponse;
import com.noir.research.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class MessageController {

    private final MessageService messageService;
    private final ChatTurnService chatTurnService;

    @PostMapping("/api/v1/chats/{chatId}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ChatTurnResponse> create(
            @CurrentUser UUID userId,
            @PathVariable UUID chatId,
            @Valid @RequestBody CreateMessageRequest request) {
        ChatTurnService.Turn turn = chatTurnService.ask(chatId, userId,
                request.content());
        return ApiResponse.ok(new ChatTurnResponse(
                MessageResponse.from(turn.userMessage()),
                MessageResponse.from(turn.assistantMessage()),
                turn.answer().citations().stream().map(CitationResponse::from).toList(),
                turn.answer().grounded(),
                turn.answer().truncated()));
    }

    @GetMapping("/api/v1/chats/{chatId}/messages")
    public ApiResponse<CursorPage<MessageResponse>> list(
            @CurrentUser UUID userId, @PathVariable UUID chatId,
            @RequestParam(required = false) Long beforeSeq,
            @RequestParam(defaultValue = "50") int limit) {
        CursorPage<Message> page = messageService.list(chatId,
                userId, beforeSeq, limit);
        var items = page.items().stream().map(MessageResponse::from).toList();
        return ApiResponse.ok(new CursorPage<>(items,
                page.nextCursor(), page.hasMore()));
    }
}
