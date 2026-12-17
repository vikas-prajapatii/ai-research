package com.noir.research.chat;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ChatDocumentRepository extends JpaRepository<ChatDocument, ChatDocumentId> {

    List<ChatDocument> findAllById_ChatId(UUID chatId);

    boolean existsById_ChatIdAndId_DocumentId(UUID chatId, UUID documentId);

    @Modifying
    @Query("delete from ChatDocument cd where cd.id.chatId = :chatId and cd.id.documentId = :documentId")
    void deleteByChatIdAndDocumentId(@Param("chatId") UUID chatId, @Param("documentId") UUID documentId);

    @Modifying
    @Query("delete from ChatDocument cd where cd.id.documentId = :documentId")
    void deleteAllByDocumentId(@Param("documentId") UUID documentId);
}
