package com.skillbarter.controller;

import com.skillbarter.entity.Skill;
import com.skillbarter.entity.User;
import com.skillbarter.exception.ApiException;
import com.skillbarter.repository.SkillRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/skills")
public class SkillController {

    private final SkillRepository skillRepository;

    public SkillController(SkillRepository skillRepository) {
        this.skillRepository = skillRepository;
    }

    public record SkillPayload(
            @NotBlank String skill_name,
            @NotBlank String category,
            @NotBlank String skill_type,
            String proficiency,
            String availability
    ) {}

    @GetMapping
    public List<Skill> listMine(@AuthenticationPrincipal User user) {
        return skillRepository.findByUserId(user.getId());
    }

    @PostMapping("/add")
    public ResponseEntity<Skill> add(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody SkillPayload req
    ) {
        Skill skill = new Skill();
        skill.setUserId(user.getId());
        skill.setSkillName(req.skill_name().trim());
        skill.setCategory(req.category().trim());
        skill.setSkillType(Skill.SkillType.valueOf(req.skill_type().trim().toUpperCase()));
        skill.setProficiency(
            req.proficiency() != null && !req.proficiency().isBlank()
                ? Skill.Proficiency.valueOf(req.proficiency().trim().toUpperCase())
                : Skill.Proficiency.INTERMEDIATE
        );
        skill.setAvailabilityNote(req.availability());
        return ResponseEntity.status(HttpStatus.CREATED).body(skillRepository.save(skill));
    }

    @PatchMapping("/{skillId}")
    public Skill update(
            @AuthenticationPrincipal User user,
            @PathVariable Long skillId,
            @RequestBody Map<String, String> body
    ) {
        Skill skill = skillRepository.findById(skillId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Skill not found."));
        if (!user.getId().equals(skill.getUserId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only edit your own skills.");
        }
        if (body.containsKey("skill_name")) skill.setSkillName(body.get("skill_name").trim());
        if (body.containsKey("category")) skill.setCategory(body.get("category").trim());
        if (body.containsKey("skill_type")) {
            skill.setSkillType(Skill.SkillType.valueOf(body.get("skill_type").toUpperCase()));
        }
        if (body.containsKey("proficiency")) {
            skill.setProficiency(Skill.Proficiency.valueOf(body.get("proficiency").toUpperCase()));
        }
        if (body.containsKey("availability")) skill.setAvailabilityNote(body.get("availability"));
        return skillRepository.save(skill);
    }

    @DeleteMapping("/{skillId}")
    public Map<String, Object> remove(@AuthenticationPrincipal User user, @PathVariable Long skillId) {
        Skill skill = skillRepository.findById(skillId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Skill not found."));
        if (!user.getId().equals(skill.getUserId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only delete your own skills.");
        }
        skillRepository.delete(skill);
        return Map.of("deleted", true, "skill_id", skillId);
    }
}
