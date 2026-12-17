package com.noir.research.message;

import com.noir.research.chat.Chat;
import com.noir.research.chat.ChatRepository;
import com.noir.research.chat.ChatService;
import com.noir.research.common.CursorPage;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class MessageService {

    private final MessageRepository messageRepository;
    private final ChatRepository chatRepository;
    private final ChatService chatService;

    @Transactional
    public Message create(UUID chatId, UUID ownerId, String content) {
        Chat chat = chatService.get(chatId, ownerId);
        long nextSeq = messageRepository.maxSeqForChat(chatId) + 1;
        Message message = Message.userMessage(chat, ownerId, content, nextSeq);
        message = messageRepository.save(message);

        chat.setMessageCount(chat.getMessageCount() + 1);
        chat.setLastMessageAt(Instant.now());
        chatRepository.save(chat);

        return message;
    }

    @Transactional
    public Message appendAssistant(UUID chatId, UUID ownerId, String content, MessageStatus status) {
        Chat chat = chatService.get(chatId, ownerId);
        long nextSeq = messageRepository.maxSeqForChat(chatId) + 1;
        Message message = messageRepository.save(
                Message.assistantMessage(chat, content, status, nextSeq));

        chat.setMessageCount(chat.getMessageCount() + 1);
        chat.setLastMessageAt(Instant.now());
        chatRepository.save(chat);

        return message;
    }

    @Transactional(readOnly = true)
    public List<Message> historyBefore(UUID chatId, long beforeSeq, int limit) {
        List<Message> newestFirst = messageRepository.findAllByChat_IdAndSeqLessThanOrderBySeqDesc(
                chatId, beforeSeq, PageRequest.of(0, Math.max(limit, 1)));
        List<Message> oldestFirst = new ArrayList<>(newestFirst);
        Collections.reverse(oldestFirst);
        return oldestFirst;
    }

    @Transactional(readOnly = true)
    public CursorPage<Message> list(UUID chatId, UUID ownerId,
                                    Long beforeSeq, int limit) {
        chatService.get(chatId, ownerId);
        int pageSize = Math.min(Math.max(limit, 1), 100);
        var pageable = PageRequest.of(0, pageSize + 1);

        List<Message> fetched = beforeSeq == null
                ? messageRepository.findAllByChat_IdOrderBySeqDesc(chatId, pageable)
                : messageRepository.findAllByChat_IdAndSeqLessThanOrderBySeqDesc(chatId, beforeSeq, pageable);

        boolean hasMore = fetched.size() > pageSize;
        List<Message> page = hasMore ? fetched.subList(0, pageSize) : fetched;
        Long nextCursor = page.isEmpty() ? null : page.get(page.size() - 1).getSeq();

        return new CursorPage<>(page, hasMore ? nextCursor : null, hasMore);
    }
}
