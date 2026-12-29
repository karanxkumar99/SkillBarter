# SkillBarter Backend — Spring Boot 3 + MySQL 8.0 (`skillbarter_db`)

Modular Spring Boot 3.4.5 backend targeting Java 17 LTS (builds cleanly on JDK 17–25) with **MySQL 8.x**, **Spring Security + JWT + BCrypt**, persistent **profile photo storage** outside the frontend `public/` folder, authoritative **60-minute daily session limit**, **overlap prevention**, and **15-minute meeting link visibility gating**.

## 1. MySQL 8.0 Setup Commands

```sql
-- Run inside MySQL Shell, MySQL Workbench, or terminal:
SOURCE D:/KARAN/Project/Barter System/student-skill-barter/server/src/main/resources/schema.sql;
```

Database name: **`skillbarter_db`**

## 2. Environment Variables (PowerShell)

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/skillbarter_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"
$env:JWT_SECRET = "replace-with-a-32-plus-char-random-secret-key"
$env:CORS_ALLOWED_ORIGIN = "http://localhost:3000"
$env:UPLOAD_DIR = "./storage/profile-photos"
$env:JARVIS_AI_API_KEY = ""  # Optional server-side AI provider key
$env:SEED_DEV_ACCOUNTS = "true"
$env:DEV_ADMIN_ID = "ADM-001"
$env:DEV_ADMIN_PASSWORD = "YOUR_DEV_ADMIN_PASSWORD"
$env:DEV_WORKER_ID = "WRK-101"
$env:DEV_WORKER_PASSWORD = "YOUR_DEV_WORKER_PASSWORD"
```

## 3. Build & Run

```powershell
cd "D:\KARAN\Project\Barter System\student-skill-barter\server"
mvn clean package -DskipTests
mvn spring-boot:run
```

Backend URL: **`http://localhost:8080`** · Health check: **`GET http://localhost:8080/api/health`**

## 4. Core REST Endpoints Implemented

- `GET  /api/health`
- `POST /api/auth/register` · `POST /api/auth/login`
- `POST /api/auth/admin/login` · `POST /api/auth/worker/login`
- `GET  /api/users/me` · `POST /api/users/me/photo` · `DELETE /api/users/me/photo` · `GET /api/users/photos/{filename}`
- `GET  /api/admin/students` · `PATCH /api/admin/students/{id}/status`
- `GET  /api/admin/workers` · `GET /api/admin/audit-logs`
- `PATCH /api/management/meetings/{sessionId}/link` (requires `SUPER_ADMIN` or `PERM_PUBLISH_MEETING_LINKS`)
- `POST /api/sessions` (enforces 60-min daily cap & overlap check) · `GET /api/sessions/mine` (enforces 15-min meeting link visibility gate)
- `POST /api/ai/chat` (returns 503 honestly until `JARVIS_AI_API_KEY` is configured)
