package com.skillbarter.repository;

import com.skillbarter.entity.BarterRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BarterRequestRepository extends JpaRepository<BarterRequest, Long> {
    List<BarterRequest> findBySenderIdOrReceiverIdOrderByCreatedAtDesc(Long senderId, Long receiverId);
    long countByStatus(BarterRequest.Status status);
}
