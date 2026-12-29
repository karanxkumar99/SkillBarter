package com.skillbarter.controller;

import com.skillbarter.entity.*;
import com.skillbarter.exception.ApiException;
import com.skillbarter.repository.*;
import com.skillbarter.service.EmailDeliveryService;
import com.skillbarter.service.EmailTemplateService;
import com.skillbarter.service.PhotoStorageService;
import com.skillbarter.service.SchedulingService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

@RestController
@RequestMapping("/api")
public class AdminWorkerController {

    private final UserRepository userRepository;
    private final SkillRepository skillRepository;
    private final BarterRequestRepository barterRepository;
    private final LearningSessionRepository sessionRepository;
    private final CertificateRecordRepository certificateRepository;
    private final ComplaintRepository complaintRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;
    private final EmailLogRepository emailLogRepository;
    private final PhotoStorageService photoStorageService;
    private final SchedulingService schedulingService;
    private final EmailTemplateService templateService;
    private final EmailDeliveryService deliveryService;
    private final PasswordEncoder passwordEncoder;
    private final String timezone;

    public AdminWorkerController(
            UserRepository userRepository,
            SkillRepository skillRepository,
            BarterRequestRepository barterRepository,
            LearningSessionRepository sessionRepository,
            CertificateRecordRepository certificateRepository,
            ComplaintRepository complaintRepository,
            NotificationRepository notificationRepository,
            AuditLogRepository auditLogRepository,
            EmailLogRepository emailLogRepository,
            PhotoStorageService photoStorageService,
            SchedulingService schedulingService,
            EmailTemplateService templateService,
            EmailDeliveryService deliveryService,
            PasswordEncoder passwordEncoder,
            @Value("${app.mail.timezone:Asia/Kolkata}") String timezone
    ) {
        this.userRepository = userRepository;
        this.skillRepository = skillRepository;
        this.barterRepository = barterRepository;
        this.sessionRepository = sessionRepository;
        this.certificateRepository = certificateRepository;
        this.complaintRepository = complaintRepository;
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
        this.emailLogRepository = emailLogRepository;
        this.photoStorageService = photoStorageService;
        this.schedulingService = schedulingService;
        this.templateService = templateService;
        this.deliveryService = deliveryService;
        this.passwordEncoder = passwordEncoder;
        this.timezone = timezone;
    }

    @GetMapping("/admin/dashboard/stats")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> dashboardStats() {
        List<User> students = userRepository.findByRole(User.Role.STUDENT);
        List<User> workers = userRepository.findByRole(User.Role.WORKER);
        List<LearningSession> sessions = sessionRepository.findAll();
        List<CertificateRecord> certs = certificateRepository.findAll();

        Map<String, Object> m = new HashMap<>();
        m.put("total_students", students.size());
        m.put("verified_students", students.stream().filter(User::isVerified).count());
        m.put("active_students", students.stream().filter(u -> u.getAccountStatus() == User.Status.ACTIVE).count());
        m.put("inactive_students", students.stream().filter(u -> u.getAccountStatus() != User.Status.ACTIVE).count());
        m.put("total_workers", workers.size());
        m.put("total_skills", skillRepository.count());
        m.put("total_barters", barterRepository.count());
        m.put("pending_barters", barterRepository.countByStatus(BarterRequest.Status.PENDING));
        m.put("active_barters", barterRepository.countByStatus(BarterRequest.Status.ACCEPTED));
        m.put("completed_barters", barterRepository.countByStatus(BarterRequest.Status.COMPLETED));
        m.put("cancelled_barters", barterRepository.countByStatus(BarterRequest.Status.CANCELLED));
        m.put("total_sessions", sessions.size());
        m.put("meetings_awaiting_links", sessions.stream().filter(s -> !s.isLinkPublished() && !"Cancelled".equals(s.getStatus())).count());
        m.put("certificates_issued", certs.stream().filter(c -> "Verified & Approved".equals(c.getStatus())).count());
        m.put("pending_certificates", certs.stream().filter(c -> !"Verified & Approved".equals(c.getStatus())).count());
        m.put("pending_complaints", complaintRepository.countByStatusNot(Complaint.Status.RESOLVED));
        return m;
    }

    @GetMapping("/admin/students")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<Map<String, Object>> listStudents() {
        return userRepository.findByRole(User.Role.STUDENT).stream()
                .map(AuthController::toSafeUser)
                .toList();
    }

    @GetMapping("/admin/workers")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<Map<String, Object>> listWorkers() {
        return userRepository.findByRole(User.Role.WORKER).stream()
                .map(AuthController::toSafeUser)
                .toList();
    }

    @PostMapping("/admin/workers")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> createWorker(
            @AuthenticationPrincipal User admin,
            @RequestBody Map<String, Object> body
    ) {
        String code = String.valueOf(body.getOrDefault("worker_id", "WRK-" + (System.currentTimeMillis() % 1000))).trim().toUpperCase();
        String email = String.valueOf(body.get("email")).trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Worker email already exists.");
        }
        String rawPwd = String.valueOf(body.getOrDefault("password", ""));
        if (rawPwd.length() < 8) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Worker password must be at least 8 characters.");
        }

        User w = new User();
        w.setAccountCode(code);
        w.setFullName(String.valueOf(body.get("full_name")).trim());
        w.setEmail(email);
        w.setDepartment(String.valueOf(body.getOrDefault("department", "Operations")));
        w.setPasswordHash(passwordEncoder.encode(rawPwd));
        w.setRole(User.Role.WORKER);
        w.setAccountStatus(User.Status.ACTIVE);
        w.setVerified(true);
        w.setSkillCredits(0);
        if (body.get("permissions") instanceof List<?> list) {
            w.setPermissionsCsv(String.join(",", list.stream().map(String::valueOf).toList()));
        }
        userRepository.save(w);
        auditLogRepository.save(new AuditLog(admin.getAccountCode(), "Created worker " + code, "Workers"));
        return AuthController.toSafeUser(w);
    }

    @PatchMapping("/admin/workers/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> updateWorker(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body
    ) {
        User w = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Worker not found."));
        if (body.containsKey("status")) {
            w.setAccountStatus(User.Status.valueOf(String.valueOf(body.get("status")).toUpperCase()));
        }
        if (body.containsKey("permissions") && body.get("permissions") instanceof List<?> list) {
            w.setPermissionsCsv(String.join(",", list.stream().map(String::valueOf).toList()));
        }
        if (body.containsKey("new_password")) {
            String np = String.valueOf(body.get("new_password"));
            if (np.length() < 8) throw new ApiException(HttpStatus.BAD_REQUEST, "Password must be at least 8 characters.");
            w.setPasswordHash(passwordEncoder.encode(np));
        }
        userRepository.save(w);
        auditLogRepository.save(new AuditLog(admin.getAccountCode(), "Updated worker " + w.getAccountCode(), "Workers"));
        return AuthController.toSafeUser(w);
    }

    @DeleteMapping("/admin/students/{id}/photo")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> removeStudentPhoto(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id
    ) {
        User student = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student not found."));
        photoStorageService.deleteQuietly(student.getAvatarPath());
        student.setAvatarPath(null);
        userRepository.save(student);
        auditLogRepository.save(new AuditLog(admin.getAccountCode(), "Removed photo for " + student.getAccountCode(), "Moderation"));
        return Map.of("removed", true);
    }

    @PatchMapping("/admin/certificates/{certificateCode}/status")
    @PreAuthorize("hasRole('SUPER_ADMIN') or hasAuthority('PERM_REVIEW_CERTIFICATES')")
    public CertificateRecord updateCertificateStatus(
            @AuthenticationPrincipal User staff,
            @PathVariable String certificateCode,
            @RequestBody Map<String, String> body
    ) {
        CertificateRecord cert = certificateRepository.findByCertificateCode(certificateCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Certificate not found."));
        String nextStatus = body.getOrDefault("status", cert.getStatus());
        cert.setStatus(nextStatus);
        if ("Verified & Approved".equals(nextStatus)) {
            cert.setIssuedAt(Instant.now());
            userRepository.findById(cert.getStudentId()).ifPresent(student -> {
                deliveryService.queueAndSend(
                        student.getEmail(), student.getId(),
                        EmailTemplateService.TemplateType.CERTIFICATE_VERIFIED,
                        cert.getCertificateCode(),
                        "CERT_VERIFIED:" + cert.getCertificateCode(),
                        templateService.certificateVerified(student.getFullName(), cert.getSkillName(), cert.getCertificateCode()),
                        false, "SECURITY"
                );
                deliveryService.queueAndSend(
                        student.getEmail(), student.getId(),
                        EmailTemplateService.TemplateType.CERTIFICATE_DOWNLOAD_READY,
                        cert.getCertificateCode(),
                        "CERT_DL_READY:" + cert.getCertificateCode(),
                        templateService.certificateDownloadReady(student.getFullName(), cert.getSkillName(), cert.getCertificateCode()),
                        false, "SECURITY"
                );
            });
        }
        certificateRepository.save(cert);
        auditLogRepository.save(new AuditLog(staff.getAccountCode(), "Updated certificate " + certificateCode + " to " + nextStatus, "Certificates"));
        return cert;
    }

    @PatchMapping("/management/complaints/{id}/status")
    @PreAuthorize("hasRole('SUPER_ADMIN') or hasAuthority('PERM_HANDLE_COMPLAINTS')")
    public Complaint updateComplaintStatus(
            @AuthenticationPrincipal User staff,
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        Complaint c = complaintRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Complaint not found."));
        c.setStatus(Complaint.Status.valueOf(body.getOrDefault("status", "IN_REVIEW").toUpperCase()));
        complaintRepository.save(c);
        if (c.getAssignedWorkerId() != null) {
            userRepository.findById(c.getAssignedWorkerId()).ifPresent(worker ->
                    deliveryService.queueAndSend(
                            worker.getEmail(), worker.getId(),
                            EmailTemplateService.TemplateType.WORKER_TASK_STATUS_UPDATE,
                            c.getComplaintCode(),
                            "WRK_STATUS:" + c.getComplaintCode() + ":" + c.getStatus() + ":" + worker.getId(),
                            templateService.workerTaskStatusUpdate(worker.getFullName(), c.getComplaintCode(), c.getStatus().name()),
                            true, "WORKER_UPDATE"
                    )
            );
        }
        auditLogRepository.save(new AuditLog(staff.getAccountCode(), "Updated complaint " + c.getComplaintCode() + " to " + c.getStatus(), "Complaints"));
        return c;
    }

    @PostMapping("/admin/notifications/broadcast")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public NotificationItem broadcast(
            @AuthenticationPrincipal User admin,
            @RequestBody Map<String, String> body
    ) {
        NotificationItem n = new NotificationItem();
        n.setUserId(null); // null = broadcast to all users
        n.setType("ADMIN_BROADCAST");
        n.setTitle(body.getOrDefault("title", "Platform Announcement"));
        n.setBody(body.getOrDefault("body", ""));
        n.setHref("/notifications");
        NotificationItem saved = notificationRepository.save(n);
        auditLogRepository.save(new AuditLog(admin.getAccountCode(), "Broadcast notification: " + saved.getTitle(), "Notifications"));
        return saved;
    }

    @GetMapping("/admin/audit-logs")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<AuditLog> auditLogs() {
        return auditLogRepository.findAll();
    }

    @GetMapping("/management/sessions")
    @PreAuthorize("hasRole('SUPER_ADMIN') or hasRole('WORKER')")
    public List<LearningSession> listStaffSessions(@AuthenticationPrincipal User staff) {
        if (staff.getRole() == User.Role.SUPER_ADMIN) {
            return sessionRepository.findAll();
        }
        return sessionRepository.findByAssignedWorkerId(staff.getId());
    }

    @PatchMapping("/admin/sessions/{sessionId}/assign-worker")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public LearningSession assignWorkerToSession(
            @AuthenticationPrincipal User admin,
            @PathVariable Long sessionId,
            @RequestBody Map<String, Object> body
    ) {
        LearningSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Session not found."));
        Object rawWorkerId = body.get("worker_id");
        if (rawWorkerId == null || String.valueOf(rawWorkerId).isBlank()) {
            session.setAssignedWorkerId(null);
        } else {
            Long workerId = Long.valueOf(String.valueOf(rawWorkerId));
            User worker = userRepository.findById(workerId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Worker not found."));
            if (worker.getRole() != User.Role.WORKER) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Target user is not a worker.");
            }
            session.setAssignedWorkerId(worker.getId());
            auditLogRepository.save(new AuditLog(admin.getAccountCode(),
                    "Assigned " + worker.getAccountCode() + " to session " + session.getSessionCode(), "Meetings"));
            deliveryService.queueAndSend(
                    worker.getEmail(), worker.getId(),
                    EmailTemplateService.TemplateType.WORKER_TASK_ASSIGNED,
                    session.getSessionCode(),
                    "WRK_TASK:" + session.getSessionCode() + ":" + worker.getId(),
                    templateService.workerTaskAssigned(
                            worker.getFullName(),
                            "Manage Meeting · " + session.getSessionCode(),
                            session.getSkillExchanged(),
                            session.getSessionDate().toString()
                    ),
                    true, "WORKER_UPDATE"
            );
        }
        return sessionRepository.save(session);
    }

    @GetMapping("/management/complaints")
    @PreAuthorize("hasRole('SUPER_ADMIN') or hasAuthority('PERM_HANDLE_COMPLAINTS')")
    public List<Complaint> listComplaints(@AuthenticationPrincipal User staff) {
        if (staff.getRole() == User.Role.SUPER_ADMIN) {
            return complaintRepository.findAll();
        }
        return complaintRepository.findByAssignedWorkerIdOrderByCreatedAtDesc(staff.getId());
    }

    @GetMapping("/management/certificates")
    @PreAuthorize("hasRole('SUPER_ADMIN') or hasAuthority('PERM_REVIEW_CERTIFICATES')")
    public List<CertificateRecord> listStaffCertificates() {
        return certificateRepository.findAll();
    }

    @GetMapping("/admin/email-logs")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<Map<String, Object>> emailLogs() {
        return emailLogRepository.findAll().stream()
                .map(e -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("id", e.getId());
                    m.put("recipient_email", e.getRecipientEmail());
                    m.put("template_type", e.getTemplateType());
                    m.put("related_entity_id", e.getRelatedEntityId());
                    m.put("delivery_status", e.getDeliveryStatus().name());
                    m.put("attempt_count", e.getAttemptCount());
                    m.put("failure_reason", e.getFailureReason());
                    m.put("created_at", e.getCreatedAt().toString());
                    m.put("sent_at", e.getSentAt() != null ? e.getSentAt().toString() : null);
                    return m;
                })
                .toList();
    }

    @PatchMapping("/admin/students/{id}/status")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> updateStudentStatus(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        User student = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student not found."));
        User.Status next = User.Status.valueOf(body.getOrDefault("status", "ACTIVE"));
        student.setAccountStatus(next);
        userRepository.save(student);
        auditLogRepository.save(new AuditLog(admin.getAccountCode(), "Set student " + student.getAccountCode() + " to " + next, "Accounts"));
        return AuthController.toSafeUser(student);
    }

    @PatchMapping("/management/meetings/{sessionId}/link")
    @PreAuthorize("hasRole('SUPER_ADMIN') or hasAuthority('PERM_PUBLISH_MEETING_LINKS')")
    public LearningSession publishMeetingLink(
            @AuthenticationPrincipal User staff,
            @PathVariable Long sessionId,
            @RequestBody Map<String, Object> body
    ) {
        LearningSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Session not found."));
        String link = String.valueOf(body.getOrDefault("meeting_link", "")).trim();
        if (!link.startsWith("https://")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Meeting link must start with https://");
        }
        session.setMeetingLink(link);
        session.setMeetingProvider(String.valueOf(body.getOrDefault("meeting_provider", "Google Meet")));
        session.setLinkPublished(Boolean.parseBoolean(String.valueOf(body.getOrDefault("link_published", true))));
        session.setStatus(session.isLinkPublished() ? "Scheduled" : "Link Pending");
        sessionRepository.save(session);
        if (session.isLinkPublished()) {
            for (Long uid : List.of(session.getStudentAId(), session.getStudentBId())) {
                userRepository.findById(uid).ifPresent(student ->
                        deliveryService.queueAndSend(
                                student.getEmail(), student.getId(),
                                EmailTemplateService.TemplateType.MEETING_SCHEDULED,
                                session.getSessionCode(),
                                "MTG_SCHED:" + session.getSessionCode() + ":" + uid,
                                templateService.meetingScheduled(
                                        student.getFullName(),
                                        session.getSessionCode(),
                                        session.getSkillExchanged(),
                                        session.getSessionDate().toString(),
                                        session.getStartTime() + " – " + session.getEndTime(),
                                        timezone,
                                        "Available on your dashboard 15 minutes before start."
                                ),
                                true, "MEETING_REMINDER"
                        )
                );
            }
        }
        auditLogRepository.save(new AuditLog(staff.getAccountCode(), "Published meeting link for " + session.getSessionCode(), "Meetings"));
        return session;
    }

    @PostMapping("/sessions")
    public Map<String, Object> scheduleSession(
            @AuthenticationPrincipal User currentUser,
            @RequestBody Map<String, Object> body
    ) {
        Long studentBId = Long.valueOf(String.valueOf(body.get("student_b_id")));
        LocalDate date = LocalDate.parse(String.valueOf(body.get("date")));
        LocalTime startTime = LocalTime.parse(String.valueOf(body.get("start_time")));
        int duration = Integer.parseInt(String.valueOf(body.get("duration_minutes")));

        schedulingService.validateDailyLimitAndOverlap(
                currentUser.getId(), studentBId, date, startTime, duration, null
        );

        LearningSession s = new LearningSession();
        s.setSessionCode("SES-" + System.currentTimeMillis() % 100000);
        s.setBarterId(Long.valueOf(String.valueOf(body.getOrDefault("barter_id", 0))));
        s.setStudentAId(currentUser.getId());
        s.setStudentBId(studentBId);
        s.setSkillExchanged(String.valueOf(body.getOrDefault("skill_exchanged", "Skill Exchange")));
        s.setSessionDate(date);
        s.setStartTime(startTime);
        s.setEndTime(startTime.plusMinutes(duration));
        s.setDurationMinutes(duration);
        s.setStatus("Link Pending");
        s.setLinkPublished(false);
        sessionRepository.save(s);

        return schedulingService.toStudentView(s);
    }

    @GetMapping("/sessions/mine")
    public List<Map<String, Object>> mySessions(@AuthenticationPrincipal User user) {
        return sessionRepository.findAll().stream()
                .filter(s -> user.getId().equals(s.getStudentAId()) || user.getId().equals(s.getStudentBId()))
                .map(schedulingService::toStudentView)
                .toList();
    }
}
