package com.skillbarter.controller;

import com.skillbarter.entity.*;
import com.skillbarter.exception.ApiException;
import com.skillbarter.repository.*;
import com.skillbarter.service.EmailDeliveryService;
import com.skillbarter.service.EmailTemplateService;
import com.skillbarter.service.SchedulingService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

@RestController
@RequestMapping("/api")
public class AvailabilityScheduleController {

    private static final List<String> WEEK_DAYS = List.of(
            "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
    );

    private final WeeklyAvailabilityRepository availabilityRepository;
    private final BarterRequestRepository barterRepository;
    private final LearningPlanRepository planRepository;
    private final LearningSessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final SchedulingService schedulingService;
    private final EmailTemplateService templateService;
    private final EmailDeliveryService deliveryService;

    public AvailabilityScheduleController(
            WeeklyAvailabilityRepository availabilityRepository,
            BarterRequestRepository barterRepository,
            LearningPlanRepository planRepository,
            LearningSessionRepository sessionRepository,
            UserRepository userRepository,
            SchedulingService schedulingService,
            EmailTemplateService templateService,
            EmailDeliveryService deliveryService
    ) {
        this.availabilityRepository = availabilityRepository;
        this.barterRepository = barterRepository;
        this.planRepository = planRepository;
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.schedulingService = schedulingService;
        this.templateService = templateService;
        this.deliveryService = deliveryService;
    }

    @PostMapping("/availability")
    @Transactional
    public Map<String, Object> saveAvailability(
            @AuthenticationPrincipal User user,
            @RequestBody Map<String, List<Map<String, String>>> weeklySlots
    ) {
        availabilityRepository.deleteByUserId(user.getId());
        List<WeeklyAvailability> saved = new ArrayList<>();
        for (String day : WEEK_DAYS) {
            for (Map<String, String> slot : weeklySlots.getOrDefault(day, List.of())) {
                LocalTime from = LocalTime.parse(slot.get("from"));
                LocalTime to = LocalTime.parse(slot.get("to"));
                if (!to.isAfter(from)) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid time range on " + day + ".");
                }
                WeeklyAvailability wa = new WeeklyAvailability();
                wa.setUserId(user.getId());
                wa.setDayOfWeek(day);
                wa.setStartTime(from);
                wa.setEndTime(to);
                saved.add(availabilityRepository.save(wa));
            }
        }
        return Map.of("saved_slots", saved.size(), "user_id", user.getId());
    }

    @GetMapping("/availability/{studentId}")
    public Map<String, List<Map<String, String>>> getByStudent(@PathVariable Long studentId) {
        List<WeeklyAvailability> rows = availabilityRepository.findByUserId(studentId);
        Map<String, List<Map<String, String>>> grouped = new LinkedHashMap<>();
        WEEK_DAYS.forEach(d -> grouped.put(d, new ArrayList<>()));
        for (WeeklyAvailability wa : rows) {
            grouped.computeIfAbsent(wa.getDayOfWeek(), k -> new ArrayList<>()).add(
                    Map.of("from", wa.getStartTime().toString(), "to", wa.getEndTime().toString())
            );
        }
        return grouped;
    }

    @GetMapping("/barter/{barterId}/common-slots")
    public Map<String, Object> commonSlots(@PathVariable Long barterId) {
        BarterRequest br = barterRepository.findById(barterId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Barter not found."));
        Map<String, List<Map<String, String>>> a = getByStudent(br.getSenderId());
        Map<String, List<Map<String, String>>> b = getByStudent(br.getReceiverId());

        Map<String, List<Map<String, Object>>> common = new LinkedHashMap<>();
        boolean hasAny = false;
        for (String day : WEEK_DAYS) {
            List<Map<String, Object>> overlaps = new ArrayList<>();
            for (Map<String, String> sa : a.getOrDefault(day, List.of())) {
                LocalTime aStart = LocalTime.parse(sa.get("from"));
                LocalTime aEnd = LocalTime.parse(sa.get("to"));
                for (Map<String, String> sb : b.getOrDefault(day, List.of())) {
                    LocalTime bStart = LocalTime.parse(sb.get("from"));
                    LocalTime bEnd = LocalTime.parse(sb.get("to"));
                    LocalTime start = aStart.isAfter(bStart) ? aStart : bStart;
                    LocalTime end = aEnd.isBefore(bEnd) ? aEnd : bEnd;
                    if (end.isAfter(start)) {
                        long mins = java.time.Duration.between(start, end).toMinutes();
                        overlaps.add(Map.of(
                                "from", start.toString(),
                                "to", end.toString(),
                                "duration_minutes", mins
                        ));
                        hasAny = true;
                    }
                }
            }
            common.put(day, overlaps);
        }
        return Map.of("barter_id", barterId, "has_common_availability", hasAny, "common_slots", common);
    }

    @PostMapping("/barter/{barterId}/learning-plan")
    public LearningPlan saveLearningPlan(
            @PathVariable Long barterId,
            @RequestBody Map<String, Object> body
    ) {
        LearningPlan plan = planRepository.findByBarterId(barterId).orElseGet(() -> {
            LearningPlan p = new LearningPlan();
            p.setBarterId(barterId);
            return p;
        });
        plan.setPlanJson(String.valueOf(body.getOrDefault("plan_json", "{}")));
        plan.setStudentAApproved(false);
        plan.setStudentBApproved(false);
        plan.setWorkflowStatus("Awaiting Student Approval");
        return planRepository.save(plan);
    }

    @PatchMapping("/barter/{barterId}/learning-plan/approve")
    public LearningPlan approvePlan(
            @AuthenticationPrincipal User user,
            @PathVariable Long barterId
    ) {
        BarterRequest br = barterRepository.findById(barterId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Barter not found."));
        LearningPlan plan = planRepository.findByBarterId(barterId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Learning plan not created yet."));

        if (user.getId().equals(br.getSenderId())) plan.setStudentAApproved(true);
        else if (user.getId().equals(br.getReceiverId())) plan.setStudentBApproved(true);
        else throw new ApiException(HttpStatus.FORBIDDEN, "Not a participant in this barter.");

        if (plan.isStudentAApproved() && plan.isStudentBApproved()) {
            plan.setWorkflowStatus("Confirmed");
            User a = userRepository.findById(br.getSenderId()).orElse(null);
            User b = userRepository.findById(br.getReceiverId()).orElse(null);
            if (a != null && b != null) {
                deliveryService.queueAndSend(
                        a.getEmail(), a.getId(),
                        EmailTemplateService.TemplateType.MUTUAL_APPROVAL_CONFIRMED,
                        br.getBarterCode(),
                        "MUTUAL_OK:" + br.getBarterCode() + ":" + a.getId(),
                        templateService.mutualApprovalConfirmed(a.getFullName(), b.getFullName(), br.getBarterCode()),
                        true, "EXCHANGE_UPDATE"
                );
                deliveryService.queueAndSend(
                        b.getEmail(), b.getId(),
                        EmailTemplateService.TemplateType.MUTUAL_APPROVAL_CONFIRMED,
                        br.getBarterCode(),
                        "MUTUAL_OK:" + br.getBarterCode() + ":" + b.getId(),
                        templateService.mutualApprovalConfirmed(b.getFullName(), a.getFullName(), br.getBarterCode()),
                        true, "EXCHANGE_UPDATE"
                );
            }
        }
        return planRepository.save(plan);
    }

    @GetMapping("/barter/{barterId}/weekly-schedule")
    public Map<String, Object> weeklySchedule(@PathVariable Long barterId) {
        LearningPlan plan = planRepository.findByBarterId(barterId).orElse(null);
        List<LearningSession> sessions = sessionRepository.findByBarterId(barterId);
        return Map.of(
                "barter_id", barterId,
                "workflow_status", plan != null ? plan.getWorkflowStatus() : "Learning Plan Pending",
                "sessions", sessions.stream().map(schedulingService::toStudentView).toList()
        );
    }

    @PatchMapping("/sessions/{sessionId}/reschedule")
    public Map<String, Object> reschedule(
            @PathVariable Long sessionId,
            @RequestBody Map<String, Object> body
    ) {
        LearningSession s = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Session not found."));
        LocalDate date = LocalDate.parse(String.valueOf(body.getOrDefault("date", s.getSessionDate())));
        LocalTime start = LocalTime.parse(String.valueOf(body.getOrDefault("start_time", s.getStartTime())));
        int duration = Integer.parseInt(String.valueOf(body.getOrDefault("duration_minutes", s.getDurationMinutes())));

        schedulingService.validateDailyLimitAndOverlap(
                s.getStudentAId(), s.getStudentBId(), date, start, duration, s.getId()
        );
        s.setSessionDate(date);
        s.setStartTime(start);
        s.setEndTime(start.plusMinutes(duration));
        s.setDurationMinutes(duration);
        s.setStatus(s.isLinkPublished() ? "Scheduled" : "Link Pending");
        sessionRepository.save(s);
        notifySessionChange(s, "Rescheduled", date + " · " + start + "–" + s.getEndTime() + " (" + duration + " min)");
        return schedulingService.toStudentView(s);
    }

    @PatchMapping("/sessions/{sessionId}/cancel")
    public Map<String, Object> cancel(@PathVariable Long sessionId) {
        LearningSession s = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Session not found."));
        s.setStatus("Cancelled");
        sessionRepository.save(s);
        notifySessionChange(s, "Cancelled", "Session on " + s.getSessionDate() + " was cancelled.");
        return schedulingService.toStudentView(s);
    }

    private void notifySessionChange(LearningSession s, String actionLabel, String detailsText) {
        for (Long uid : List.of(s.getStudentAId(), s.getStudentBId())) {
            userRepository.findById(uid).ifPresent(student ->
                    deliveryService.queueAndSend(
                            student.getEmail(), student.getId(),
                            EmailTemplateService.TemplateType.MEETING_UPDATED_OR_CANCELLED,
                            s.getSessionCode(),
                            "MTG_" + actionLabel.toUpperCase() + ":" + s.getSessionCode() + ":" + uid + ":" + System.currentTimeMillis(),
                            templateService.meetingUpdatedOrCancelled(student.getFullName(), s.getSessionCode(), actionLabel, detailsText),
                            true, "MEETING_REMINDER"
                    )
            );
        }
    }
}
