package com.skillbarter.repository;

import com.skillbarter.entity.WeeklyAvailability;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WeeklyAvailabilityRepository extends JpaRepository<WeeklyAvailability, Long> {
    List<WeeklyAvailability> findByUserId(Long userId);
    void deleteByUserId(Long userId);
}
