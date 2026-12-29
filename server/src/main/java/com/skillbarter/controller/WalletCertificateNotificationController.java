package com.skillbarter.controller;

import com.skillbarter.entity.*;
import com.skillbarter.exception.ApiException;
import com.skillbarter.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api")
public class WalletCertificateNotificationController {

    private final CreditTransactionRepository txRepository;
    private final CertificateRecordRepository certRepository;
    private final NotificationRepository notificationRepository;
    private final ComplaintRepository complaintRepository;
    private final NotificationPreferenceRepository prefRepository;
    private final UserRepository userRepository;

    public WalletCertificateNotificationController(
            CreditTransactionRepository txRepository,
            CertificateRecordRepository certRepository,
            NotificationRepository notificationRepository,
            ComplaintRepository complaintRepository,
            NotificationPreferenceRepository prefRepository,
            UserRepository userRepository
    ) {
        this.txRepository = txRepository;
        this.certRepository = certRepository;
        this.notificationRepository = notificationRepository;
        this.complaintRepository = complaintRepository;
        this.prefRepository = prefRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/wallet")
    public Map<String, Object> wallet(@AuthenticationPrincipal User user) {
        return Map.of(
                "available_credits", user.getSkillCredits(),
                "transactions", txRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
        );
    }

    @GetMapping("/certificates")
    public List<CertificateRecord> myCertificates(@AuthenticationPrincipal User user) {
        return certRepository.findByStudentIdOrderByCreatedAtDesc(user.getId());
    }

    @GetMapping("/certificates/verify/{certificateCode}")
    public Map<String, Object> verifyCertificate(@PathVariable String certificateCode) {
        CertificateRecord cert = certRepository.findByCertificateCode(certificateCode)
                .orElse(null);
        if (cert == null) {
            return Map.of("verified", false, "message", "No certificate found for ID " + certificateCode);
        }
        boolean verified = "Verified & Approved".equalsIgnoreCase(cert.getStatus());
        User student = userRepository.findById(cert.getStudentId()).orElse(null);
        User mentor = userRepository.findById(cert.getMentorId()).orElse(null);
        return Map.of(
                "verified", verified,
                "status", cert.getStatus(),
                "certificate", Map.of(
                        "certificate_id", cert.getCertificateCode(),
                        "skill_name", cert.getSkillName(),
                        "student_name", student != null ? student.getFullName() : "Student",
                        "college_name", student != null && student.getCollegeName() != null ? student.getCollegeName() : "",
                        "mentor_name", mentor != null ? mentor.getFullName() : "Mentor",
                        "total_sessions", cert.getTotalSessions(),
                        "completion_date", cert.getIssuedAt() != null ? cert.getIssuedAt().toString() : ""
                )
        );
    }

    @GetMapping("/notifications")
    public List<NotificationItem> notifications(@AuthenticationPrincipal User user) {
        return notificationRepository.findByUserIdOrUserIdIsNullOrderByCreatedAtDesc(user.getId());
    }

    @PatchMapping("/notifications/{id}/read")
    public NotificationItem markRead(@AuthenticationPrincipal User user, @PathVariable Long id) {
        NotificationItem item = notificationRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found."));
        item.setRead(true);
        return notificationRepository.save(item);
    }

    @PatchMapping("/notifications/read-all")
    public Map<String, Object> markAllRead(@AuthenticationPrincipal User user) {
        List<NotificationItem> list = notificationRepository.findByUserIdOrUserIdIsNullOrderByCreatedAtDesc(user.getId());
        list.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(list);
        return Map.of("updated", list.size());
    }

    @GetMapping("/certificates/{certificateCode}/download")
    public Map<String, Object> authorizeCertificateDownload(
            @AuthenticationPrincipal User user,
            @PathVariable String certificateCode
    ) {
        CertificateRecord cert = certRepository.findByCertificateCode(certificateCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Certificate not found."));
        if (!user.getId().equals(cert.getStudentId()) && user.getRole() != User.Role.SUPER_ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only download your own certificate.");
        }
        if (!"Verified & Approved".equalsIgnoreCase(cert.getStatus())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Certificate is not yet Verified & Approved.");
        }
        return Map.of(
                "authorized", true,
                "certificate_code", cert.getCertificateCode(),
                "skill_name", cert.getSkillName(),
                "student_name", user.getFullName(),
                "status", cert.getStatus()
        );
    }

    @GetMapping("/notifications/preferences")
    public Map<String, Object> getPreferences(@AuthenticationPrincipal User user) {
        NotificationPreference pref = prefRepository.findById(user.getId())
                .orElseGet(() -> new NotificationPreference(user.getId()));
        return Map.of(
                "meeting_reminders", pref.isMeetingReminders(),
                "exchange_updates", pref.isExchangeUpdates(),
                "worker_updates", pref.isWorkerUpdates(),
                "security_alerts_locked", true
        );
    }

    @PatchMapping("/notifications/preferences")
    public Map<String, Object> updatePreferences(
            @AuthenticationPrincipal User user,
            @RequestBody Map<String, Boolean> body
    ) {
        NotificationPreference pref = prefRepository.findById(user.getId())
                .orElseGet(() -> new NotificationPreference(user.getId()));
        if (body.containsKey("meeting_reminders")) pref.setMeetingReminders(body.get("meeting_reminders"));
        if (body.containsKey("exchange_updates")) pref.setExchangeUpdates(body.get("exchange_updates"));
        if (body.containsKey("worker_updates")) pref.setWorkerUpdates(body.get("worker_updates"));
        prefRepository.save(pref);
        return getPreferences(user);
    }

    @PostMapping("/complaints")
    public Complaint fileComplaint(
            @AuthenticationPrincipal User user,
            @RequestBody Map<String, String> body
    ) {
        Complaint c = new Complaint();
        c.setComplaintCode("CMP-" + (System.currentTimeMillis() % 10000));
        c.setReporterId(user.getId());
        c.setSubject(body.getOrDefault("subject", "Support Request"));
        c.setCategory(body.getOrDefault("category", "General"));
        c.setPriority(Complaint.Priority.valueOf(body.getOrDefault("priority", "MEDIUM").toUpperCase()));
        c.setDetails(body.get("details"));
        return complaintRepository.save(c);
    }
}
