package com.skillbarter.controller;

import com.skillbarter.entity.ChatMessage;
import com.skillbarter.entity.User;
import com.skillbarter.repository.ChatMessageRepository;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
public class ChatController {

    private final ChatMessageRepository chatRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public ChatController(ChatMessageRepository chatRepository, SimpMessagingTemplate messagingTemplate) {
        this.chatRepository = chatRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @GetMapping("/api/barter/{barterId}/messages")
    public List<ChatMessage> history(@PathVariable Long barterId) {
        return chatRepository.findByBarterIdOrderBySentAtAsc(barterId);
    }

    @PostMapping("/api/barter/{barterId}/messages")
    public ChatMessage sendRest(
            @AuthenticationPrincipal User user,
            @PathVariable Long barterId,
            @RequestBody Map<String, String> body
    ) {
        ChatMessage msg = new ChatMessage();
        msg.setBarterId(barterId);
        msg.setSenderId(user.getId());
        msg.setSenderName(user.getFullName());
        msg.setMessageText(body.getOrDefault("message_text", "").trim());
        ChatMessage saved = chatRepository.save(msg);
        messagingTemplate.convertAndSend("/topic/barter/" + barterId, saved);
        return saved;
    }

    @MessageMapping("/barter/{barterId}/send")
    public void sendWs(@DestinationVariable Long barterId, ChatMessage incoming) {
        incoming.setBarterId(barterId);
        ChatMessage saved = chatRepository.save(incoming);
        messagingTemplate.convertAndSend("/topic/barter/" + barterId, saved);
    }
}
