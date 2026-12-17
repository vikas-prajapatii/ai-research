package com.noir.research.chat;

import com.noir.research.chat.dto.AttachDocumentsRequest;
import com.noir.research.chat.dto.ChatResponse;
import com.noir.research.chat.dto.CreateChatRequest;
import com.noir.research.chat.dto.UpdateChatRequest;
import com.noir.research.common.ApiResponse;
import com.noir.research.document.dto.DocumentResponse;
import com.noir.research.security.CurrentUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/api/v1/workspaces/{wsId}/chats")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ChatResponse> create(
            @CurrentUser UUID userId,
            @PathVariable UUID wsId,
            @Valid @RequestBody CreateChatRequest request) {
        return ApiResponse.ok(ChatResponse.from(chatService.create(wsId, userId, request)));
    }

    @GetMapping("/api/v1/workspaces/{wsId}/chats")
    public ApiResponse<List<ChatResponse>> list(
            @CurrentUser UUID userId,
            @PathVariable UUID wsId) {
        List<ChatResponse> items = chatService.list(
                wsId, userId).stream().map(ChatResponse::from).toList();
        return ApiResponse.ok(items);
    }

    @GetMapping("/api/v1/chats/{chatId}")
    public ApiResponse<ChatResponse> get(@CurrentUser UUID userId, @PathVariable UUID chatId) {
        return ApiResponse.ok(ChatResponse
                .from(chatService.get(chatId, userId)));
    }

    @PatchMapping("/api/v1/chats/{chatId}")
    public ApiResponse<ChatResponse> rename(@CurrentUser UUID userId, @PathVariable UUID chatId,
                                            @Valid @RequestBody UpdateChatRequest request) {
        return ApiResponse.ok(ChatResponse.from(chatService.rename(chatId, userId, request)));
    }

    @DeleteMapping("/api/v1/chats/{chatId}")
    public ApiResponse<Void> delete(
            @CurrentUser UUID userId, @PathVariable UUID chatId) {
        chatService.delete(chatId, userId);
        return ApiResponse.ok(null);
    }

    @PostMapping("/api/v1/chats/{chatId}/documents")
    public ApiResponse<Void> attachDocuments(
            @CurrentUser UUID userId,
            @PathVariable UUID chatId,
            @Valid @RequestBody AttachDocumentsRequest request) {
        chatService.attachDocuments(chatId, userId, request.documentIds());
        return ApiResponse.ok(null);
    }

    @GetMapping("/api/v1/chats/{chatId}/documents")
    public ApiResponse<List<DocumentResponse>> listAttachedDocuments(@CurrentUser UUID userId,
                                                                     @PathVariable UUID chatId) {
        List<DocumentResponse> items = chatService.listAttachedDocuments(chatId, userId).stream()
                .map(DocumentResponse::from).toList();
        return ApiResponse.ok(items);
    }

    @DeleteMapping("/api/v1/chats/{chatId}/documents/{docId}")
    public ApiResponse<Void> detachDocument(@CurrentUser UUID userId, @PathVariable UUID chatId,
                                            @PathVariable UUID docId) {
        chatService.detachDocument(chatId, userId, docId);
        return ApiResponse.ok(null);
    }
}
