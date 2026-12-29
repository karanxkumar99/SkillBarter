package com.skillbarter.controller;

import com.skillbarter.entity.AuditLog;
import com.skillbarter.entity.CreditTransaction;
import com.skillbarter.entity.OtpToken;
import com.skillbarter.entity.User;
import com.skillbarter.exception.ApiException;
import com.skillbarter.repository.AuditLogRepository;
import com.skillbarter.repository.CreditTransactionRepository;
import com.skillbarter.repository.UserRepository;
import com.skillbarter.security.JwtService;
import com.skillbarter.service.EmailDeliveryService;
import com.skillbarter.service.EmailTemplateService;
import com.skillbarter.service.OtpService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;
    private final CreditTransactionRepository creditTxRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final OtpService otpService;
    private final EmailTemplateService templateService;
    private final EmailDeliveryService deliveryService;

    public AuthController(
            UserRepository userRepository,
            AuditLogRepository auditLogRepository,
            CreditTransactionRepository creditTxRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            OtpService otpService,
            EmailTemplateService templateService,
            EmailDeliveryService deliveryService
    ) {
        this.userRepository = userRepository;
        this.auditLogRepository = auditLogRepository;
        this.creditTxRepository = creditTxRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.otpService = otpService;
        this.templateService = templateService;
        this.deliveryService = deliveryService;
    }

    public record RegisterRequest(
            @NotBlank String full_name,
            @NotBlank @Email String college_email,
            @NotBlank @Size(min = 8) String password,
            @NotBlank String college_name,
            @NotBlank String branch_year
    ) {}

    public record StudentLoginRequest(
            @NotBlank @Email String college_email,
            @NotBlank String password
    ) {}

    public record StaffLoginRequest(
            @NotBlank String account_id,
            @NotBlank String password
    ) {}

    public record VerifyOtpRequest(
            @NotBlank @Email String college_email,
            @NotBlank @Size(min = 6, max = 6) String otp
    ) {}

    public record EmailRequest(@NotBlank @Email String college_email) {}

    public record ResetPasswordRequest(
            @NotBlank @Email String college_email,
            @NotBlank @Size(min = 6, max = 6) String otp,
            @NotBlank @Size(min = 8) String new_password
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String current_password,
            @NotBlank @Size(min = 8) String new_password
    ) {}

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of(
                "status", "UP",
                "service", "skillbarter-server",
                "database", "mysql",
                "smtp_configured", deliveryService.isSmtpConfigured()
        );
    }

    @PostMapping("/auth/register")
    @Transactional
    public ResponseEntity<Map<String, Object>> register(@Valid @RequestBody RegisterRequest req) {
        String email = req.college_email().trim().toLowerCase();
        if (!email.endsWith(".ac.in") && !email.endsWith(".edu") && !email.endsWith(".edu.in")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Use an official .ac.in or .edu college email.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this college email already exists.");
        }

        User user = new User();
        user.setAccountCode("STU-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        user.setFullName(req.full_name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(User.Role.STUDENT);
        user.setAccountStatus(User.Status.ACTIVE);
        user.setCollegeName(req.college_name().trim());
        user.setBranchYear(req.branch_year().trim());
        user.setVerified(false); // Never auto-verify
        user.setSkillCredits(2); // Granted on successful OTP verification
        user = userRepository.save(user);

        // Issue unique single-use 6-digit OTP & send to the student's actual email (never logged or returned!)
        String otp = otpService.issueOtp(user, OtpToken.Purpose.REGISTRATION, false);
        deliveryService.queueAndSend(
                user.getEmail(),
                user.getId(),
                EmailTemplateService.TemplateType.REGISTRATION_OTP,
                user.getAccountCode(),
                "REG_OTP:" + user.getId() + ":" + System.currentTimeMillis(),
                templateService.registrationOtp(user.getFullName(), otp, otpService.getExpiryMinutes()),
                false,
                "SECURITY"
        );

        auditLogRepository.save(new AuditLog(user.getAccountCode(), "Student registered (OTP issued)", "Auth"));
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "message", deliveryService.isSmtpConfigured()
                        ? "Registration successful. A 6-digit verification code has been sent to your college email."
                        : "Registration saved. SMTP is not configured on this server so no live OTP email was dispatched.",
                "account_code", user.getAccountCode(),
                "user", toSafeUser(user)
        ));
    }

    @PostMapping("/auth/verify-otp")
    @Transactional
    public Map<String, Object> verifyOtp(@Valid @RequestBody VerifyOtpRequest req) {
        String email = req.college_email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid email or verification code."));

        otpService.validateAndConsume(user, OtpToken.Purpose.REGISTRATION, req.otp());

        if (!user.isVerified()) {
            user.setVerified(true);
            user.setSkillCredits(Math.max(2, user.getSkillCredits()));
            userRepository.save(user);

            CreditTransaction tx = new CreditTransaction();
            tx.setUserId(user.getId());
            tx.setTxType(CreditTransaction.TxType.STARTING);
            tx.setTitle("Welcome Bonus · Verified Student Credits");
            tx.setSubtitle("College email OTP verified");
            tx.setAmount(2);
            tx.setBalanceAfter(user.getSkillCredits());
            creditTxRepository.save(tx);

            // Welcome Email sent strictly ONCE via unique dedupe key WELCOME:{userId}
            deliveryService.queueAndSend(
                    user.getEmail(),
                    user.getId(),
                    EmailTemplateService.TemplateType.WELCOME,
                    user.getAccountCode(),
                    "WELCOME:" + user.getId(),
                    templateService.welcome(user.getFullName()),
                    false,
                    "SECURITY"
            );
            auditLogRepository.save(new AuditLog(user.getAccountCode(), "Email OTP verified", "Auth"));
        }

        return issueResponse(user);
    }

    @PostMapping("/auth/resend-otp")
    public Map<String, Object> resendOtp(@Valid @RequestBody EmailRequest req) {
        String email = req.college_email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No account found for this email."));
        if (user.isVerified()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This email address is already verified.");
        }

        String otp = otpService.issueOtp(user, OtpToken.Purpose.REGISTRATION, true);
        deliveryService.queueAndSend(
                user.getEmail(),
                user.getId(),
                EmailTemplateService.TemplateType.RESEND_OTP,
                user.getAccountCode(),
                "RESEND_OTP:" + user.getId() + ":" + System.currentTimeMillis(),
                templateService.resendOtp(user.getFullName(), otp, otpService.getExpiryMinutes()),
                false,
                "SECURITY"
        );
        return Map.of("message", "A new verification code has been queued for your college email.");
    }

    @PostMapping("/auth/forgot-password")
    public Map<String, Object> forgotPassword(@Valid @RequestBody EmailRequest req) {
        String email = req.college_email().trim().toLowerCase();
        // Generic response prevents email enumeration
        userRepository.findByEmailIgnoreCase(email).ifPresent(user -> {
            String otp = otpService.issueOtp(user, OtpToken.Purpose.FORGOT_PASSWORD, true);
            deliveryService.queueAndSend(
                    user.getEmail(),
                    user.getId(),
                    EmailTemplateService.TemplateType.FORGOT_PASSWORD_OTP,
                    user.getAccountCode(),
                    "FP_OTP:" + user.getId() + ":" + System.currentTimeMillis(),
                    templateService.forgotPasswordOtp(user.getFullName(), otp, otpService.getExpiryMinutes()),
                    false,
                    "SECURITY"
            );
        });
        return Map.of("message", "If an account exists for this email, a password reset code has been queued.");
    }

    @PostMapping("/auth/reset-password")
    @Transactional
    public Map<String, Object> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        String email = req.college_email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid email or reset code."));
        otpService.validateAndConsume(user, OtpToken.Purpose.FORGOT_PASSWORD, req.otp());

        user.setPasswordHash(passwordEncoder.encode(req.new_password()));
        userRepository.save(user);
        sendPasswordChangedAlert(user);
        auditLogRepository.save(new AuditLog(user.getAccountCode(), "Password reset via OTP", "Security"));
        return Map.of("message", "Password updated successfully. You may now sign in.");
    }

    @PatchMapping("/auth/password")
    @Transactional
    public Map<String, Object> changePassword(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ChangePasswordRequest req
    ) {
        if (!passwordEncoder.matches(req.current_password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.new_password()));
        userRepository.save(user);
        sendPasswordChangedAlert(user);
        auditLogRepository.save(new AuditLog(user.getAccountCode(), "Password changed", "Security"));
        return Map.of("message", "Password changed successfully.");
    }

    private void sendPasswordChangedAlert(User user) {
        String ts = ZonedDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a z"));
        deliveryService.queueAndSend(
                user.getEmail(),
                user.getId(),
                EmailTemplateService.TemplateType.PASSWORD_CHANGED_ALERT,
                user.getAccountCode(),
                "PWD_CHANGED:" + user.getId() + ":" + System.currentTimeMillis(),
                templateService.passwordChangedAlert(user.getFullName(), ts),
                false, // Critical security email — CANNOT be disabled
                "SECURITY"
        );
    }

    @PostMapping("/auth/login")
    public Map<String, Object> studentLogin(@Valid @RequestBody StudentLoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.college_email().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid college email or password."));
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid college email or password.");
        }
        if (user.getAccountStatus() != User.Status.ACTIVE) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Account is " + user.getAccountStatus() + ".");
        }
        return issueResponse(user);
    }

    @PostMapping("/auth/admin/login")
    public Map<String, Object> adminLogin(@Valid @RequestBody StaffLoginRequest req) {
        return staffLogin(req, User.Role.SUPER_ADMIN);
    }

    @PostMapping("/auth/worker/login")
    public Map<String, Object> workerLogin(@Valid @RequestBody StaffLoginRequest req) {
        return staffLogin(req, User.Role.WORKER);
    }

    private Map<String, Object> staffLogin(StaffLoginRequest req, User.Role expectedRole) {
        User user = userRepository.findByAccountCodeIgnoreCase(req.account_id().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid ID or password."));
        if (user.getRole() != expectedRole || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid ID or password.");
        }
        if (user.getAccountStatus() != User.Status.ACTIVE) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Account is deactivated.");
        }
        auditLogRepository.save(new AuditLog(user.getAccountCode(), expectedRole + " signed in", "Auth"));
        return issueResponse(user);
    }

    private Map<String, Object> issueResponse(User user) {
        String token = jwtService.generateToken(
                String.valueOf(user.getId()),
                Map.of("role", user.getRole().name(), "account_code", user.getAccountCode())
        );
        return Map.of("token", token, "user", toSafeUser(user));
    }

    public static Map<String, Object> toSafeUser(User u) {
        Map<String, Object> map = new HashMap<>();
        map.put("user_id", u.getId());
        map.put("account_code", u.getAccountCode());
        map.put("full_name", u.getFullName());
        map.put("college_email", u.getEmail());
        map.put("role", u.getRole().name());
        map.put("status", u.getAccountStatus().name());
        map.put("college_name", u.getCollegeName());
        map.put("branch_year", u.getBranchYear());
        map.put("department", u.getDepartment());
        map.put("bio", u.getBio());
        map.put("avatar_url", u.getAvatarPath() != null ? "/api/users/photos/" + u.getAvatarPath() : null);
        map.put("is_verified", u.isVerified());
        map.put("skill_credits", u.getSkillCredits());
        map.put("trust_score", u.getTrustScore());
        return map;
    }
}
