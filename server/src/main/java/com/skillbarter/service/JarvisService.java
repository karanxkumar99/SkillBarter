package com.skillbarter.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.skillbarter.entity.*;
import com.skillbarter.exception.ApiException;
import com.skillbarter.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.*;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class JarvisService {

    public static final String DEFAULT_THREAD_TITLE = "New conversation";
    private static final int MAX_HISTORY_MESSAGES = 12;
    private static final int MAX_PROMPT_LENGTH = 4000;
    private static final Set<String> VALID_FEATURES = Set.of(
        "CHAT",
        "PARTNER_MATCH",
        "ROADMAP",
        "PROGRESS_ANALYSIS",
        "SKILL_RECOMMENDATION",
        "ASSESSMENT",
        "CAREER_GUIDANCE"
    );

    private final JarvisThreadRepository threadRepository;
    private final JarvisMessageRepository messageRepository;
    private final UserRepository userRepository;
    private final SkillRepository skillRepository;
    private final BarterRequestRepository barterRepository;
    private final LearningSessionRepository sessionRepository;
    private final CertificateRecordRepository certificateRepository;
    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    private final String apiKey;
    private final String model;
    private final String baseUrl;
    private final int timeoutSeconds;
    private final int maxOutputTokens;
    private final int rateLimitPerMinute;
    private final int rateLimitPerDay;
    private final HttpClient httpClient;

    // Sliding window rate limiter per user (in-memory for per-minute bursts; MySQL backs daily cap)
    private final ConcurrentHashMap<Long, Deque<Instant>> minuteBuckets = new ConcurrentHashMap<>();

    public JarvisService(
            JarvisThreadRepository threadRepository,
            JarvisMessageRepository messageRepository,
            UserRepository userRepository,
            SkillRepository skillRepository,
            BarterRequestRepository barterRepository,
            LearningSessionRepository sessionRepository,
            CertificateRecordRepository certificateRepository,
            AuditLogRepository auditLogRepository,
            ObjectMapper objectMapper,
            @Value("${app.jarvis.api-key:}") String apiKey,
            @Value("${app.jarvis.model:gemini-flash-lite-latest}") String model,
            @Value("${app.jarvis.base-url:https://generativelanguage.googleapis.com/v1beta}") String baseUrl,
            @Value("${app.jarvis.timeout-seconds:25}") int timeoutSeconds,
            @Value("${app.jarvis.max-output-tokens:1200}") int maxOutputTokens,
            @Value("${app.jarvis.rate-limit-per-minute:12}") int rateLimitPerMinute,
            @Value("${app.jarvis.rate-limit-per-day:100}") int rateLimitPerDay
    ) {
        this.threadRepository = threadRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.skillRepository = skillRepository;
        this.barterRepository = barterRepository;
        this.sessionRepository = sessionRepository;
        this.certificateRepository = certificateRepository;
        this.auditLogRepository = auditLogRepository;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        String cleanModel = (model == null || model.isBlank()) ? "gemini-flash-lite-latest" : model.trim();
        this.model = cleanModel.startsWith("models/") ? cleanModel.substring("models/".length()) : cleanModel;
        String trimmedBase = (baseUrl == null || baseUrl.isBlank())
                ? "https://generativelanguage.googleapis.com/v1beta"
                : baseUrl.trim().replaceAll("/+$", "");
        this.baseUrl = trimmedBase;
        this.timeoutSeconds = Math.max(5, Math.min(timeoutSeconds, 90));
        this.maxOutputTokens = Math.max(128, Math.min(maxOutputTokens, 4096));
        this.rateLimitPerMinute = Math.max(1, rateLimitPerMinute);
        this.rateLimitPerDay = Math.max(1, rateLimitPerDay);
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(Math.min(10, this.timeoutSeconds)))
                .build();
    }

    public boolean isConfigured() {
        return !apiKey.isBlank();
    }

    public String normalizeFeature(String raw) {
        if (raw == null || raw.isBlank()) return "CHAT";
        String upper = raw.trim().toUpperCase(Locale.ROOT).replace('-', '_').replace(' ', '_');
        return VALID_FEATURES.contains(upper) ? upper : "CHAT";
    }

    public Map<String, Object> getStudentStatus(User user) {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("provider", "Google Gemini");
        status.put("configured", isConfigured());
        status.put("model", model);
        status.put("rate_limit", buildRateLimitSnapshot(user.getId()));
        status.put("message", isConfigured()
                ? "JARVIS is connected to Google Gemini."
                : "JARVIS AI provider key (JARVIS_AI_API_KEY) is not configured on the backend.");
        return status;
    }

    public List<Map<String, Object>> listThreads(User user) {
        List<JarvisThread> threads = threadRepository.findByUserIdOrderByUpdatedAtDescIdDesc(user.getId());
        List<Map<String, Object>> result = new ArrayList<>(threads.size());
        for (JarvisThread t : threads) {
            result.add(toThreadDto(t));
        }
        return result;
    }

    public Map<String, Object> createThread(User user, String title, String featureType) {
        JarvisThread thread = new JarvisThread();
        thread.setUserId(user.getId());
        thread.setTitle(sanitizeTitle(title, DEFAULT_THREAD_TITLE));
        thread.setFeatureType(normalizeFeature(featureType));
        thread.setUpdatedAt(Instant.now());
        return toThreadDto(threadRepository.save(thread));
    }

    public Map<String, Object> renameThread(User user, Long threadId, String newTitle) {
        String clean = sanitizeTitle(newTitle, "");
        if (clean.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Conversation title cannot be empty.");
        }
        JarvisThread thread = requireOwnedThread(user, threadId);
        thread.setTitle(clean);
        thread.setUpdatedAt(Instant.now());
        return toThreadDto(threadRepository.save(thread));
    }

    public List<Map<String, Object>> getThreadMessages(User user, Long threadId) {
        requireOwnedThread(user, threadId);
        return messageRepository.findByThreadIdOrderByCreatedAtAscIdAsc(threadId).stream()
                .map(this::toMessageDto)
                .toList();
    }

    @Transactional
    public void deleteThread(User user, Long threadId) {
        JarvisThread thread = requireOwnedThread(user, threadId);
        messageRepository.deleteByThreadId(thread.getId());
        threadRepository.delete(thread);
    }

    @Transactional
    public void clearAllThreads(User user) {
        messageRepository.deleteByUserId(user.getId());
        threadRepository.deleteByUserId(user.getId());
    }

    public Map<String, Object> generateReply(
            User user,
            Long threadId,
            String rawMessage,
            String rawFeatureType,
            boolean retry
    ) {
        String featureType = normalizeFeature(rawFeatureType);
        String prompt = rawMessage == null ? "" : rawMessage.trim();
        if (prompt.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Message cannot be empty.");
        }
        if (prompt.length() > MAX_PROMPT_LENGTH) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Message is too long. Please keep prompts under " + MAX_PROMPT_LENGTH + " characters."
            );
        }

        // Fail honestly BEFORE persisting anything when API key is missing
        if (!isConfigured()) {
            throw new ApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "JARVIS AI provider key (JARVIS_AI_API_KEY) is not configured on the backend."
            );
        }

        enforceRateLimit(user.getId());

        JarvisThread thread;
        if (threadId != null) {
            thread = requireOwnedThread(user, threadId);
        } else {
            thread = new JarvisThread();
            thread.setUserId(user.getId());
            thread.setTitle(deriveTitle(prompt, featureType));
            thread.setFeatureType(featureType);
            thread.setUpdatedAt(Instant.now());
            thread = threadRepository.save(thread);
        }

        List<JarvisMessage> existing = messageRepository.findByThreadIdOrderByCreatedAtAscIdAsc(thread.getId());
        JarvisMessage userMsg = null;

        if (retry && !existing.isEmpty()) {
            JarvisMessage tail = existing.get(existing.size() - 1);
            if ("assistant".equals(tail.getRole()) && "FAILED".equals(tail.getStatus())) {
                messageRepository.delete(tail);
                existing = new ArrayList<>(existing.subList(0, existing.size() - 1));
            }
            if (!existing.isEmpty()) {
                JarvisMessage maybeUser = existing.get(existing.size() - 1);
                if ("user".equals(maybeUser.getRole()) && prompt.equals(maybeUser.getContent())) {
                    userMsg = maybeUser;
                }
            }
        }

        if (userMsg == null) {
            userMsg = new JarvisMessage();
            userMsg.setThreadId(thread.getId());
            userMsg.setUserId(user.getId());
            userMsg.setRole("user");
            userMsg.setContent(prompt);
            userMsg.setFeatureType(featureType);
            userMsg.setStatus("COMPLETED");
            userMsg = messageRepository.save(userMsg);
        }

        // Gather prior completed messages excluding the active prompt
        Long activeUserMsgId = userMsg.getId();
        List<JarvisMessage> history = existing.stream()
                .filter(m -> !Objects.equals(m.getId(), activeUserMsgId) && "COMPLETED".equals(m.getStatus()))
                .toList();
        if (history.size() > MAX_HISTORY_MESSAGES) {
            history = history.subList(history.size() - MAX_HISTORY_MESSAGES, history.size());
        }

        String studentContext = buildStudentContext(user);
        String systemInstruction = buildSystemInstruction(featureType, studentContext);

        GeminiResponse gemini;
        try {
            gemini = callGemini(systemInstruction, history, prompt);
        } catch (ApiException ex) {
            JarvisMessage failed = new JarvisMessage();
            failed.setThreadId(thread.getId());
            failed.setUserId(user.getId());
            failed.setRole("assistant");
            failed.setContent(ex.getMessage());
            failed.setFeatureType(featureType);
            failed.setModelUsed(model);
            failed.setStatus("FAILED");
            failed.setErrorMessage(truncate(ex.getMessage(), 480));
            messageRepository.save(failed);

            thread.setUpdatedAt(Instant.now());
            threadRepository.save(thread);
            throw ex;
        }

        JarvisMessage assistantMsg = new JarvisMessage();
        assistantMsg.setThreadId(thread.getId());
        assistantMsg.setUserId(user.getId());
        assistantMsg.setRole("assistant");
        assistantMsg.setContent(gemini.text());
        assistantMsg.setFeatureType(featureType);
        assistantMsg.setModelUsed(model);
        assistantMsg.setPromptTokens(gemini.promptTokens());
        assistantMsg.setCompletionTokens(gemini.completionTokens());
        assistantMsg.setStatus("COMPLETED");
        assistantMsg = messageRepository.save(assistantMsg);

        if (DEFAULT_THREAD_TITLE.equals(thread.getTitle()) || "Skill planning".equals(thread.getTitle())) {
            thread.setTitle(deriveTitle(prompt, featureType));
        }
        thread.setFeatureType(featureType);
        thread.setUpdatedAt(Instant.now());
        thread = threadRepository.save(thread);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("thread_id", thread.getId());
        response.put("thread_title", thread.getTitle());
        response.put("thread", toThreadDto(thread));
        response.put("user_message", toMessageDto(userMsg));
        response.put("message", toMessageDto(assistantMsg));
        response.put("reply", gemini.text());
        response.put("model", model);
        response.put("provider", "Google Gemini");
        response.put("feature_type", featureType);
        response.put("source", "gemini");
        response.put("prompt_tokens", gemini.promptTokens());
        response.put("completion_tokens", gemini.completionTokens());
        response.put("rate_limit", buildRateLimitSnapshot(user.getId()));
        return response;
    }

    public Map<String, Object> getAdminStatus() {
        Instant startOfToday = LocalDate.now(ZoneOffset.UTC).atStartOfDay().toInstant(ZoneOffset.UTC);

        Map<String, Long> featureBreakdown = new LinkedHashMap<>();
        for (Object[] row : messageRepository.countByFeatureType()) {
            featureBreakdown.put(String.valueOf(row[0]), ((Number) row[1]).longValue());
        }

        List<JarvisMessage> recentRows = messageRepository.findTop20ByRoleOrderByCreatedAtDesc("user");
        Set<Long> userIds = recentRows.stream().map(JarvisMessage::getUserId).collect(Collectors.toSet());
        Map<Long, User> usersById = userIds.isEmpty()
                ? Map.of()
                : userRepository.findAllById(userIds).stream()
                        .collect(Collectors.toMap(User::getId, u -> u));

        List<Map<String, Object>> recentActivity = new ArrayList<>();
        for (JarvisMessage m : recentRows) {
            User u = usersById.get(m.getUserId());
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", m.getId());
            item.put("thread_id", m.getThreadId());
            item.put("account_code", u != null ? u.getAccountCode() : "USER-" + m.getUserId());
            item.put("user_name", u != null ? u.getFullName() : "Unknown");
            item.put("feature_type", m.getFeatureType());
            item.put("prompt_preview", truncate(m.getContent(), 90));
            item.put("status", m.getStatus());
            item.put("created_at", m.getCreatedAt().toString());
            recentActivity.add(item);
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("provider", "Google Gemini");
        out.put("configured", isConfigured());
        out.put("model", model);
        out.put("base_url", baseUrl);
        out.put("timeout_seconds", timeoutSeconds);
        out.put("max_output_tokens", maxOutputTokens);
        out.put("rate_limit_per_minute", rateLimitPerMinute);
        out.put("rate_limit_per_day", rateLimitPerDay);
        out.put("total_threads", threadRepository.count());
        out.put("total_messages", messageRepository.count());
        out.put("total_user_prompts", messageRepository.countByRole("user"));
        out.put("total_ai_replies", messageRepository.countByRole("assistant"));
        out.put("failed_requests", messageRepository.countByStatus("FAILED"));
        out.put("prompts_today", messageRepository.countByRoleAndCreatedAtAfter("user", startOfToday));
        out.put("unique_users", messageRepository.countDistinctUsers());
        out.put("total_prompt_tokens", messageRepository.sumPromptTokens());
        out.put("total_completion_tokens", messageRepository.sumCompletionTokens());
        out.put("feature_breakdown", featureBreakdown);
        out.put("recent_activity", recentActivity);
        return out;
    }

    public Map<String, Object> testConnection(User admin) {
        if (!isConfigured()) {
            throw new ApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "JARVIS_AI_API_KEY is not configured in the backend environment."
            );
        }
        long start = System.currentTimeMillis();
        GeminiResponse res = callGemini(
                "You are performing a connectivity check for the SkillBarter admin panel. Reply briefly.",
                List.of(),
                "Reply with exactly: JARVIS Gemini connection verified."
        );
        long latencyMs = System.currentTimeMillis() - start;

        auditLogRepository.save(new AuditLog(
                admin.getAccountCode(),
                "Tested Gemini JARVIS connection (" + model + ", " + latencyMs + " ms)",
                "JARVIS"
        ));

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        out.put("provider", "Google Gemini");
        out.put("model", model);
        out.put("latency_ms", latencyMs);
        out.put("reply", res.text());
        out.put("prompt_tokens", res.promptTokens());
        out.put("completion_tokens", res.completionTokens());
        return out;
    }

    // ------------------------------------------------------------------
    // Internal helpers
    // ------------------------------------------------------------------

    private JarvisThread requireOwnedThread(User user, Long threadId) {
        return threadRepository.findByIdAndUserId(threadId, user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Conversation not found."));
    }

    private void enforceRateLimit(Long userId) {
        Instant now = Instant.now();
        Instant oneMinuteAgo = now.minus(Duration.ofMinutes(1));
        Deque<Instant> bucket = minuteBuckets.computeIfAbsent(userId, k -> new ArrayDeque<>());
        synchronized (bucket) {
            while (!bucket.isEmpty() && bucket.peekFirst().isBefore(oneMinuteAgo)) {
                bucket.pollFirst();
            }
            if (bucket.size() >= rateLimitPerMinute) {
                throw new ApiException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Rate limit reached (" + rateLimitPerMinute + " requests/minute). Please wait a moment and retry."
                );
            }
            bucket.addLast(now);
        }

        Instant startOfToday = LocalDate.now(ZoneOffset.UTC).atStartOfDay().toInstant(ZoneOffset.UTC);
        long usedToday = messageRepository.countByUserIdAndRoleAndCreatedAtAfter(userId, "user", startOfToday);
        if (usedToday >= rateLimitPerDay) {
            throw new ApiException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Daily JARVIS limit reached (" + rateLimitPerDay + " prompts/day). Please try again tomorrow."
            );
        }
    }

    private Map<String, Object> buildRateLimitSnapshot(Long userId) {
        Instant startOfToday = LocalDate.now(ZoneOffset.UTC).atStartOfDay().toInstant(ZoneOffset.UTC);
        long usedToday = messageRepository.countByUserIdAndRoleAndCreatedAtAfter(userId, "user", startOfToday);
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("per_minute_limit", rateLimitPerMinute);
        map.put("daily_limit", rateLimitPerDay);
        map.put("used_today", usedToday);
        map.put("remaining_today", Math.max(0, rateLimitPerDay - usedToday));
        return map;
    }

    private GeminiResponse callGemini(String systemInstruction, List<JarvisMessage> history, String prompt) {
        try {
            ObjectNode root = objectMapper.createObjectNode();

            ObjectNode sys = root.putObject("system_instruction");
            sys.putArray("parts").addObject().put("text", systemInstruction);

            ArrayNode contents = root.putArray("contents");
            for (JarvisMessage m : history) {
                ObjectNode turn = contents.addObject();
                turn.put("role", "assistant".equals(m.getRole()) ? "model" : "user");
                turn.putArray("parts").addObject().put("text", m.getContent());
            }
            ObjectNode latest = contents.addObject();
            latest.put("role", "user");
            latest.putArray("parts").addObject().put("text", prompt);

            ObjectNode genCfg = root.putObject("generationConfig");
            genCfg.put("temperature", 0.6);
            genCfg.put("maxOutputTokens", maxOutputTokens);

            String endpoint = baseUrl + "/models/" + model + ":generateContent";
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Content-Type", "application/json")
                    .header("x-goog-api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(root)))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            int status = response.statusCode();

            if (status < 200 || status >= 300) {
                String providerMsg = extractProviderError(response.body());
                String detail = providerMsg.isBlank() ? "." : ": " + truncate(providerMsg, 260);
                if (status == 429) {
                    throw new ApiException(
                            HttpStatus.TOO_MANY_REQUESTS,
                            "Google Gemini rate limit/quota exceeded (HTTP 429)" + detail
                    );
                }
                if (status == 401 || status == 403) {
                    throw new ApiException(
                            HttpStatus.BAD_GATEWAY,
                            "Google Gemini authentication/access failed (HTTP " + status + ")" + detail
                    );
                }
                if (status == 404) {
                    throw new ApiException(
                            HttpStatus.BAD_GATEWAY,
                            "Google Gemini model lookup failed for '" + model + "' at " + baseUrl + " (HTTP 404)" + detail
                    );
                }
                throw new ApiException(
                        HttpStatus.BAD_GATEWAY,
                        "Google Gemini returned an error (HTTP " + status + ")" + detail
                );
            }

            JsonNode json = objectMapper.readTree(response.body());
            JsonNode candidates = json.path("candidates");
            if (!candidates.isArray() || candidates.isEmpty()) {
                String blockReason = json.path("promptFeedback").path("blockReason").asText("");
                String msg = blockReason.isBlank()
                        ? "Google Gemini returned no response candidates. Please rephrase your question."
                        : "Request was declined by Gemini safety filter (" + blockReason + "). Please rephrase.";
                throw new ApiException(HttpStatus.BAD_GATEWAY, msg);
            }

            StringBuilder sb = new StringBuilder();
            JsonNode parts = candidates.get(0).path("content").path("parts");
            if (parts.isArray()) {
                for (JsonNode p : parts) {
                    if (p.has("text")) {
                        if (sb.length() > 0) sb.append("\n");
                        sb.append(p.get("text").asText());
                    }
                }
            }

            String text = sb.toString().trim();
            if (text.isEmpty()) {
                throw new ApiException(
                        HttpStatus.BAD_GATEWAY,
                        "Google Gemini returned an empty reply. Please try again."
                );
            }

            JsonNode usage = json.path("usageMetadata");
            Integer promptTokens = usage.has("promptTokenCount") ? usage.get("promptTokenCount").asInt() : null;
            Integer completionTokens = usage.has("candidatesTokenCount")
                    ? usage.get("candidatesTokenCount").asInt()
                    : null;

            return new GeminiResponse(text, promptTokens, completionTokens);
        } catch (ApiException ex) {
            throw ex;
        } catch (HttpTimeoutException ex) {
            throw new ApiException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Google Gemini request timed out after " + timeoutSeconds + " seconds. Please retry."
            );
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ApiException(HttpStatus.BAD_GATEWAY, "AI request was interrupted. Please retry.");
        } catch (Exception ex) {
            throw new ApiException(
                    HttpStatus.BAD_GATEWAY,
                    "Failed to communicate with Google Gemini API. Please retry shortly."
            );
        }
    }

    private String extractProviderError(String body) {
        if (body == null || body.isBlank()) return "";
        try {
            JsonNode node = objectMapper.readTree(body);
            String msg = node.path("error").path("message").asText("");
            // Never echo anything that might resemble an API key
            if (!apiKey.isBlank()) {
                msg = msg.replace(apiKey, "[REDACTED]");
            }
            return msg;
        } catch (Exception ignored) {
            return "";
        }
    }

    private String buildSystemInstruction(String featureType, String studentContext) {
        String base = """
            You are JARVIS — Your Personal AI Skill Assistant inside SkillBarter, a college student skill-exchange platform.
            Platform rules to respect:
            - Students exchange skills via Direct Swaps (0 credits) or Skill Credits (verified students start with 2 credits).
            - Maximum learning session participation is 60 minutes per student per day.
            - Official meeting links (Google Meet / Jitsi) are managed by the admin/worker team and unlock 15 minutes before the session.
            - Be concise, warm, structured, practical, and honest.
            - Never invent fake students, fake matches, fake completed barters, or fake certificates. Rely strictly on the authenticated MySQL data below.
            - Format answers cleanly with short headings, bullet points, or numbered steps when helpful. Avoid fluff.

            Authenticated Student & Platform Data (from MySQL):
            """ + studentContext;

        String directive = switch (featureType) {
            case "PARTNER_MATCH" -> """
                Focus: Best Skill Partner Recommendations.
                Recommend the strongest partners strictly from the Peer Candidates list above.
                Highlight Direct Swaps first (zero Skill Credits), explain exactly which skills align, mention their college/branch and trust score, and guide the student to send a request from Explore Matches.
                If no strong matches exist yet in the database, state that honestly and suggest skills to add to unlock matches.
                """;
            case "ROADMAP" -> """
                Focus: Personalized Learning Roadmap.
                Create a practical, week-by-week learning roadmap tailored to the student's NEED skills (or the skill requested in the prompt).
                Keep daily practice blocks within SkillBarter's 60-minute daily session limit.
                Include: objectives, weekly milestones, 1 practical mini-project, and how to use peer teaching sessions + review checkpoints.
                """;
            case "PROGRESS_ANALYSIS" -> """
                Focus: Learning Progress Analysis.
                Analyze the student's actual OFFER/NEED skill counts, barter request statuses, scheduled/completed sessions, certificates, skill credits, and trust score.
                Identify concrete strengths, bottlenecks, and 3 prioritized next actions they can take this week on SkillBarter.
                """;
            case "SKILL_RECOMMENDATION" -> """
                Focus: New Skill Recommendations.
                Suggest 4-5 high-leverage skills that complement the student's current OFFER and NEED skills and improve Direct Swap opportunities with existing peers on the platform.
                For each skill, explain why it fits their profile and which category/proficiency to list.
                """;
            case "ASSESSMENT" -> """
                Focus: Assessment Preparation.
                Help the student prepare for a practical skill assessment on their target skill.
                Include key concepts to master, common pitfalls/edge cases, 3 short self-check practice questions (without giving away the answers immediately — put a brief answer key at the bottom), and a 30-minute peer mock-session checklist.
                """;
            case "CAREER_GUIDANCE" -> """
                Focus: Career Guidance.
                Connect the student's existing OFFER and NEED skills to realistic entry-level/internship roles.
                Provide: 2-3 aligned career paths, priority skills to build next, concrete portfolio project ideas, and how to pair SkillBarter exchanges with certificates to strengthen their resume.
                """;
            default -> "Focus: General SkillBarter learning, mentorship, and skill-exchange guidance tailored to this student.";
        };

        return base + "\n\nTask Directive:\n" + directive;
    }

    private String buildStudentContext(User me) {
        List<Skill> mySkills = skillRepository.findByUserId(me.getId());
        List<Skill> myOffers = mySkills.stream().filter(s -> s.getSkillType() == Skill.SkillType.OFFER).toList();
        List<Skill> myNeeds = mySkills.stream().filter(s -> s.getSkillType() == Skill.SkillType.NEED).toList();

        Set<String> myOfferNames = myOffers.stream()
                .map(s -> s.getSkillName().toLowerCase(Locale.ROOT)).collect(Collectors.toSet());
        Set<String> myNeedNames = myNeeds.stream()
                .map(s -> s.getSkillName().toLowerCase(Locale.ROOT)).collect(Collectors.toSet());

        List<BarterRequest> myBarters = barterRepository
                .findBySenderIdOrReceiverIdOrderByCreatedAtDesc(me.getId(), me.getId());
        Map<BarterRequest.Status, Long> barterCounts = myBarters.stream()
                .collect(Collectors.groupingBy(BarterRequest::getStatus, Collectors.counting()));

        List<LearningSession> mySessions = sessionRepository.findAll().stream()
                .filter(s -> Objects.equals(me.getId(), s.getStudentAId()) || Objects.equals(me.getId(), s.getStudentBId()))
                .toList();
        long completedSessions = mySessions.stream().filter(s -> "Completed".equalsIgnoreCase(s.getStatus())).count();
        long upcomingSessions = mySessions.stream()
                .filter(s -> !"Completed".equalsIgnoreCase(s.getStatus()) && !"Cancelled".equalsIgnoreCase(s.getStatus()))
                .count();
        int totalSessionMinutes = mySessions.stream()
                .filter(s -> !"Cancelled".equalsIgnoreCase(s.getStatus()))
                .mapToInt(LearningSession::getDurationMinutes)
                .sum();

        List<CertificateRecord> myCerts = certificateRepository.findByStudentIdOrderByCreatedAtDesc(me.getId());

        // Real peer candidates (NO emails, passwords, or private fields!)
        List<User> peers = userRepository.findByRole(User.Role.STUDENT).stream()
                .filter(u -> !u.getId().equals(me.getId()) && u.getAccountStatus() == User.Status.ACTIVE)
                .toList();

        List<String> peerLines = new ArrayList<>();
        peers.stream()
                .map(peer -> {
                    List<Skill> peerSkills = skillRepository.findByUserId(peer.getId());
                    List<String> peerOffers = peerSkills.stream()
                            .filter(s -> s.getSkillType() == Skill.SkillType.OFFER)
                            .map(Skill::getSkillName).toList();
                    List<String> peerNeeds = peerSkills.stream()
                            .filter(s -> s.getSkillType() == Skill.SkillType.NEED)
                            .map(Skill::getSkillName).toList();
                    List<String> theyTeachMe = peerOffers.stream()
                            .filter(name -> myNeedNames.contains(name.toLowerCase(Locale.ROOT))).toList();
                    List<String> iTeachThem = peerNeeds.stream()
                            .filter(name -> myOfferNames.contains(name.toLowerCase(Locale.ROOT))).toList();
                    boolean direct = !theyTeachMe.isEmpty() && !iTeachThem.isEmpty();
                    int rank = direct ? 3 : (!theyTeachMe.isEmpty() ? 2 : (!iTeachThem.isEmpty() ? 1 : 0));
                    return new Object[]{peer, peerOffers, peerNeeds, theyTeachMe, iTeachThem, direct, rank};
                })
                .sorted((a, b) -> {
                    int rc = Integer.compare((int) b[6], (int) a[6]);
                    if (rc != 0) return rc;
                    return ((User) b[0]).getTrustScore().compareTo(((User) a[0]).getTrustScore());
                })
                .limit(8)
                .forEach(arr -> {
                    User p = (User) arr[0];
                    @SuppressWarnings("unchecked") List<String> pOff = (List<String>) arr[1];
                    @SuppressWarnings("unchecked") List<String> pNeed = (List<String>) arr[2];
                    @SuppressWarnings("unchecked") List<String> they = (List<String>) arr[3];
                    @SuppressWarnings("unchecked") List<String> iTeach = (List<String>) arr[4];
                    boolean direct = (boolean) arr[5];
                    peerLines.add(String.format(
                            "- %s (%s, %s | Trust: %s | Type: %s | Offers: %s | Needs: %s | Matches: theyTeach=%s, youTeach=%s)",
                            p.getFullName(),
                            nullSafe(p.getCollegeName()),
                            nullSafe(p.getBranchYear()),
                            p.getTrustScore(),
                            direct ? "DIRECT_SWAP" : "CREDIT_BASED",
                            pOff.isEmpty() ? "none" : String.join(", ", pOff),
                            pNeed.isEmpty() ? "none" : String.join(", ", pNeed),
                            they.isEmpty() ? "none" : String.join(", ", they),
                            iTeach.isEmpty() ? "none" : String.join(", ", iTeach)
                    ));
                });

        StringBuilder ctx = new StringBuilder();
        ctx.append("- Student: ").append(me.getFullName())
           .append(" | College: ").append(nullSafe(me.getCollegeName()))
           .append(" | Branch/Year: ").append(nullSafe(me.getBranchYear()))
           .append(" | Verified: ").append(me.isVerified())
           .append(" | Credits: ").append(me.getSkillCredits())
           .append(" | Trust Score: ").append(me.getTrustScore()).append("\n");
        if (me.getBio() != null && !me.getBio().isBlank()) {
            ctx.append("- Bio: ").append(truncate(me.getBio(), 240)).append("\n");
        }
        ctx.append("- Skills OFFER (can teach, ").append(myOffers.size()).append("): ")
           .append(formatSkills(myOffers)).append("\n");
        ctx.append("- Skills NEED (want to learn, ").append(myNeeds.size()).append("): ")
           .append(formatSkills(myNeeds)).append("\n");
        ctx.append("- Barter Requests (").append(myBarters.size()).append(" total): ")
           .append("PENDING=").append(barterCounts.getOrDefault(BarterRequest.Status.PENDING, 0L))
           .append(", ACCEPTED=").append(barterCounts.getOrDefault(BarterRequest.Status.ACCEPTED, 0L))
           .append(", COMPLETED=").append(barterCounts.getOrDefault(BarterRequest.Status.COMPLETED, 0L))
           .append(", REJECTED=").append(barterCounts.getOrDefault(BarterRequest.Status.REJECTED, 0L))
           .append(", CANCELLED=").append(barterCounts.getOrDefault(BarterRequest.Status.CANCELLED, 0L)).append("\n");
        ctx.append("- Learning Sessions: upcoming=").append(upcomingSessions)
           .append(", completed=").append(completedSessions)
           .append(", total_scheduled_minutes=").append(totalSessionMinutes).append("\n");
        ctx.append("- Certificates (").append(myCerts.size()).append("): ")
           .append(myCerts.isEmpty() ? "none"
                   : myCerts.stream().limit(6)
                           .map(c -> c.getSkillName() + " [" + c.getStatus() + "]")
                           .collect(Collectors.joining(", ")))
           .append("\n");
        ctx.append("- Active Peer Candidates in MySQL (").append(peerLines.size()).append("):\n");
        if (peerLines.isEmpty()) {
            ctx.append("  (No other active students currently registered in the database.)\n");
        } else {
            for (String line : peerLines) {
                ctx.append("  ").append(line).append("\n");
            }
        }
        return ctx.toString();
    }

    private String formatSkills(List<Skill> skills) {
        if (skills.isEmpty()) return "none";
        return skills.stream()
                .map(s -> s.getSkillName() + " (" + s.getCategory() + ", " + s.getProficiency() + ")")
                .collect(Collectors.joining(", "));
    }

    private Map<String, Object> toThreadDto(JarvisThread t) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", t.getId());
        map.put("title", t.getTitle());
        map.put("feature_type", t.getFeatureType());
        map.put("message_count", messageRepository.countByThreadId(t.getId()));
        map.put("created_at", t.getCreatedAt().toString());
        map.put("updated_at", t.getUpdatedAt().toString());
        return map;
    }

    private Map<String, Object> toMessageDto(JarvisMessage m) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", m.getId());
        map.put("thread_id", m.getThreadId());
        map.put("role", m.getRole());
        map.put("content", m.getContent());
        map.put("text", m.getContent());
        map.put("feature_type", m.getFeatureType());
        map.put("model_used", m.getModelUsed());
        map.put("prompt_tokens", m.getPromptTokens());
        map.put("completion_tokens", m.getCompletionTokens());
        map.put("status", m.getStatus());
        map.put("created_at", m.getCreatedAt().toString());
        return map;
    }

    private String deriveTitle(String prompt, String featureType) {
        String label = switch (featureType) {
            case "PARTNER_MATCH" -> "Skill partner match";
            case "ROADMAP" -> "Learning roadmap";
            case "PROGRESS_ANALYSIS" -> "Progress analysis";
            case "SKILL_RECOMMENDATION" -> "Skill recommendations";
            case "ASSESSMENT" -> "Assessment prep";
            case "CAREER_GUIDANCE" -> "Career guidance";
            default -> prompt.replaceAll("\\s+", " ").trim();
        };
        if ("CHAT".equals(featureType)) {
            return truncate(label, 42);
        }
        return label;
    }

    private String sanitizeTitle(String raw, String fallback) {
        if (raw == null) return fallback;
        String clean = raw.replaceAll("\\s+", " ").trim();
        if (clean.isEmpty()) return fallback;
        return clean.length() > 120 ? clean.substring(0, 120) : clean;
    }

    private String nullSafe(String s) {
        return (s == null || s.isBlank()) ? "Not specified" : s;
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max - 1) + "…";
    }

    private record GeminiResponse(String text, Integer promptTokens, Integer completionTokens) {}
}
