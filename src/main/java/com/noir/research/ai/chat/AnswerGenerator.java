package com.noir.research.ai.chat;

import com.noir.research.ai.context.PromptContext;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.Message;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class AnswerGenerator {

    private static final String SYSTEM_PROMPT = """
            You are a research assistant answering questions about the user's own documents.

            Answer using ONLY the numbered sources provided in the user's message.

            Rules:
            - Cite every claim with the matching marker, like [1] or [2].
            - If the sources do not contain the answer, say so plainly and stop. \
            Do not fill the gap from general knowledge.
            - If the sources only partly answer the question, answer the part they \
            cover and say what is missing.
            - Do not invent citation markers. Only use markers that appear in the sources.
            - Prefer the user's own wording over paraphrase when quoting.
            """;

    private final ChatClient.Builder chatClientBuilder;

    public String generate(String question,
                           PromptContext context,
                           List<Message> history) {

        String userMessage = """
                Sources:
                %s

                Question: %s
                """.formatted(context.text(), question);

        return chatClientBuilder.build()
                .prompt()
                .system(SYSTEM_PROMPT)
                .messages(history)
                .user(userMessage)
                .call()
                .content();
    }
}
