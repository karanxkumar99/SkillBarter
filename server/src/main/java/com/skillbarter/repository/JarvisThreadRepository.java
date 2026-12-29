package com.skillbarter.repository;

import com.skillbarter.entity.JarvisThread;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JarvisThreadRepository extends JpaRepository<JarvisThread, Long> {
    List<JarvisThread> findByUserIdOrderByUpdatedAtDescIdDesc(Long userId);
    Optional<JarvisThread> findByIdAndUserId(Long id, Long userId);
    void deleteByUserId(Long userId);
}
