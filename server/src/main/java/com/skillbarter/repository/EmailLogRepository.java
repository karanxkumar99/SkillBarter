package com.skillbarter.repository;

import com.skillbarter.entity.EmailLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EmailLogRepository extends JpaRepository<EmailLog, Long> {
    boolean existsByDedupeKey(String dedupeKey);
    List<EmailLog> findByDeliveryStatusAndAttemptCountLessThan(EmailLog.DeliveryStatus status, int maxAttempts);
}
