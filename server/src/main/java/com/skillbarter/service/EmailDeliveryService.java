package com.skillbarter.service;

import com.skillbarter.entity.EmailLog;
import com.skillbarter.entity.NotificationPreference;
import com.skillbarter.repository.EmailLogRepository;
import com.skillbarter.repository.NotificationPreferenceRepository;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;

/**
 * Real SMTP email delivery engine with:
 *  - Persistent deduplication via email_logs.dedupe_key (UNIQUE)
 *  - Preference enforcement for optional emails (critical security emails cannot be disabled)
 *  - Safe failure recording without exposing credentials or OTPs
 *  - Transient failure retry support
 */
@Service
public class EmailDeliveryService {

    private static final Logger log = LoggerFactory.getLogger(EmailDeliveryService.class);
    public static final int MAX_ATTEMPTS = 3;

    private final JavaMailSender mailSender;
    private final EmailLogRepository emailLogRepository;
    private final NotificationPreferenceRepository prefRepository;
    private final boolean mailEnabled;
    private final String smtpUsername;
    private final String smtpPassword;
    private final String fromEmail;
    private final String fromName;

    public EmailDeliveryService(
            JavaMailSender mailSender,
            EmailLogRepository emailLogRepository,
            NotificationPreferenceRepository prefRepository,
            @Value("${app.mail.enabled:true}") boolean mailEnabled,
            @Value("${spring.mail.username:}") String smtpUsername,
            @Value("${spring.mail.password:}") String smtpPassword,
            @Value("${app.mail.from-email:}") String fromEmail,
            @Value("${app.mail.from-name:SkillBarter}") String fromName
    ) {
        this.mailSender = mailSender;
        this.emailLogRepository = emailLogRepository;
        this.prefRepository = prefRepository;
        this.mailEnabled = mailEnabled;
        this.smtpUsername = smtpUsername;
        this.smtpPassword = smtpPassword;
        this.fromEmail = fromEmail.isBlank() ? smtpUsername : fromEmail;
        this.fromName = fromName;
    }

    public boolean isSmtpConfigured() {
        return mailEnabled && !smtpUsername.isBlank() && !smtpPassword.isBlank() && !fromEmail.isBlank();
    }

    public boolean isOptionalAllowed(Long userId, String category) {
        if (userId == null) return true;
        NotificationPreference pref = prefRepository.findById(userId).orElse(null);
        if (pref == null) return true;
        return switch (category) {
            case "MEETING_REMINDER" -> pref.isMeetingReminders();
            case "EXCHANGE_UPDATE" -> pref.isExchangeUpdates();
            case "WORKER_UPDATE" -> pref.isWorkerUpdates();
            default -> true; // SECURITY emails are never disabled
        };
    }

    @Async
    public void queueAndSend(
            String recipientEmail,
            Long recipientUserId,
            EmailTemplateService.TemplateType templateType,
            String relatedEntityId,
            String dedupeKey,
            EmailTemplateService.RenderedEmail rendered,
            boolean isOptional,
            String preferenceCategory
    ) {
        if (recipientEmail == null || recipientEmail.isBlank()) return;
        if (emailLogRepository.existsByDedupeKey(dedupeKey)) {
            return; // Strictly prevent duplicate emails
        }

        EmailLog entry = new EmailLog();
        entry.setRecipientEmail(recipientEmail.trim().toLowerCase());
        entry.setRecipientUserId(recipientUserId);
        entry.setTemplateType(templateType.name());
        entry.setRelatedEntityId(relatedEntityId);
        entry.setDedupeKey(dedupeKey);
        entry.setSubject(rendered.subject());
        // Never persist plaintext OTP HTML bodies in DB logs for security
        boolean isOtp = templateType == EmailTemplateService.TemplateType.REGISTRATION_OTP
                || templateType == EmailTemplateService.TemplateType.RESEND_OTP
                || templateType == EmailTemplateService.TemplateType.FORGOT_PASSWORD_OTP;
        entry.setHtmlBody(isOtp ? null : rendered.html());

        if (isOptional && !isOptionalAllowed(recipientUserId, preferenceCategory)) {
            entry.setDeliveryStatus(EmailLog.DeliveryStatus.SKIPPED);
            entry.setFailureReason("Disabled by user notification preferences.");
            emailLogRepository.save(entry);
            return;
        }

        entry.setDeliveryStatus(EmailLog.DeliveryStatus.PENDING);
        try {
            entry = emailLogRepository.save(entry);
        } catch (Exception dup) {
            return; // Race-condition duplicate caught by UNIQUE dedupe_key
        }

        attemptSend(entry, rendered.html());
    }

    public void attemptSend(EmailLog entry, String htmlBody) {
        entry.setAttemptCount(entry.getAttemptCount() + 1);

        if (!isSmtpConfigured()) {
            entry.setDeliveryStatus(EmailLog.DeliveryStatus.FAILED);
            entry.setFailureReason("SMTP credentials are not configured (set SMTP_USERNAME and SMTP_PASSWORD).");
            emailLogRepository.save(entry);
            log.warn("Email skipped [{}] template={}: SMTP not configured.", entry.getDedupeKey(), entry.getTemplateType());
            return;
        }

        try {
            MimeMessage mime = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, StandardCharsets.UTF_8.name());
            helper.setFrom(fromEmail, fromName);
            helper.setTo(entry.getRecipientEmail());
            helper.setSubject(entry.getSubject());
            helper.setText(htmlBody, true);
            mailSender.send(mime);

            entry.setDeliveryStatus(EmailLog.DeliveryStatus.SENT);
            entry.setSentAt(Instant.now());
            entry.setFailureReason(null);
            // Clear body after successful send to keep table compact
            entry.setHtmlBody(null);
            emailLogRepository.save(entry);
        } catch (Exception ex) {
            entry.setDeliveryStatus(EmailLog.DeliveryStatus.FAILED);
            String msg = ex.getClass().getSimpleName() + ": SMTP delivery failed.";
            entry.setFailureReason(msg.length() > 480 ? msg.substring(0, 480) : msg);
            emailLogRepository.save(entry);
            log.error("Email delivery failed [{}] template={} attempt={}",
                    entry.getDedupeKey(), entry.getTemplateType(), entry.getAttemptCount());
        }
    }

    public void retryFailedEmails() {
        if (!isSmtpConfigured()) return;
        List<EmailLog> retryable = emailLogRepository
                .findByDeliveryStatusAndAttemptCountLessThan(EmailLog.DeliveryStatus.FAILED, MAX_ATTEMPTS);
        for (EmailLog entry : retryable) {
            if (entry.getHtmlBody() == null || entry.getHtmlBody().isBlank()) continue;
            attemptSend(entry, entry.getHtmlBody());
        }
    }
}
