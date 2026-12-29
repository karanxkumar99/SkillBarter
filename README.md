# SkillBarter — Student Skill-Barter Platform

**Learn a Skill. Teach a Skill. Grow Together.**

SkillBarter is a full-stack EdTech platform where college students exchange skills without spending money. Students list skills they can teach (**OFFER**) and skills they want to learn (**NEED**), connect through mutual **Direct Swaps** or **Skill Credits** (2 free starting credits after email verification), coordinate weekly availability and learning plans, and learn together with **JARVIS**, a Gemini-powered personal AI skill assistant.

---

## Problem Statement & Solution

**Problem:** College students often want to pick up practical skills (UI/UX, coding, video editing, communication, music, academics) without paying expensive course fees, while already having valuable skills they can teach peers.

**Solution:** SkillBarter pairs verified college students through:
1. **Direct Skill Barter (0 credits):** Mutual swaps where Student A teaches what Student B needs and vice versa.
2. **Skill Credits:** When no direct swap exists, students teach others to earn credits and spend them to learn from mentors.
3. **Structured Collaboration:** Mutual weekly availability, shared learning plans, a 60-minute daily session limit per student, admin/worker-managed meeting links (unlocked 15 minutes before start time), and verifiable completion certificates.

---

## Implemented Features

### Student Experience
- **Landing Page & Branding:** Deep Forest Green, Warm Ivory, Muted Orange, and Charcoal visual system with responsive navigation, how-it-works overview, and skill categories.
- **Authentication & Verification:** Registration with `.ac.in`/`.edu` validation and strict password checks, 6-digit OTP email verification (backend-backed), login, forgot/reset password, and password change.
- **Student Dashboard:** Welcome header, stats overview (skills offered/needed, Skill Credits, active barters, trust score), recent activity, recommended matches, upcoming sessions, and shortcuts to certificates and JARVIS.
- **My Skills (`/skills`):** Full CRUD for **OFFER** and **NEED** skills with categories, proficiency levels, and availability notes.
- **Smart Match Explorer (`/explore`):** Search and filter peers by college, category, proficiency, match type (`DIRECT_SWAP` / `CREDIT_BASED`), and minimum trust score.
- **Barters & Collaboration (`/barters`, `/barters/[barterId]/schedule`, `/room/[id]`):** Barter request lifecycle (`PENDING`, `ACCEPTED`, `REJECTED`, `COMPLETED`, `CANCELLED`), mutual weekly availability comparison, customizable teaching-day plans with dual approval, authoritative 60-min/day cap & overlap validation, STOMP WebSocket chat prep, and 15-minute meeting link visibility gating.
- **Skill Credits Wallet (`/wallet`):** Available credits, earned/spent summary, and transaction ledger.
- **Profile & Photo Management (`/profile`, `/profile/[id]`, `/settings`):** Persistent multipart photo upload/update/remove (JPG/JPEG/PNG/WebP up to 5 MB) stored outside frontend `public/`, plus notification preference controls (security alerts locked on).
- **Digital Certificates (`/certificates`, `/verify-certificate/[certificateId]`):** Certificate dashboard, status tracking, printable preview, and public verification route backed by MySQL.

### JARVIS AI Assistant (Powered by Google Gemini)
- Dedicated chat-first workspace at `/ai-assistant` (**JARVIS – Your Personal AI Skill Assistant**).
- Backed by Spring Boot `JarvisController` and `JarvisService` calling Google Gemini's `generateContent` REST API (`gemini-flash-lite-latest` by default) via the `x-goog-api-key` header — **API keys stay strictly server-side**.
- Personalized context grounded from the authenticated student's actual MySQL profile, `OFFER`/`NEED` skills, active peer matches, barters, learning sessions, and certificates (peer emails and secrets are never included).
- Quick-action modes: **Best Skill Partner**, **Personalized Learning Roadmap**, **Learning Progress Analysis**, **New Skill Recommendations**, **Assessment Preparation**, and **Career Guidance**.
- Persistent MySQL chat history (`jarvis_threads`, `jarvis_messages`) with **New Chat**, inline **Rename**, **Delete**, and **Clear All**, multi-turn context (last 12 completed messages), copy button, honest error handling with **Retry**, per-minute sliding-window + MySQL-backed daily rate limiting, and `/admin/jarvis` live status/usage/connection diagnostics.

### Admin & Worker Portals
- **Super Admin Panel (`/admin/login`, `/admin/dashboard`, `/admin/*`):** Platform KPIs, student management (activate/suspend/photo moderation), worker account & permission management, meeting link assignment/publishing, certificate approval, complaints handling, notification broadcasts, audit logs, and live **JARVIS Management** (`/admin/jarvis`).
- **Worker Management Portal (`/management/login`, `/management/dashboard`, `/management/*`):** Permission-scoped dashboard for assigned sessions, meeting link publishing, complaints, and certificate reviews.

### Email & Notification System
- Real SMTP delivery via `spring-boot-starter-mail` (Gmail App Password compatible) with 15 reusable HTML templates (`EmailTemplateService`), DB-backed delivery logs (`email_logs`), transaction-aware sending, retry logic, OTP expiry/cooldown/rate-limiting (`otp_tokens`), scheduled meeting reminders (`EmailReminderScheduler`), and user notification preferences (`user_notification_preferences`).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend (`client/`)** | Next.js 14.2 (App Router), React 18, JavaScript, Tailwind CSS 3.4, Lucide React, Fetch API, React Context API, `@stomp/stompjs` |
| **Backend (`server/`)** | Java 17 LTS target, Spring Boot 3.4.5, Maven, Spring Web, Spring Data JPA (Hibernate), Spring Security, JWT (`jjwt` 0.12.6), BCrypt, Bean Validation, Spring WebSocket, Spring Mail |
| **Database** | MySQL 8.x (`skillbarter_db`) |
| **AI Integration** | Google Gemini REST API (`generateContent`, server-side only) |

---

## Project Folder Structure

```text
student-skill-barter/
├── client/                          # Next.js 14 frontend
│   ├── src/
│   │   ├── app/                     # App Router pages (student, auth, admin, management, AI, certificates)
│   │   ├── components/              # Reusable UI, layout, admin, AI (JarvisLogo), scheduling components
│   │   ├── context/                 # AuthContext & PlatformContext
│   │   ├── hooks/                   # Custom React hooks
│   │   ├── services/                # Centralized API client, WebSocket client, preview helpers
│   │   └── utils/                   # Validators & scheduling helpers
│   ├── .env.example                 # Safe frontend env template
│   └── package.json
├── server/                          # Spring Boot 3 backend
│   ├── src/main/java/com/skillbarter/
│   │   ├── config/                  # Security, CORS, WebSocket, optional dev seeder
│   │   ├── controller/              # REST & STOMP controllers (Auth, Skills, Matches, Barter, JARVIS, Admin, etc.)
│   │   ├── entity/                  # JPA entities mapped to MySQL tables
│   │   ├── exception/               # ApiException & GlobalExceptionHandler
│   │   ├── repository/              # Spring Data JPA repositories
│   │   ├── security/                # JWT service & auth filter
│   │   └── service/                 # JARVIS Gemini, Scheduling, Photo Storage, Email/OTP/Reminders
│   ├── src/main/resources/
│   │   ├── application.properties   # Env-var-backed backend configuration
│   │   └── schema.sql               # Complete MySQL 8.x schema
│   ├── .env.example                 # Safe backend env template
│   └── pom.xml
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** 18+ and **npm**
- **Java** 17 LTS or newer (JDK 17–25)
- **Apache Maven** 3.9+
- **MySQL** 8.x running locally (default port `3306`)
- *(Optional)* **Google Gemini API key** for live JARVIS responses
- *(Optional)* **Gmail App Password** for live SMTP OTP and notification emails

---

## Local Setup & Installation

### 1. Clone the Repository

```powershell
git clone https://github.com/karanxkumar99/SkillBarter.git
cd SkillBarter
```

### 2. Configure MySQL Database

Create the `skillbarter_db` database and execute the schema:

```sql
CREATE DATABASE IF NOT EXISTS skillbarter_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Then run `server/src/main/resources/schema.sql` in MySQL Workbench / CLI:

```powershell
mysql -u root -p skillbarter_db < server/src/main/resources/schema.sql
```

*(Hibernate `ddl-auto=update` is also enabled to keep tables in sync on startup.)*

### 3. Configure Backend Environment Variables

Copy `server/.env.example` as a reference and set variables in your PowerShell session (or put local overrides in an **untracked** `server/application-local.properties` file, which is gitignored):

```powershell
# Required — Database
$env:DB_URL = "jdbc:mysql://localhost:3306/skillbarter_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME = "your_mysql_username"
$env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"

# Required — JWT signing key (32+ random characters)
$env:JWT_SECRET = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Max 256 }))

# CORS — Allowed frontend origins (comma-separated)
$env:CORS_ALLOWED_ORIGIN = "http://localhost:3000,http://localhost:3001"

# Optional — JARVIS Google Gemini API (strictly backend-only)
$env:JARVIS_AI_API_KEY = "YOUR_GEMINI_API_KEY"
$env:JARVIS_AI_MODEL = "gemini-flash-lite-latest"

# Optional — Gmail SMTP (16-char Gmail App Password, NOT normal password)
$env:SMTP_USERNAME = "your-sender-account@gmail.com"
$env:SMTP_PASSWORD = "YOUR_GMAIL_APP_PASSWORD"

# Optional — Local dev seed accounts (disabled by default)
$env:SEED_DEV_ACCOUNTS = "false"
# $env:DEV_ADMIN_PASSWORD = "YOUR_STRONG_LOCAL_ADMIN_PASSWORD"
# $env:DEV_WORKER_PASSWORD = "YOUR_STRONG_LOCAL_WORKER_PASSWORD"
```

### 4. Run the Spring Boot Backend

```powershell
cd server
mvn spring-boot:run
```

Backend URL: `http://localhost:8080` · Health check: `GET http://localhost:8080/api/health`

### 5. Configure & Run the Next.js Frontend

Open a second terminal:

```powershell
cd client
Copy-Item .env.example .env.local
npm install
npm run dev
```

Verify `client/.env.local` contains:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
NEXT_PUBLIC_SOCKET_URL=http://localhost:8080
NEXT_PUBLIC_JITSI_DOMAIN=meet.jit.si
NEXT_PUBLIC_ENABLE_PREVIEW_MODE=false
```

Frontend URL: `http://localhost:3000` (if port 3000 is occupied, Next.js uses `http://localhost:3001` — already allowed in default CORS).

---

## Production Build Verification

```powershell
# Backend
cd server
mvn clean package -DskipTests

# Frontend
cd client
npm run build
```

---

## Screenshots

> *Screenshots will be added after final deployment.*

- Landing Page — `<!-- docs/screenshots/landing.png -->`
- Student Dashboard — `<!-- docs/screenshots/dashboard.png -->`
- JARVIS AI Assistant — `<!-- docs/screenshots/jarvis.png -->`
- Mutual Availability & Schedule — `<!-- docs/screenshots/schedule.png -->`
- Super Admin & JARVIS Management — `<!-- docs/screenshots/admin.png -->`

---

## Security Guidelines

- **Never commit** `.env`, `.env.local`, `application-local.properties`, API keys, JWT secrets, MySQL passwords, or SMTP App Passwords.
- `JWT_SECRET` is required at startup (minimum 32 characters) with **no insecure fallback**.
- `SEED_DEV_ACCOUNTS` defaults to `false`, and dev admin/worker passwords have **no hardcoded defaults**.
- `JARVIS_AI_API_KEY` is never exposed to the Next.js client bundle or passed in URL query strings (sent via `x-goog-api-key` header only).
- Runtime user profile photos are stored outside `client/public/` and ignored by Git (`server/storage/`).
- Meeting links remain hidden from students until 15 minutes before the scheduled session, enforced server-side.
- Real OTP emails and password-changed alerts are never auto-verified or returned in API responses/logs.

---

## Current Limitations & Future Improvements

- **Automated Test Suite:** Backend unit/integration tests (`src/test`) and frontend automated E2E specs are not yet committed.
- **Object Storage:** Profile photos currently persist on local disk (`UPLOAD_DIR`); S3/GCS-compatible object storage is recommended for cloud deployment.
- **Structured JARVIS Views:** Dedicated interactive quiz/roadmap card UIs alongside the chat workspace can be expanded on top of `/api/ai/roadmap`, `/api/ai/assessment`, and `/api/ai/career-guidance`.
- **Signed Certificate PDFs:** Server-side PDF generation and cryptographic QR verification signing for approved certificates.
- **Live SMTP Configuration:** SMTP delivery is implemented and ready, requiring valid `SMTP_USERNAME` / `SMTP_PASSWORD` credentials in deployment.
- **Containerization & CI:** Docker Compose and GitHub Actions build/test workflows.

---

## License

Developed by **Karan Kumar** ([github.com/karanxkumar99](https://github.com/karanxkumar99)). Add a license file (e.g., MIT) before external distribution if desired.
