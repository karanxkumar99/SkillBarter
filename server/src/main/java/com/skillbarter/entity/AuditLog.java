package com.skillbarter.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String actor;

    @Column(nullable = false)
    private String action;

    @Column(nullable = false, length = 60)
    private String category;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public AuditLog() {}
    public AuditLog(String actor, String action, String category) {
        this.actor = actor;
        this.action = action;
        this.category = category;
    }

    public Long getId() { return id; }
    public String getActor() { return actor; }
    public String getAction() { return action; }
    public String getCategory() { return category; }
    public Instant getCreatedAt() { return createdAt; }
}
