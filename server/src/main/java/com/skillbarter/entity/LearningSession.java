package com.skillbarter.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "learning_sessions")
public class LearningSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "session_code", nullable = false, unique = true, length = 40)
    private String sessionCode;

    @Column(name = "barter_id", nullable = false)
    private Long barterId;

    @Column(name = "student_a_id", nullable = false)
    private Long studentAId;

    @Column(name = "student_b_id", nullable = false)
    private Long studentBId;

    @Column(name = "teacher_id")
    private Long teacherId;

    @Column(name = "learner_id")
    private Long learnerId;

    @Column(name = "assigned_worker_id")
    private Long assignedWorkerId;

    @Column(name = "skill_exchanged", nullable = false, length = 180)
    private String skillExchanged;

    @Column(name = "session_date", nullable = false)
    private LocalDate sessionDate;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "meeting_provider", length = 40)
    private String meetingProvider = "Google Meet";

    @Column(name = "meeting_link", length = 500)
    private String meetingLink;

    @Column(name = "link_published", nullable = false)
    private boolean linkPublished = false;

    @Column(nullable = false, length = 40)
    private String status = "Link Pending";

    public Long getId() { return id; }
    public String getSessionCode() { return sessionCode; }
    public void setSessionCode(String sessionCode) { this.sessionCode = sessionCode; }
    public Long getBarterId() { return barterId; }
    public void setBarterId(Long barterId) { this.barterId = barterId; }
    public Long getStudentAId() { return studentAId; }
    public void setStudentAId(Long studentAId) { this.studentAId = studentAId; }
    public Long getStudentBId() { return studentBId; }
    public void setStudentBId(Long studentBId) { this.studentBId = studentBId; }
    public Long getTeacherId() { return teacherId; }
    public void setTeacherId(Long teacherId) { this.teacherId = teacherId; }
    public Long getLearnerId() { return learnerId; }
    public void setLearnerId(Long learnerId) { this.learnerId = learnerId; }
    public Long getAssignedWorkerId() { return assignedWorkerId; }
    public void setAssignedWorkerId(Long assignedWorkerId) { this.assignedWorkerId = assignedWorkerId; }
    public String getSkillExchanged() { return skillExchanged; }
    public void setSkillExchanged(String skillExchanged) { this.skillExchanged = skillExchanged; }
    public LocalDate getSessionDate() { return sessionDate; }
    public void setSessionDate(LocalDate sessionDate) { this.sessionDate = sessionDate; }
    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime startTime) { this.startTime = startTime; }
    public LocalTime getEndTime() { return endTime; }
    public void setEndTime(LocalTime endTime) { this.endTime = endTime; }
    public int getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(int durationMinutes) { this.durationMinutes = durationMinutes; }
    public String getMeetingProvider() { return meetingProvider; }
    public void setMeetingProvider(String meetingProvider) { this.meetingProvider = meetingProvider; }
    public String getMeetingLink() { return meetingLink; }
    public void setMeetingLink(String meetingLink) { this.meetingLink = meetingLink; }
    public boolean isLinkPublished() { return linkPublished; }
    public void setLinkPublished(boolean linkPublished) { this.linkPublished = linkPublished; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
