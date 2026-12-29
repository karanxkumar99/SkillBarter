package com.skillbarter.controller;

import com.skillbarter.entity.Skill;
import com.skillbarter.entity.User;
import com.skillbarter.repository.SkillRepository;
import com.skillbarter.repository.UserRepository;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/matches")
public class MatchController {

    private final UserRepository userRepository;
    private final SkillRepository skillRepository;

    public MatchController(UserRepository userRepository, SkillRepository skillRepository) {
        this.userRepository = userRepository;
        this.skillRepository = skillRepository;
    }

    @GetMapping("/find")
    public List<Map<String, Object>> findMatches(
            @AuthenticationPrincipal User me,
            @RequestParam(required = false) String college,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String proficiency,
            @RequestParam(required = false) String matchType,
            @RequestParam(required = false, defaultValue = "0") double minTrust,
            @RequestParam(required = false) String q
    ) {
        List<Skill> mySkills = skillRepository.findByUserId(me.getId());
        Set<String> myOffers = mySkills.stream()
                .filter(s -> s.getSkillType() == Skill.SkillType.OFFER)
                .map(s -> s.getSkillName().toLowerCase())
                .collect(Collectors.toSet());
        Set<String> myNeeds = mySkills.stream()
                .filter(s -> s.getSkillType() == Skill.SkillType.NEED)
                .map(s -> s.getSkillName().toLowerCase())
                .collect(Collectors.toSet());

        List<User> candidates = userRepository.findByRole(User.Role.STUDENT).stream()
                .filter(u -> !u.getId().equals(me.getId()) && u.getAccountStatus() == User.Status.ACTIVE)
                .toList();

        List<Map<String, Object>> results = new ArrayList<>();
        String query = q == null ? "" : q.trim().toLowerCase();

        for (User student : candidates) {
            if (student.getTrustScore().doubleValue() < minTrust) continue;
            if (college != null && !college.isBlank() && !college.equalsIgnoreCase(student.getCollegeName())) {
                continue;
            }

            List<Skill> theirSkills = skillRepository.findByUserId(student.getId());
            List<Skill> theirOffers = theirSkills.stream()
                    .filter(s -> s.getSkillType() == Skill.SkillType.OFFER)
                    .toList();
            List<Skill> theirNeeds = theirSkills.stream()
                    .filter(s -> s.getSkillType() == Skill.SkillType.NEED)
                    .toList();

            if (category != null && !category.isBlank()) {
                boolean hasCat = theirOffers.stream().anyMatch(s -> s.getCategory().equalsIgnoreCase(category));
                if (!hasCat) continue;
            }
            if (proficiency != null && !proficiency.isBlank()) {
                boolean hasProf = theirOffers.stream()
                        .anyMatch(s -> s.getProficiency().name().equalsIgnoreCase(proficiency));
                if (!hasProf) continue;
            }

            List<String> matchedTheyTeach = theirOffers.stream()
                    .filter(s -> myNeeds.contains(s.getSkillName().toLowerCase()))
                    .map(Skill::getSkillName)
                    .toList();
            List<String> matchedYouTeach = theirNeeds.stream()
                    .filter(s -> myOffers.contains(s.getSkillName().toLowerCase()))
                    .map(Skill::getSkillName)
                    .toList();

            boolean isDirectSwap = !matchedTheyTeach.isEmpty() && !matchedYouTeach.isEmpty();
            String computedType = isDirectSwap ? "DIRECT_SWAP" : "CREDIT_BASED";
            if (matchType != null && !matchType.isBlank() && !matchType.equalsIgnoreCase(computedType)) {
                continue;
            }

            if (!query.isEmpty()) {
                String hay = (student.getFullName() + " " + student.getCollegeName() + " "
                        + theirOffers.stream().map(Skill::getSkillName).collect(Collectors.joining(" ")))
                        .toLowerCase();
                if (!hay.contains(query)) continue;
            }

            Map<String, Object> card = AuthController.toSafeUser(student);
            card.put("match_type", computedType);
            card.put("matched_they_teach", matchedTheyTeach);
            card.put("matched_you_teach", matchedYouTeach);
            card.put("offered_skills", theirOffers);
            card.put("needed_skills", theirNeeds);
            card.put("match_score", isDirectSwap
                    ? Math.min(98, 82 + (matchedTheyTeach.size() + matchedYouTeach.size()) * 6)
                    : matchedTheyTeach.isEmpty() ? null : 70);
            results.add(card);
        }

        results.sort((a, b) -> {
            boolean aDirect = "DIRECT_SWAP".equals(a.get("match_type"));
            boolean bDirect = "DIRECT_SWAP".equals(b.get("match_type"));
            if (aDirect != bDirect) return aDirect ? -1 : 1;
            return Double.compare(
                    ((Number) b.get("trust_score")).doubleValue(),
                    ((Number) a.get("trust_score")).doubleValue()
            );
        });
        return results;
    }
}
