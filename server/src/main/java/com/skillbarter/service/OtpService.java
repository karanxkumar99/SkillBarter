package com.skillbarter.service;

import com.skillbarter.entity.OtpToken;
import com.skillbarter.entity.User;
import com.skillbarter.exception.ApiException;
import com.skillbarter.repository.OtpTokenRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

/**
 * Cryptographically secure 6-digit OTP generator & validator.
 * Stores ONLY BCrypt hashes — never logs or returns plaintext OTPs.
 */
@Service
public class OtpService {

    private final SecureRandom random = new SecureRandom();
    private final OtpTokenRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final int expiryMinutes;
    private final int resendCooldownSeconds;
    private final int maxPerHour;

    public OtpService(
            OtpTokenRepository otpRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.otp.expiry-minutes:10}") int expiryMinutes,
            @Value("${app.otp.resend-cooldown-seconds:60}") int resendCooldownSeconds,
            @Value("${app.otp.max-per-hour:5}") int maxPerHour
    ) {
        this.otpRepository = otpRepository;
        this.passwordEncoder = passwordEncoder;
        this.expiryMinutes = expiryMinutes;
        this.resendCooldownSeconds = resendCooldownSeconds;
        this.maxPerHour = maxPerHour;
    }

    public int getExpiryMinutes() {
        return expiryMinutes;
    }

    public String issueOtp(User user, OtpToken.Purpose purpose, boolean enforceCooldown) {
        String email = user.getEmail().trim().toLowerCase();
        Instant oneHourAgo = Instant.now().minus(Duration.ofHours(1));
        long recentCount = otpRepository.countByEmailIgnoreCaseAndPurposeAndCreatedAtAfter(email, purpose, oneHourAgo);
        if (recentCount >= maxPerHour) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many verification code requests. Please try again later.");
        }

        if (enforceCooldown) {
            otpRepository.findTopByEmailIgnoreCaseAndPurposeAndUsedAtIsNullOrderByCreatedAtDesc(email, purpose)
                .ifPresent(latest -> {
                    long elapsed = Duration.between(latest.getCreatedAt(), Instant.now()).getSeconds();
                    if (elapsed < resendCooldownSeconds) {
                        throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                                "Please wait " + (resendCooldownSeconds - elapsed) + " seconds before requesting another code.");
                    }
                });
        }

        // Invalidate prior unused OTPs for this email + purpose
        List<OtpToken> active = otpRepository.findByEmailIgnoreCaseAndPurposeAndUsedAtIsNull(email, purpose);
        Instant now = Instant.now();
        for (OtpToken old : active) {
            old.setUsedAt(now);
        }
        otpRepository.saveAll(active);

        // Generate 6-digit CSPRNG OTP
        int codeNum = random.nextInt(1_000_000);
        String otp = String.format("%06d", codeNum);

        OtpToken token = new OtpToken();
        token.setUserId(user.getId());
        token.setEmail(email);
        token.setPurpose(purpose);
        token.setOtpHash(passwordEncoder.encode(otp));
        token.setExpiresAt(now.plus(Duration.ofMinutes(expiryMinutes)));
        otpRepository.save(token);

        return otp;
    }

    public void validateAndConsume(User user, OtpToken.Purpose purpose, String rawOtp) {
        String email = user.getEmail().trim().toLowerCase();
        OtpToken token = otpRepository
                .findTopByEmailIgnoreCaseAndPurposeAndUsedAtIsNullOrderByCreatedAtDesc(email, purpose)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "No active verification code found. Please resend."));

        if (!user.getId().equals(token.getUserId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Verification code does not match this user.");
        }
        if (Instant.now().isAfter(token.getExpiresAt())) {
            token.setUsedAt(Instant.now());
            otpRepository.save(token);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Verification code has expired. Please request a new one.");
        }
        if (!passwordEncoder.matches(rawOtp.trim(), token.getOtpHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid verification code.");
        }

        token.setUsedAt(Instant.now());
        otpRepository.save(token);
    }
}
