package com.skillbarter.repository;

import com.skillbarter.entity.JarvisMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface JarvisMessageRepository extends JpaRepository<JarvisMessage, Long> {
    List<JarvisMessage> findByThreadIdOrderByCreatedAtAscIdAsc(Long threadId);
    Optional<JarvisMessage> findFirstByThreadIdOrderByCreatedAtDescIdDesc(Long threadId);
    void deleteByThreadId(Long threadId);
    void deleteByUserId(Long userId);
    long countByThreadId(Long threadId);
    long countByUserIdAndRoleAndCreatedAtAfter(Long userId, String role, Instant after);
    long countByRole(String role);
    long countByRoleAndCreatedAtAfter(String role, Instant after);
    long countByStatus(String status);
    List<JarvisMessage> findTop20ByRoleOrderByCreatedAtDesc(String role);

    @Query("SELECT COUNT(DISTINCT m.userId) FROM JarvisMessage m WHERE m.role = 'user'")
    long countDistinctUsers();

    @Query("SELECT COALESCE(SUM(m.promptTokens), 0) FROM JarvisMessage m")
    long sumPromptTokens();

    @Query("SELECT COALESCE(SUM(m.completionTokens), 0) FROM JarvisMessage m")
    long sumCompletionTokens();

    @Query("SELECT m.featureType, COUNT(m) FROM JarvisMessage m WHERE m.role = 'user' GROUP BY m.featureType")
    List<Object[]> countByFeatureType();
}
