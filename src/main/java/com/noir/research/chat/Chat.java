package com.noir.research.chat;

import com.noir.research.common.SoftDeletable;
import com.noir.research.workspace.Workspace;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "chats")
@Getter
@Setter
@NoArgsConstructor
public class Chat extends SoftDeletable {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workspace_id", nullable = false)
    private Workspace workspace;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(nullable = false, length = 200)
    private String title = "New chat";

    @Column(name = "message_count", nullable = false)
    private int messageCount = 0;

    @Column(name = "last_message_at")
    private Instant lastMessageAt;

    public static Chat create(Workspace workspace,
                              UUID createdBy,
                              String title) {
        Chat chat = new Chat();
        chat.setWorkspace(workspace);
        chat.setCreatedBy(createdBy);
        if (title != null && !title.isBlank()) {
            chat.setTitle(title.trim());
        }
        return chat;
    }
}
