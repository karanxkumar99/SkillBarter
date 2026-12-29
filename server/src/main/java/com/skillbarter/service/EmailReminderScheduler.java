package com.skillbarter.service;

import com.skillbarter.entity.LearningSession;
import com.skillbarter.entity.User;
import com.skillbarter.repository.LearningSessionRepository;
import com.skillbarter.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

/**
 * Reliable persistent scheduler for:
 *  - Configurable 24-hour and 1-hour meeting reminders (respecting user timezone, never duplicates after restart)
 *  - Safe retry of transient failed SMTP deliveries
 */
@Component
public class EmailReminderScheduler {

    private final LearningSessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final EmailTemplateService templateService;
    private final EmailDeliveryService deliveryService;
    private final int primaryMinutes;
    private final int secondaryMinutes;
    private final ZoneId zoneId;

    public EmailReminderScheduler(
            LearningSessionRepository sessionRepository,
            UserRepository userRepository,
            EmailTemplateService templateService,
            EmailDeliveryService deliveryService,
            @Value("${app.mail.reminder.primary-minutes:1440}") int primaryMinutes,
            @Value("${app.mail.reminder.secondary-minutes:60}") int secondaryMinutes,
            @Value("${app.mail.timezone:Asia/Kolkata}") String timezone
    ) {
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.templateService = templateService;
        this.deliveryService = deliveryService;
        this.primaryMinutes = primaryMinutes;
        this.secondaryMinutes = secondaryMinutes;
        this.zoneId = ZoneId.of(timezone);
    }

    @Scheduled(fixedDelay = 60_000)
    public void sendDueMeetingReminders() {
        ZonedDateTime now = ZonedDateTime.now(zoneId);
        List<LearningSession> sessions = sessionRepository.findAll();

        for (LearningSession s : sessions) {
            if ("Cancelled".equalsIgnoreCase(s.getStatus()) || "Completed".equalsIgnoreCase(s.getStatus())) {
                continue;
            }
            ZonedDateTime start = LocalDateTime.of(s.getSessionDate(), s.getStartTime()).atZone(zoneId);
            long minsUntilStart = Duration.between(now, start).toMinutes();
            if (minsUntilStart <= 0) continue;

            if (minsUntilStart <= primaryMinutes && minsUntilStart > secondaryMinutes) {
                dispatchReminder(s, "24H", primaryMinutes >= 120 ? (primaryMinutes / 60) + " hours" : primaryMinutes + " minutes");
            } else if (minsUntilStart <= secondaryMinutes) {
                dispatchReminder(s, "1H", secondaryMinutes >= 120 ? (secondaryMinutes / 60) + " hours" : secondaryMinutes + " minutes");
            }
        }
    }

    @Scheduled(fixedDelay = 120_000)
    public void retryPendingFailures() {
        deliveryService.retryFailedEmails();
    }

    private void dispatchReminder(LearningSession s, String bucket, String windowLabel) {
        String timeRange = s.getStartTime() + " – " + s.getEndTime();
        String linkIfAllowed = (s.isLinkPublished() && "1H".equals(bucket)) ? s.getMeetingLink() : null;

        for (Long uid : List.of(s.getStudentAId(), s.getStudentBId())) {
            User student = userRepository.findById(uid).orElse(null);
            if (student == null) continue;
            var rendered = templateService.meetingReminder(
                    student.getFullName(),
                    s.getSessionCode(),
                    windowLabel,
                    s.getSessionDate().toString(),
                    timeRange,
                    zoneId.toString(),
                    linkIfAllowed
            );
            deliveryService.queueAndSend(
                    student.getEmail(),
                    student.getId(),
                    EmailTemplateService.TemplateType.MEETING_REMINDER,
                    s.getSessionCode(),
                    "REMINDER:" + s.getSessionCode() + ":" + bucket + ":" + student.getId(),
                    rendered,
                    true,
                    "MEETING_REMINDER"
            );
        }
    }
}
