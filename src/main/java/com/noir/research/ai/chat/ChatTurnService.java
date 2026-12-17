package com.noir.research.ai.chat;

import com.noir.research.chat.Chat;
import com.noir.research.chat.ChatService;
import com.noir.research.message.Message;
import com.noir.research.message.MessageService;
import com.noir.research.message.MessageStatus;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChatTurnService {

    private static final Logger log = LoggerFactory.getLogger(ChatTurnService.class);

    private static final String FAILURE_REPLY =
            "Something went wrong while answering. Your question was saved — please try again.";

    private final ChatService chatService;
    private final MessageService messageService;
    private final RagAnswerService ragAnswerService;

    public Turn ask(UUID chatId, UUID ownerId, String question) {
        Chat chat = chatService.get(chatId, ownerId);
        Message userMessage = messageService.create(chatId, ownerId,
                question);

        GroundedAnswer answer;
        try {
            answer = ragAnswerService.answer(chat, userMessage);
        } catch (Exception e) {
            log.error("Answer generation failed for chat {}", chatId, e);
            Message failed = messageService.appendAssistant(
                    chatId, ownerId, FAILURE_REPLY, MessageStatus.FAILED);
            return new Turn(userMessage, failed,
                    new GroundedAnswer(FAILURE_REPLY, List.of(),
                            false, false));
        }

        Message assistantMessage = messageService.appendAssistant(
                chatId, ownerId, answer.content(), MessageStatus.COMPLETE);

        return new Turn(userMessage, assistantMessage, answer);
    }

    public record Turn(Message userMessage,
                       Message assistantMessage,
                       GroundedAnswer answer) {
    }
}
