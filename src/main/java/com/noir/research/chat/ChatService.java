package com.noir.research.chat;

import com.noir.research.chat.dto.CreateChatRequest;
import com.noir.research.chat.dto.UpdateChatRequest;
import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.document.Document;
import com.noir.research.document.DocumentRepository;
import com.noir.research.workspace.Workspace;
import com.noir.research.workspace.WorkspaceService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final ChatRepository chatRepository;
    private final ChatDocumentRepository chatDocumentRepository;
    private final DocumentRepository documentRepository;
    private final WorkspaceService workspaceService;

    @Transactional
    public Chat create(UUID workspaceId, UUID ownerId, CreateChatRequest request) {
        Workspace workspace = workspaceService.get(workspaceId, ownerId);
        Chat chat = Chat.create(workspace, ownerId, request.title());
        chat = chatRepository.save(chat);
        workspaceService.adjustChatCount(workspaceId, 1);

        if (request.documentIds() != null && !request.documentIds().isEmpty()) {
            attach(chat, workspaceId, ownerId, request.documentIds());
        }
        return chat;
    }

    @Transactional(readOnly = true)
    public Chat get(UUID chatId, UUID ownerId) {
        return chatRepository.findByIdAndWorkspace_OwnerIdAndDeletedAtIsNull(chatId, ownerId)
                .orElseThrow(() -> ApiException.notFound("Chat"));
    }

    @Transactional(readOnly = true)
    public List<Chat> list(UUID workspaceId, UUID ownerId) {
        workspaceService.get(workspaceId, ownerId);
        return chatRepository.findAllByWorkspace_IdAndWorkspace_OwnerIdAndDeletedAtIsNullOrderByLastMessageAtDescCreatedAtDesc(
                workspaceId, ownerId);
    }

    @Transactional
    public Chat rename(UUID chatId, UUID ownerId, UpdateChatRequest request) {
        Chat chat = get(chatId, ownerId);
        chat.setTitle(request.title().trim());
        return chatRepository.save(chat);
    }

    @Transactional
    public void delete(UUID chatId, UUID ownerId) {
        Chat chat = get(chatId, ownerId);
        chat.softDelete();
        chatRepository.save(chat);
        workspaceService.adjustChatCount(chat.getWorkspace().getId(), -1);
    }

    @Transactional
    public void attachDocuments(UUID chatId, UUID ownerId, List<UUID> documentIds) {
        Chat chat = get(chatId, ownerId);
        attach(chat, chat.getWorkspace().getId(), ownerId, documentIds);
    }

    @Transactional(readOnly = true)
    public List<Document> listAttachedDocuments(UUID chatId, UUID ownerId) {
        Chat chat = get(chatId, ownerId);
        List<UUID> documentIds = chatDocumentRepository.findAllById_ChatId(chat.getId()).stream()
                .map(cd -> cd.getId().getDocumentId())
                .toList();
        return documentRepository.findAllById(documentIds);
    }

    @Transactional
    public void detachDocument(UUID chatId, UUID ownerId, UUID documentId) {
        Chat chat = get(chatId, ownerId);
        chatDocumentRepository.deleteByChatIdAndDocumentId(chat.getId(), documentId);
    }

    private void attach(Chat chat, UUID workspaceId,
                        UUID attachedBy,
                        List<UUID> documentIds) {
        for (UUID documentId : documentIds) {
            documentRepository.findByIdAndWorkspace_IdAndDeletedAtIsNull(documentId,
                            workspaceId)
                    .orElseThrow(() -> new ApiException(ErrorCode.CROSS_WORKSPACE,
                            "Document " + documentId + " does not belong to this workspace"));
            if (!chatDocumentRepository
                    .existsById_ChatIdAndId_DocumentId(chat.getId(), documentId)) {
                chatDocumentRepository.save(
                        ChatDocument.attach(chat.getId(), documentId, attachedBy)
                );
            }
        }
    }
}
