# SkillBarter — Frontend (`client`)

Next.js 14 (App Router) + React 18 + Tailwind CSS 3.4 frontend for the **SkillBarter** Student Skill-Barter Platform, integrated with the Spring Boot 3.4.5 + MySQL 8 backend (`../server`).

For full project overview, architecture, database setup, and security guidelines, see the root [README.md](../README.md).

## Visual Identity
- **Primary Brand:** Deep Forest Green (`#174D3A`) & Deep Green (`#103B2D`)
- **Secondary Green:** `#39745A`
- **Accent:** Muted Orange (`#D98B45`)
- **Canvas & Surfaces:** Warm Ivory (`#F8F6EF`), White cards (`#FFFFFF`), Border (`#E3E8E2`)
- **Text:** Charcoal (`#242B27`), Secondary (`#68736C`)
- **Typography:** Plus Jakarta Sans (headings), Inter (UI/body), JetBrains Mono (tabular figures, OTP, IDs)

## Getting Started

Make sure the Spring Boot backend (`../server`) is running on `http://localhost:8080` first.

```powershell
cd student-skill-barter/client
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (if port `3000` is occupied, Next.js serves on `http://localhost:3001`, which is allowed by the backend's default CORS origins).

## Environment Variables (`client/.env.local`)

| Variable | Example | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8080` | Spring Boot REST API base URL |
| `NEXT_PUBLIC_SOCKET_URL` | `http://localhost:8080` | Spring WebSocket / STOMP server URL for barter room chat |
| `NEXT_PUBLIC_JITSI_DOMAIN` | `meet.jit.si` | Jitsi Meet host for embedded learning sessions |
| `NEXT_PUBLIC_ENABLE_PREVIEW_MODE` | `false` | Keep `false` when connected to the Spring Boot backend (and in production); `true` is strictly for offline UI preview |

> **Security:** Never put API keys, JWT secrets, database passwords, or SMTP credentials in `client/.env.local` or any `NEXT_PUBLIC_*` variable.

## Routes & Sections

- **Public & Auth:** `/`, `/login`, `/register`, `/verify-otp`, `/forgot-password`, `/verify-certificate/[certificateId]`
- **Student Portal:** `/dashboard`, `/skills`, `/explore`, `/profile`, `/profile/[id]`, `/barters`, `/barters/[barterId]/schedule`, `/room/[id]`, `/messages`, `/notifications`, `/wallet`, `/certificates`, `/ai-assistant` (**JARVIS**), `/settings`
- **Super Admin Portal:** `/admin/login`, `/admin/dashboard`, `/admin/students`, `/admin/workers`, `/admin/meetings`, `/admin/[section]` (including `/admin/jarvis`)
- **Worker Management Portal:** `/management/login`, `/management/dashboard`, `/management/[section]`

## Backend Integration (`src/services/api.js`)

All REST requests are centralized in `src/services/api.js` using `NEXT_PUBLIC_API_BASE_URL` and Bearer JWT auth:
- **Auth & Profile:** `/api/auth/*`, `/api/users/me`, `/api/users/me/photo`, `/api/wallet`
- **Skills & Matching:** `/api/skills/*`, `/api/matches/find`
- **Barters, Availability & Scheduling:** `/api/barter/*`, `/api/availability/*`, `/api/sessions/*`
- **Certificates, Notifications & Complaints:** `/api/certificates/*`, `/api/notifications/*`, `/api/complaints`
- **JARVIS AI (Gemini via backend):** `/api/ai/status`, `/api/ai/threads/*`, `/api/ai/chat`, `/api/ai/roadmap`, `/api/ai/assessment`, `/api/ai/career-guidance`
- **Admin & Worker Management:** `/api/admin/*`, `/api/admin/jarvis/*`, `/api/management/*`

## Production Build

```powershell
cd student-skill-barter/client
npm run build
npm run start
```
