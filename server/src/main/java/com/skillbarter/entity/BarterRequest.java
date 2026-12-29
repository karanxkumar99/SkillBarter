package com.skillbarter.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "barter_requests")
public class BarterRequest {

    public enum BarterMode { DIRECT_SWAP, CREDIT_BASED }
    public enum Status { PENDING, ACCEPTED, REJECTED, COMPLETED, CANCELLED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "barter_code", nullable = false, unique = true, length = 32)
    private String barterCode;

    @Column(name = "sender_id", nullable = false)
    private Long senderId;

    @Column(name = "receiver_id", nullable = false)
    private Long receiverId;

    @Column(name = "offered_skill", nullable = false, length = 120)
    private String offeredSkill;

    @Column(name = "requested_skill", nullable = false, length = 120)
    private String requestedSkill;

    @Enumerated(EnumType.STRING)
    @Column(name = "barter_mode", nullable = false, length = 20)
    private BarterMode barterMode = BarterMode.DIRECT_SWAP;

    @Column(name = "total_sessions", nullable = false)
    private int totalSessions = 1;

    @Column(columnDefinition = "TEXT")
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status = Status.PENDING;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public String getBarterCode() { return barterCode; }
    public void setBarterCode(String barterCode) { this.barterCode = barterCode; }
    public Long getSenderId() { return senderId; }
    public void setSenderId(Long senderId) { this.senderId = senderId; }
    public Long getReceiverId() { return receiverId; }
    public void setReceiverId(Long receiverId) { this.receiverId = receiverId; }
    public String getOfferedSkill() { return offeredSkill; }
    public void setOfferedSkill(String offeredSkill) { this.offeredSkill = offeredSkill; }
    public String getRequestedSkill() { return requestedSkill; }
    public void setRequestedSkill(String requestedSkill) { this.requestedSkill = requestedSkill; }
    public BarterMode getBarterMode() { return barterMode; }
    public void setBarterMode(BarterMode barterMode) { this.barterMode = barterMode; }
    public int getTotalSessions() { return totalSessions; }
    public void setTotalSessions(int totalSessions) { this.totalSessions = totalSessions; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
}
