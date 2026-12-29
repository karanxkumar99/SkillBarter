package com.skillbarter.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

    public enum Role { STUDENT, WORKER, SUPER_ADMIN }
    public enum Status { ACTIVE, INACTIVE, SUSPENDED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_code", nullable = false, unique = true, length = 32)
    private String accountCode;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, unique = true, length = 160)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role = Role.STUDENT;

    @Enumerated(EnumType.STRING)
    @Column(name = "account_status", nullable = false, length = 20)
    private Status accountStatus = Status.ACTIVE;

    @Column(name = "college_name", length = 160)
    private String collegeName;

    @Column(name = "branch_year", length = 120)
    private String branchYear;

    @Column(length = 100)
    private String department;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(name = "avatar_path")
    private String avatarPath;

    @Column(name = "is_verified", nullable = false)
    private boolean verified = false;

    @Column(name = "skill_credits", nullable = false)
    private int skillCredits = 2;

    @Column(name = "trust_score", nullable = false, precision = 3, scale = 2)
    private BigDecimal trustScore = new BigDecimal("5.00");

    @Column(name = "permissions_csv", columnDefinition = "TEXT")
    private String permissionsCsv;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public String getAccountCode() { return accountCode; }
    public void setAccountCode(String accountCode) { this.accountCode = accountCode; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public Status getAccountStatus() { return accountStatus; }
    public void setAccountStatus(Status accountStatus) { this.accountStatus = accountStatus; }
    public String getCollegeName() { return collegeName; }
    public void setCollegeName(String collegeName) { this.collegeName = collegeName; }
    public String getBranchYear() { return branchYear; }
    public void setBranchYear(String branchYear) { this.branchYear = branchYear; }
    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getAvatarPath() { return avatarPath; }
    public void setAvatarPath(String avatarPath) { this.avatarPath = avatarPath; }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public int getSkillCredits() { return skillCredits; }
    public void setSkillCredits(int skillCredits) { this.skillCredits = skillCredits; }
    public BigDecimal getTrustScore() { return trustScore; }
    public void setTrustScore(BigDecimal trustScore) { this.trustScore = trustScore; }
    public String getPermissionsCsv() { return permissionsCsv; }
    public void setPermissionsCsv(String permissionsCsv) { this.permissionsCsv = permissionsCsv; }
    public Instant getCreatedAt() { return createdAt; }
}
