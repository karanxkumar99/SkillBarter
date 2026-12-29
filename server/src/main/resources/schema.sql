-- =====================================================================
-- SkillBarter Platform — MySQL 8.x Complete Database Schema
-- Database: skillbarter_db
-- =====================================================================

CREATE DATABASE IF NOT EXISTS skillbarter_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE skillbarter_db;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  account_code VARCHAR(32) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('STUDENT', 'WORKER', 'SUPER_ADMIN') NOT NULL DEFAULT 'STUDENT',
  account_status ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
  college_name VARCHAR(160),
  branch_year VARCHAR(120),
  department VARCHAR(100),
  bio TEXT,
  avatar_path VARCHAR(255),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  skill_credits INT NOT NULL DEFAULT 2,
  trust_score DECIMAL(3,2) NOT NULL DEFAULT 5.00,
  permissions_csv TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS skills (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  skill_name VARCHAR(120) NOT NULL,
  category VARCHAR(60) NOT NULL,
  skill_type ENUM('OFFER', 'NEED') NOT NULL,
  proficiency ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED') NOT NULL DEFAULT 'INTERMEDIATE',
  availability_note VARCHAR(120),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_skill_lookup (skill_name, skill_type)
);

CREATE TABLE IF NOT EXISTS barter_requests (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  barter_code VARCHAR(32) NOT NULL UNIQUE,
  sender_id BIGINT NOT NULL,
  receiver_id BIGINT NOT NULL,
  offered_skill VARCHAR(120) NOT NULL,
  requested_skill VARCHAR(120) NOT NULL,
  barter_mode ENUM('DIRECT_SWAP', 'CREDIT_BASED') NOT NULL DEFAULT 'DIRECT_SWAP',
  total_sessions INT NOT NULL DEFAULT 1,
  note TEXT,
  status ENUM('PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS weekly_availability (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  day_of_week VARCHAR(16) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_avail_user_day (user_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS learning_plans (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  barter_id BIGINT NOT NULL UNIQUE,
  workflow_status VARCHAR(60) NOT NULL DEFAULT 'Learning Plan Pending',
  student_a_approved BOOLEAN NOT NULL DEFAULT FALSE,
  student_b_approved BOOLEAN NOT NULL DEFAULT FALSE,
  plan_json TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (barter_id) REFERENCES barter_requests(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS learning_sessions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  session_code VARCHAR(40) NOT NULL UNIQUE,
  barter_id BIGINT NOT NULL,
  student_a_id BIGINT NOT NULL,
  student_b_id BIGINT NOT NULL,
  teacher_id BIGINT,
  learner_id BIGINT,
  assigned_worker_id BIGINT,
  skill_exchanged VARCHAR(180) NOT NULL,
  session_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  duration_minutes INT NOT NULL,
  meeting_provider VARCHAR(40) DEFAULT 'Google Meet',
  meeting_link VARCHAR(500),
  link_published BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(40) NOT NULL DEFAULT 'Link Pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (barter_id) REFERENCES barter_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (student_a_id) REFERENCES users(id),
  FOREIGN KEY (student_b_id) REFERENCES users(id),
  FOREIGN KEY (assigned_worker_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_session_date_students (session_date, student_a_id, student_b_id)
);

CREATE TABLE IF NOT EXISTS credit_transactions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  tx_type ENUM('STARTING', 'EARNED', 'SPENT') NOT NULL,
  title VARCHAR(200) NOT NULL,
  subtitle VARCHAR(200),
  amount INT NOT NULL,
  balance_after INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS certificates (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  certificate_code VARCHAR(48) NOT NULL UNIQUE,
  barter_id BIGINT NOT NULL,
  student_id BIGINT NOT NULL,
  mentor_id BIGINT NOT NULL,
  skill_name VARCHAR(160) NOT NULL,
  total_sessions INT NOT NULL DEFAULT 1,
  status ENUM(
    'Pending',
    'In Progress',
    'Session Scheduled',
    'Awaiting Mentor Approval',
    'Verification Pending',
    'Verified & Approved'
  ) NOT NULL DEFAULT 'Pending',
  issued_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (barter_id) REFERENCES barter_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id),
  FOREIGN KEY (mentor_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT,
  type VARCHAR(60) NOT NULL,
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  href VARCHAR(200),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS complaints (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  complaint_code VARCHAR(32) NOT NULL UNIQUE,
  reporter_id BIGINT NOT NULL,
  assigned_worker_id BIGINT,
  subject VARCHAR(200) NOT NULL,
  category VARCHAR(60) NOT NULL,
  priority ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL DEFAULT 'MEDIUM',
  status ENUM('PENDING', 'IN_REVIEW', 'RESOLVED') NOT NULL DEFAULT 'PENDING',
  details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reporter_id) REFERENCES users(id),
  FOREIGN KEY (assigned_worker_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  actor VARCHAR(120) NOT NULL,
  action VARCHAR(255) NOT NULL,
  category VARCHAR(60) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  barter_id BIGINT NOT NULL,
  sender_id BIGINT NOT NULL,
  sender_name VARCHAR(120) NOT NULL,
  message_text TEXT NOT NULL,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (barter_id) REFERENCES barter_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_chat_barter (barter_id, sent_at)
);

CREATE TABLE IF NOT EXISTS otp_tokens (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  email VARCHAR(160) NOT NULL,
  purpose ENUM('REGISTRATION', 'FORGOT_PASSWORD') NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_otp_lookup (email, purpose, created_at)
);

CREATE TABLE IF NOT EXISTS email_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  recipient_email VARCHAR(160) NOT NULL,
  recipient_user_id BIGINT NULL,
  template_type VARCHAR(60) NOT NULL,
  related_entity_id VARCHAR(80),
  dedupe_key VARCHAR(180) NOT NULL UNIQUE,
  subject VARCHAR(255) NOT NULL,
  html_body MEDIUMTEXT,
  delivery_status ENUM('PENDING', 'SENT', 'FAILED', 'SKIPPED') NOT NULL DEFAULT 'PENDING',
  attempt_count INT NOT NULL DEFAULT 0,
  failure_reason VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sent_at TIMESTAMP NULL,
  INDEX idx_email_retry (delivery_status, attempt_count, created_at)
);

CREATE TABLE IF NOT EXISTS user_notification_preferences (
  user_id BIGINT PRIMARY KEY,
  meeting_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  exchange_updates BOOLEAN NOT NULL DEFAULT TRUE,
  worker_updates BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS jarvis_threads (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(120) NOT NULL,
  feature_type VARCHAR(40) NOT NULL DEFAULT 'CHAT',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_jarvis_threads_user_updated (user_id, updated_at)
);

CREATE TABLE IF NOT EXISTS jarvis_messages (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  thread_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  role VARCHAR(16) NOT NULL,
  content MEDIUMTEXT NOT NULL,
  feature_type VARCHAR(40) NOT NULL DEFAULT 'CHAT',
  model_used VARCHAR(80),
  prompt_tokens INT,
  completion_tokens INT,
  status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED',
  error_message VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (thread_id) REFERENCES jarvis_threads(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_jarvis_messages_thread_created (thread_id, created_at),
  INDEX idx_jarvis_messages_user_role_created (user_id, role, created_at)
);
