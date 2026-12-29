package com.skillbarter.repository;

import com.skillbarter.entity.Complaint;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    List<Complaint> findByAssignedWorkerIdOrderByCreatedAtDesc(Long workerId);
    long countByStatusNot(Complaint.Status status);
}
