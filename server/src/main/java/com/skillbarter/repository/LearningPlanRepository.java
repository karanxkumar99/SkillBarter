package com.skillbarter.repository;

import com.skillbarter.entity.LearningPlan;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface LearningPlanRepository extends JpaRepository<LearningPlan, Long> {
    Optional<LearningPlan> findByBarterId(Long barterId);
}
