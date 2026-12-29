package com.skillbarter.controller;

import com.skillbarter.entity.AuditLog;
import com.skillbarter.entity.User;
import com.skillbarter.repository.AuditLogRepository;
import com.skillbarter.repository.UserRepository;
import com.skillbarter.service.PhotoStorageService;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final PhotoStorageService photoStorageService;
    private final AuditLogRepository auditLogRepository;

    public UserController(
            UserRepository userRepository,
            PhotoStorageService photoStorageService,
            AuditLogRepository auditLogRepository
    ) {
        this.userRepository = userRepository;
        this.photoStorageService = photoStorageService;
        this.auditLogRepository = auditLogRepository;
    }

    @GetMapping("/me")
    public Map<String, Object> me(@AuthenticationPrincipal User user) {
        return AuthController.toSafeUser(user);
    }

    @PostMapping("/me/photo")
    public Map<String, Object> uploadOwnPhoto(
            @AuthenticationPrincipal User user,
            @RequestParam("file") MultipartFile file
    ) {
        String old = user.getAvatarPath();
        String stored = photoStorageService.store(file, user.getId());
        user.setAvatarPath(stored);
        userRepository.save(user);
        photoStorageService.deleteQuietly(old);
        auditLogRepository.save(new AuditLog(user.getAccountCode(), "Updated profile photo", "Profile"));
        return Map.of("avatar_url", "/api/users/photos/" + stored);
    }

    @DeleteMapping("/me/photo")
    public Map<String, Object> removeOwnPhoto(@AuthenticationPrincipal User user) {
        photoStorageService.deleteQuietly(user.getAvatarPath());
        user.setAvatarPath(null);
        userRepository.save(user);
        auditLogRepository.save(new AuditLog(user.getAccountCode(), "Removed profile photo", "Profile"));
        return Map.of("removed", true);
    }

    @GetMapping("/photos/{filename}")
    public ResponseEntity<Resource> servePhoto(@PathVariable String filename) throws Exception {
        Path file = photoStorageService.resolve(filename);
        String mime = Files.probeContentType(file);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(mime != null ? mime : "image/jpeg"))
                .body(new UrlResource(file.toUri()));
    }
}
