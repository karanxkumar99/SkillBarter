package com.skillbarter.repository;

import com.skillbarter.entity.Skill;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SkillRepository extends JpaRepository<Skill, Long> {
    List<Skill> findByUserId(Long userId);
    List<Skill> findBySkillType(Skill.SkillType skillType);
    List<Skill> findBySkillNameIgnoreCaseAndSkillType(String skillName, Skill.SkillType skillType);
}
