package com.skillbarter.service;

import com.skillbarter.entity.LearningSession;
import com.skillbarter.exception.ApiException;
import com.skillbarter.repository.LearningSessionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Authoritative server-side enforcement of:
 *  - Maximum 60 minutes per student per day (teaching + learning combined)
 *  - Overlap prevention for both participants
 *  - 15-minute meeting link visibility gate (unpublished links never exposed to students)
 */
@Service
public class SchedulingService {

    public static final int MAX_DAILY_MINUTES = 60;
    public static final int LINK_VISIBILITY_LEAD_MINUTES = 15;

    private final LearningSessionRepository sessionRepository;

    public SchedulingService(LearningSessionRepository sessionRepository) {
        this.sessionRepository = sessionRepository;
    }

    public void validateDailyLimitAndOverlap(
            Long studentAId,
            Long studentBId,
            LocalDate date,
            LocalTime startTime,
            int durationMinutes,
            Long excludeSessionId
    ) {
        if (durationMinutes <= 0 || durationMinutes > MAX_DAILY_MINUTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Duration must be between 1 and 60 minutes.");
        }
        LocalTime endTime = startTime.plusMinutes(durationMinutes);
        if (endTime.isBefore(startTime)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Session cannot cross midnight.");
        }

        List<LearningSession> existing = sessionRepository.findBySessionDateAndStatusNot(date, "Cancelled");
        int usedA = 0;
        int usedB = 0;

        for (LearningSession s : existing) {
            if (excludeSessionId != null && excludeSessionId.equals(s.getId())) continue;
            boolean involvesA = studentAId.equals(s.getStudentAId()) || studentAId.equals(s.getStudentBId());
            boolean involvesB = studentBId.equals(s.getStudentAId()) || studentBId.equals(s.getStudentBId());

            if (involvesA) usedA += s.getDurationMinutes();
            if (involvesB) usedB += s.getDurationMinutes();

            if ((involvesA || involvesB) && startTime.isBefore(s.getEndTime()) && endTime.isAfter(s.getStartTime())) {
                throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Overlapping session exists on " + date + " between " + s.getStartTime() + " and " + s.getEndTime() + "."
                );
            }
        }

        if (usedA + durationMinutes > MAX_DAILY_MINUTES) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "Daily limit exceeded for Student A: " + usedA + " min already booked (max 60 min/day)."
            );
        }
        if (usedB + durationMinutes > MAX_DAILY_MINUTES) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "Daily limit exceeded for Student B: " + usedB + " min already booked (max 60 min/day)."
            );
        }
    }

    /**
     * Strips unpublished or early meeting links before returning session DTO to a STUDENT.
     */
    public Map<String, Object> toStudentView(LearningSession s) {
        Map<String, Object> dto = new HashMap<>();
        dto.put("id", s.getId());
        dto.put("session_id", s.getSessionCode());
        dto.put("barter_id", s.getBarterId());
        dto.put("skill_exchanged", s.getSkillExchanged());
        dto.put("date", s.getSessionDate().toString());
        dto.put("start_time", s.getStartTime().toString());
        dto.put("end_time", s.getEndTime().toString());
        dto.put("duration_minutes", s.getDurationMinutes());
        dto.put("status", s.getStatus());
        dto.put("meeting_provider", s.getMeetingProvider());

        LocalDateTime start = LocalDateTime.of(s.getSessionDate(), s.getStartTime());
        LocalDateTime unlock = start.minusMinutes(LINK_VISIBILITY_LEAD_MINUTES);
        LocalDateTime now = LocalDateTime.now();

        boolean permitted = s.isLinkPublished()
                && s.getMeetingLink() != null
                && !s.getMeetingLink().isBlank()
                && !now.isBefore(unlock)
                && !"Cancelled".equals(s.getStatus());

        dto.put("link_available", permitted);
        dto.put("unlock_time", unlock.toLocalTime().toString());
        dto.put("meeting_link", permitted ? s.getMeetingLink() : null);
        dto.put("minutes_until_unlock", permitted ? 0 : Math.max(0, Duration.between(now, unlock).toMinutes()));
        return dto;
    }
}
