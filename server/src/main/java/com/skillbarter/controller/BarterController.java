package com.skillbarter.controller;

import com.skillbarter.entity.*;
import com.skillbarter.exception.ApiException;
import com.skillbarter.repository.*;
import com.skillbarter.service.EmailDeliveryService;
import com.skillbarter.service.EmailTemplateService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/barter")
public class BarterController {

    private final BarterRequestRepository barterRepository;
    private final UserRepository userRepository;
    private final CertificateRecordRepository certificateRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;
    private final EmailTemplateService templateService;
    private final EmailDeliveryService deliveryService;

    public BarterController(
            BarterRequestRepository barterRepository,
            UserRepository userRepository,
            CertificateRecordRepository certificateRepository,
            NotificationRepository notificationRepository,
            AuditLogRepository auditLogRepository,
            EmailTemplateService templateService,
            EmailDeliveryService deliveryService
    ) {
        this.barterRepository = barterRepository;
        this.userRepository = userRepository;
        this.certificateRepository = certificateRepository;
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
        this.templateService = templateService;
        this.deliveryService = deliveryService;
    }

    @GetMapping
    public List<Map<String, Object>> listMine(@AuthenticationPrincipal User user) {
        return barterRepository.findBySenderIdOrReceiverIdOrderByCreatedAtDesc(user.getId(), user.getId())
                .stream()
                .map(b -> toView(b, user.getId()))
                .toList();
    }

    @GetMapping("/{id}")
    public Map<String, Object> getById(@AuthenticationPrincipal User user, @PathVariable Long id) {
        BarterRequest b = barterRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Barter not found."));
        if (!user.getId().equals(b.getSenderId()) && !user.getId().equals(b.getReceiverId())
                && user.getRole() == User.Role.STUDENT) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not a participant in this barter.");
        }
        return toView(b, user.getId());
    }

    @PostMapping("/request")
    public ResponseEntity<Map<String, Object>> createRequest(
            @AuthenticationPrincipal User sender,
            @RequestBody Map<String, Object> body
    ) {
        Long receiverId = Long.valueOf(String.valueOf(body.get("receiver_id")));
        if (sender.getId().equals(receiverId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot send a barter request to yourself.");
        }
        userRepository.findById(receiverId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Receiver student not found."));

        BarterRequest.BarterMode mode = BarterRequest.BarterMode.valueOf(
                String.valueOf(body.getOrDefault("barter_mode", "DIRECT_SWAP")).toUpperCase()
        );
        if (mode == BarterRequest.BarterMode.CREDIT_BASED && sender.getSkillCredits() < 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Insufficient Skill Credits (minimum 1 required).");
        }

        BarterRequest br = new BarterRequest();
        br.setBarterCode("SB-" + (System.currentTimeMillis() % 100000));
        br.setSenderId(sender.getId());
        br.setReceiverId(receiverId);
        br.setOfferedSkill(String.valueOf(body.getOrDefault("offered_skill", "1 Skill Credit")));
        br.setRequestedSkill(String.valueOf(body.get("requested_skill")));
        br.setBarterMode(mode);
        br.setTotalSessions(Integer.parseInt(String.valueOf(body.getOrDefault("total_sessions", 1))));
        br.setNote(body.get("note") != null ? String.valueOf(body.get("note")) : null);
        br.setStatus(BarterRequest.Status.PENDING);
        barterRepository.save(br);

        notify(receiverId, "BARTER_REQUEST", "New barter request · " + br.getBarterCode(),
                sender.getFullName() + " requested " + br.getRequestedSkill() + ".", "/barters");
        userRepository.findById(receiverId).ifPresent(receiver ->
                deliveryService.queueAndSend(
                        receiver.getEmail(),
                        receiver.getId(),
                        EmailTemplateService.TemplateType.EXCHANGE_REQUEST_NEW,
                        br.getBarterCode(),
                        "EXCH_NEW:" + br.getBarterCode() + ":" + receiver.getId(),
                        templateService.exchangeRequestNew(
                                receiver.getFullName(),
                                sender.getFullName(),
                                br.getOfferedSkill() + " ↔ " + br.getRequestedSkill(),
                                br.getBarterCode()
                        ),
                        true,
                        "EXCHANGE_UPDATE"
                )
        );
        auditLogRepository.save(new AuditLog(sender.getAccountCode(), "Created barter " + br.getBarterCode(), "Barters"));
        return ResponseEntity.status(HttpStatus.CREATED).body(toView(br, sender.getId()));
    }

    @PatchMapping("/{id}/status")
    public Map<String, Object> updateStatus(
            @AuthenticationPrincipal User user,
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        BarterRequest br = barterRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Barter not found."));
        if (!user.getId().equals(br.getReceiverId()) && user.getRole() == User.Role.STUDENT) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the receiver can accept or reject this request.");
        }
        BarterRequest.Status next = BarterRequest.Status.valueOf(body.get("status").toUpperCase());
        br.setStatus(next);
        barterRepository.save(br);

        notify(br.getSenderId(), "BARTER_" + next.name(),
                "Barter " + br.getBarterCode() + " " + next.name().toLowerCase(),
                next == BarterRequest.Status.ACCEPTED
                    ? "Open Shared Schedule to submit weekly availability and agree on a learning plan."
                    : "Barter status updated.",
                next == BarterRequest.Status.ACCEPTED ? "/barters/" + br.getId() + "/schedule" : "/barters");
        userRepository.findById(br.getSenderId()).ifPresent(sender ->
                deliveryService.queueAndSend(
                        sender.getEmail(),
                        sender.getId(),
                        EmailTemplateService.TemplateType.EXCHANGE_STATUS_UPDATED,
                        br.getBarterCode(),
                        "EXCH_STATUS:" + br.getBarterCode() + ":" + next.name() + ":" + sender.getId(),
                        templateService.exchangeStatusUpdated(
                                sender.getFullName(),
                                user.getFullName(),
                                next.name(),
                                br.getBarterCode(),
                                br.getOfferedSkill() + " ↔ " + br.getRequestedSkill()
                        ),
                        true,
                        "EXCHANGE_UPDATE"
                )
        );
        auditLogRepository.save(new AuditLog(user.getAccountCode(), "Set barter " + br.getBarterCode() + " to " + next, "Barters"));
        return toView(br, user.getId());
    }

    @PostMapping("/{id}/complete")
    public Map<String, Object> complete(
            @AuthenticationPrincipal User user,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body
    ) {
        BarterRequest br = barterRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Barter not found."));
        if (!user.getId().equals(br.getSenderId()) && !user.getId().equals(br.getReceiverId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not authorized to complete this barter.");
        }
        br.setStatus(BarterRequest.Status.COMPLETED);
        barterRepository.save(br);

        // Create certificate record in Awaiting Mentor Approval / Verification Pending (NEVER auto-verified)
        CertificateRecord cert = new CertificateRecord();
        cert.setCertificateCode("SB-CERT-" + br.getId() + "-" + (System.currentTimeMillis() % 1000));
        cert.setBarterId(br.getId());
        cert.setStudentId(br.getSenderId());
        cert.setMentorId(br.getReceiverId());
        cert.setSkillName(br.getRequestedSkill());
        cert.setTotalSessions(br.getTotalSessions());
        cert.setStatus("Verification Pending");
        certificateRepository.save(cert);

        notify(br.getSenderId(), "CERTIFICATE_STATUS", "Certificate Verification Pending",
                cert.getCertificateCode() + " awaits backend approval before download.", "/certificates");
        auditLogRepository.save(new AuditLog(user.getAccountCode(), "Completed barter " + br.getBarterCode(), "Barters"));

        return Map.of("barter", toView(br, user.getId()), "certificate_code", cert.getCertificateCode(), "certificate_status", cert.getStatus());
    }

    private void notify(Long userId, String type, String title, String body, String href) {
        NotificationItem n = new NotificationItem();
        n.setUserId(userId);
        n.setType(type);
        n.setTitle(title);
        n.setBody(body);
        n.setHref(href);
        notificationRepository.save(n);
    }

    private Map<String, Object> toView(BarterRequest b, Long viewerId) {
        Long partnerId = viewerId.equals(b.getSenderId()) ? b.getReceiverId() : b.getSenderId();
        User partner = userRepository.findById(partnerId).orElse(null);
        Map<String, Object> m = new HashMap<>();
        m.put("barter_id", b.getId());
        m.put("barter_code", b.getBarterCode());
        m.put("sender_id", b.getSenderId());
        m.put("receiver_id", b.getReceiverId());
        m.put("direction", viewerId.equals(b.getSenderId()) ? "OUTGOING" : "INCOMING");
        m.put("partner_name", partner != null ? partner.getFullName() : "Student");
        m.put("partner_college", partner != null ? partner.getCollegeName() : "");
        m.put("partner_trust_score", partner != null ? partner.getTrustScore() : 5.0);
        m.put("offered_skill", b.getOfferedSkill());
        m.put("requested_skill", b.getRequestedSkill());
        m.put("barter_mode", b.getBarterMode().name());
        m.put("total_sessions", b.getTotalSessions());
        m.put("note", b.getNote());
        m.put("status", b.getStatus().name());
        m.put("created_at", b.getCreatedAt().toString());
        return m;
    }
}
