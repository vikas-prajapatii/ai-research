package com.noir.research.message;

import com.noir.research.chat.Chat;
import com.noir.research.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "messages")
@Getter
@Setter
@NoArgsConstructor
public class Message extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chat_id", nullable = false)
    private Chat chat;

    @Column(name = "author_id")
    private UUID authorId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private MessageRole role;

    @Column(nullable = false, columnDefinition = "text")
    private String content;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private MessageStatus status = MessageStatus.COMPLETE;

    @Column(nullable = false)
    private long seq;

    public static Message assistantMessage(
            Chat chat,
            String content,
            MessageStatus status,
            long seq) {

        Message m = new Message();
        m.setChat(chat);
        m.setRole(MessageRole.ASSISTANT);
        m.setContent(content);
        m.setStatus(status);
        m.setSeq(seq);
        return m;
    }

    public static Message userMessage(Chat chat,
                                      UUID authorId,
                                      String content,
                                      long seq) {
        Message m = new Message();
        m.setChat(chat);
        m.setAuthorId(authorId);
        m.setRole(MessageRole.USER);
        m.setContent(content);
        m.setSeq(seq);
        return m;
    }
}
