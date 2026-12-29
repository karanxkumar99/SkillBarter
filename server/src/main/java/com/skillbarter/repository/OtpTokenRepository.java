package com.skillbarter.repository;

import com.skillbarter.entity.OtpToken;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OtpTokenRepository extends JpaRepository<OtpToken, Long> {
    Optional<OtpToken> findTopByEmailIgnoreCaseAndPurposeAndUsedAtIsNullOrderByCreatedAtDesc(
            String email, OtpToken.Purpose purpose
    );
    List<OtpToken> findByEmailIgnoreCaseAndPurposeAndUsedAtIsNull(
            String email, OtpToken.Purpose purpose
    );
    long countByEmailIgnoreCaseAndPurposeAndCreatedAtAfter(
            String email, OtpToken.Purpose purpose, Instant since
    );
}
