package com.skillbarter.repository;

import com.skillbarter.entity.NotificationItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<NotificationItem, Long> {
    List<NotificationItem> findByUserIdOrUserIdIsNullOrderByCreatedAtDesc(Long userId);
}
