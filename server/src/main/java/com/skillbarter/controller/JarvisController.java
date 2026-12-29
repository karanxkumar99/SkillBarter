package com.skillbarter.controller;

import com.skillbarter.entity.User;
import com.skillbarter.service.JarvisService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class JarvisController {

    private final JarvisService jarvisService;

    public JarvisController(JarvisService jarvisService) {
        this.jarvisService = jarvisService;
    }

    @GetMapping("/ai/status")
    public Map<String, Object> status(@AuthenticationPrincipal User user) {
        return jarvisService.getStudentStatus(user);
    }

    @GetMapping("/ai/threads")
    public List<Map<String, Object>> listThreads(@AuthenticationPrincipal User user) {
        return jarvisService.listThreads(user);
    }

    @PostMapping("/ai/threads")
    public Map<String, Object> createThread(
            @AuthenticationPrincipal User user,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        String title = body == null ? null : asString(body.get("title"));
        String featureType = body == null ? "CHAT" : asString(body.get("feature_type"));
        return jarvisService.createThread(user, title, featureType);
    }

    @GetMapping("/ai/threads/{threadId}/messages")
    public List<Map<String, Object>> getMessages(
            @AuthenticationPrincipal User user,
            @PathVariable Long threadId
    ) {
        return jarvisService.getThreadMessages(user, threadId);
    }

    @PatchMapping("/ai/threads/{threadId}")
    public Map<String, Object> renameThread(
            @AuthenticationPrincipal User user,
            @PathVariable Long threadId,
            @RequestBody Map<String, Object> body
    ) {
        return jarvisService.renameThread(user, threadId, asString(body.get("title")));
    }

    @DeleteMapping("/ai/threads/{threadId}")
    public Map<String, Object> deleteThread(
            @AuthenticationPrincipal User user,
            @PathVariable Long threadId
    ) {
        jarvisService.deleteThread(user, threadId);
        return Map.of("deleted", true, "thread_id", threadId);
    }

    @DeleteMapping("/ai/threads")
    public Map<String, Object> clearThreads(@AuthenticationPrincipal User user) {
        jarvisService.clearAllThreads(user);
        return Map.of("cleared", true);
    }

    @PostMapping("/ai/chat")
    public Map<String, Object> chat(
            @AuthenticationPrincipal User user,
            @RequestBody Map<String, Object> body
    ) {
        return handlePrompt(user, body, asString(body.get("feature_type")));
    }

    @PostMapping("/ai/roadmap")
    public Map<String, Object> roadmap(
            @AuthenticationPrincipal User user,
            @RequestBody Map<String, Object> body
    ) {
        return handlePrompt(user, body, "ROADMAP");
    }

    @PostMapping("/ai/assessment")
    public Map<String, Object> assessment(
            @AuthenticationPrincipal User user,
            @RequestBody Map<String, Object> body
    ) {
        return handlePrompt(user, body, "ASSESSMENT");
    }

    @PostMapping("/ai/career-guidance")
    public Map<String, Object> careerGuidance(
            @AuthenticationPrincipal User user,
            @RequestBody Map<String, Object> body
    ) {
        return handlePrompt(user, body, "CAREER_GUIDANCE");
    }

    // === Super Admin JARVIS Management ===

    @GetMapping("/admin/jarvis/status")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> adminStatus() {
        return jarvisService.getAdminStatus();
    }

    @PostMapping("/admin/jarvis/test")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> adminTestConnection(@AuthenticationPrincipal User admin) {
        return jarvisService.testConnection(admin);
    }

    // === Helpers ===

    private Map<String, Object> handlePrompt(User user, Map<String, Object> body, String featureType) {
        Long threadId = asLong(body.get("thread_id"));
        String message = asString(body.get("message"));
        if (message == null || message.isBlank()) {
            message = asString(body.get("prompt"));
        }
        boolean retry = Boolean.TRUE.equals(body.get("retry"));
        return jarvisService.generateReply(user, threadId, message, featureType, retry);
    }

    private String asString(Object val) {
        return val == null ? null : String.valueOf(val);
    }

    private Long asLong(Object val) {
        if (val == null) return null;
        if (val instanceof Number n) return n.longValue();
        try {
            String s = String.valueOf(val).trim();
            if (s.isEmpty()) return null;
            return Long.parseLong(s);
        } catch (NumberFormatException ignored) {
            return null;
        }
    }
}
