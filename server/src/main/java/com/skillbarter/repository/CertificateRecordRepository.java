package com.skillbarter.repository;

import com.skillbarter.entity.CertificateRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CertificateRecordRepository extends JpaRepository<CertificateRecord, Long> {
    List<CertificateRecord> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    Optional<CertificateRecord> findByCertificateCode(String certificateCode);
}
