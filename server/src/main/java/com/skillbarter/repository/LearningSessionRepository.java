package com.skillbarter.repository;

import com.skillbarter.entity.LearningSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface LearningSessionRepository extends JpaRepository<LearningSession, Long> {
    List<LearningSession> findBySessionDateAndStatusNot(LocalDate date, String excludedStatus);
    List<LearningSession> findByBarterId(Long barterId);
    List<LearningSession> findByAssignedWorkerId(Long workerId);
    Optional<LearningSession> findBySessionCode(String sessionCode);
}
