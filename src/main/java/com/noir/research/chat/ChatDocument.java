package com.noir.research.chat;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

/** The join that defines a chat's retrieval scope. Kept as plain ids — no bidirectional relations to manage. */
@Entity
@Table(name = "chat_documents")
@Getter
@Setter
@NoArgsConstructor
public class ChatDocument {

    @EmbeddedId
    private ChatDocumentId id;

    @Column(name = "attached_by", nullable = false)
    private UUID attachedBy;

    @Column(name = "attached_at", nullable = false)
    private Instant attachedAt = Instant.now();

    public static ChatDocument attach(UUID chatId,
                                      UUID documentId,
                                      UUID attachedBy) {
        ChatDocument cd = new ChatDocument();
        cd.setId(new ChatDocumentId(chatId, documentId));
        cd.setAttachedBy(attachedBy);
        return cd;
    }
}
