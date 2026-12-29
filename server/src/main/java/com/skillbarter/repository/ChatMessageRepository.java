package com.skillbarter.repository;

import com.skillbarter.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findByBarterIdOrderBySentAtAsc(Long barterId);
}
