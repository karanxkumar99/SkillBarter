package com.skillbarter.config;

import com.skillbarter.entity.User;
import com.skillbarter.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Seeds development-only SUPER_ADMIN and WORKER accounts using BCrypt hashing
 * strictly when app.seed.dev-accounts=true.
 */
@Component
public class DevDataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean enabled;
    private final String adminId;
    private final String adminPassword;
    private final String workerId;
    private final String workerPassword;

    public DevDataSeeder(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.dev-accounts:false}") boolean enabled,
            @Value("${app.seed.admin-id:ADM-001}") String adminId,
            @Value("${app.seed.admin-password:}") String adminPassword,
            @Value("${app.seed.worker-id:WRK-101}") String workerId,
            @Value("${app.seed.worker-password:}") String workerPassword
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.enabled = enabled;
        this.adminId = adminId;
        this.adminPassword = adminPassword;
        this.workerId = workerId;
        this.workerPassword = workerPassword;
    }

    @Override
    public void run(String... args) {
        if (!enabled) return;

        if (!adminPassword.isBlank() && userRepository.findByAccountCodeIgnoreCase(adminId).isEmpty()) {
            User admin = new User();
            admin.setAccountCode(adminId);
            admin.setFullName("Super Admin (Dev)");
            admin.setEmail("admin@skillbarter.dev");
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole(User.Role.SUPER_ADMIN);
            admin.setAccountStatus(User.Status.ACTIVE);
            admin.setVerified(true);
            admin.setSkillCredits(0);
            userRepository.save(admin);
        }

        if (!workerPassword.isBlank() && userRepository.findByAccountCodeIgnoreCase(workerId).isEmpty()) {
            User worker = new User();
            worker.setAccountCode(workerId);
            worker.setFullName("Operations Worker (Dev)");
            worker.setEmail("worker@skillbarter.dev");
            worker.setPasswordHash(passwordEncoder.encode(workerPassword));
            worker.setRole(User.Role.WORKER);
            worker.setDepartment("Session Operations");
            worker.setAccountStatus(User.Status.ACTIVE);
            worker.setVerified(true);
            worker.setSkillCredits(0);
            worker.setPermissionsCsv(
                "VIEW_STUDENTS,MANAGE_BARTERS,VIEW_AVAILABILITY,MANAGE_SESSIONS,PUBLISH_MEETING_LINKS,HANDLE_COMPLAINTS,SEND_NOTIFICATIONS"
            );
            userRepository.save(worker);
        }
    }
}
