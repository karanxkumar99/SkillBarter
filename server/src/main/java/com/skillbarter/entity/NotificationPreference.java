package com.skillbarter.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "user_notification_preferences")
public class NotificationPreference {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "meeting_reminders", nullable = false)
    private boolean meetingReminders = true;

    @Column(name = "exchange_updates", nullable = false)
    private boolean exchangeUpdates = true;

    @Column(name = "worker_updates", nullable = false)
    private boolean workerUpdates = true;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public NotificationPreference() {}
    public NotificationPreference(Long userId) {
        this.userId = userId;
    }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public boolean isMeetingReminders() { return meetingReminders; }
    public void setMeetingReminders(boolean meetingReminders) { this.meetingReminders = meetingReminders; }
    public boolean isExchangeUpdates() { return exchangeUpdates; }
    public void setExchangeUpdates(boolean exchangeUpdates) { this.exchangeUpdates = exchangeUpdates; }
    public boolean isWorkerUpdates() { return workerUpdates; }
    public void setWorkerUpdates(boolean workerUpdates) { this.workerUpdates = workerUpdates; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
