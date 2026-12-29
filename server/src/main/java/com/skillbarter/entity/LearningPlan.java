package com.skillbarter.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "learning_plans")
public class LearningPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "barter_id", nullable = false, unique = true)
    private Long barterId;

    @Column(name = "workflow_status", nullable = false, length = 60)
    private String workflowStatus = "Learning Plan Pending";

    @Column(name = "student_a_approved", nullable = false)
    private boolean studentAApproved = false;

    @Column(name = "student_b_approved", nullable = false)
    private boolean studentBApproved = false;

    @Column(name = "plan_json", columnDefinition = "TEXT")
    private String planJson;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Long getId() { return id; }
    public Long getBarterId() { return barterId; }
    public void setBarterId(Long barterId) { this.barterId = barterId; }
    public String getWorkflowStatus() { return workflowStatus; }
    public void setWorkflowStatus(String workflowStatus) { this.workflowStatus = workflowStatus; }
    public boolean isStudentAApproved() { return studentAApproved; }
    public void setStudentAApproved(boolean studentAApproved) { this.studentAApproved = studentAApproved; }
    public boolean isStudentBApproved() { return studentBApproved; }
    public void setStudentBApproved(boolean studentBApproved) { this.studentBApproved = studentBApproved; }
    public String getPlanJson() { return planJson; }
    public void setPlanJson(String planJson) { this.planJson = planJson; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
