/**
 * Centralized API integration client for the Student Skill-Barter Platform.
 * Aligns strictly with the MySQL Blueprint REST endpoints.
 *
 * IMPORTANT: Never returns fake successful responses when the backend is unavailable.
 * Errors throw an ApiError instance containing `status`, `code`, and `message`.
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/+$/, "");
const TOKEN_STORAGE_KEY = "skillbarter_auth_token";

export const isPreviewModeEnabled = () =>
  process.env.NEXT_PUBLIC_ENABLE_PREVIEW_MODE !== "false";

export const isApiConfigured = () => Boolean(API_BASE_URL);

/**
 * Resolves relative backend media paths (e.g. "/api/users/photos/u3-xxx.png")
 * against NEXT_PUBLIC_API_BASE_URL while leaving data:/http(s): URLs untouched.
 */
export function resolveMediaUrl(url) {
  if (!url) return null;
  if (/^(data:|blob:|https?:\/\/)/i.test(url)) return url;
  if (!API_BASE_URL) return url;
  return `${API_BASE_URL}${url.startsWith("/") ? url : `/${url}`}`;
}

export class ApiError extends Error {
  constructor(message, { status = 0, code = "UNKNOWN_ERROR", details = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const tokenStorage = {
  get() {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    if (typeof window === "undefined") return;
    try {
      if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage quota / privacy errors
    }
  },
  clear() {
    this.set(null);
  },
};

let unauthorizedHandler = null;
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

async function request(
  path,
  { method = "GET", body, params, auth = true, tokenOverride = null, isFormData = false, signal } = {}
) {
  if (!API_BASE_URL) {
    throw new ApiError(
      "Backend API URL is not configured (set NEXT_PUBLIC_API_BASE_URL in .env.local).",
      { status: 0, code: "API_NOT_CONFIGURED" }
    );
  }

  let url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (params && typeof params === "object") {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "" && value !== "ALL") {
        search.append(key, String(value));
      }
    });
    const qs = search.toString();
    if (qs) url += `?${qs}`;
  }

  const headers = { Accept: "application/json" };
  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }
  if (auth) {
    const token = tokenOverride || tokenStorage.get();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    throw new ApiError(
      "Unable to reach the backend server. Ensure the Express API is running and CORS is enabled.",
      { status: 0, code: "NETWORK_ERROR", details: err?.message }
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && typeof unauthorizedHandler === "function") {
      unauthorizedHandler();
    }
    const message =
      (payload && typeof payload === "object" && (payload.message || payload.error)) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, {
      status: response.status,
      code: response.status === 401 ? "UNAUTHORIZED" : "HTTP_ERROR",
      details: payload,
    });
  }

  return payload;
}

/**
 * Blueprint REST API Endpoints
 * --------------------------------------------------
 * Core endpoints defined in the project blueprint PDF:
 *   POST  /api/auth/register
 *   POST  /api/auth/verify-otp
 *   POST  /api/skills/add
 *   GET   /api/matches/find
 *   POST  /api/barter/request
 *   PATCH /api/barter/:id/status
 *   POST  /api/barter/:id/complete
 */
export const api = {
  // === 1. Authentication ===
  auth: {
    register: (data) => request("/api/auth/register", { method: "POST", body: data, auth: false }),
    verifyOtp: (data) =>
      request("/api/auth/verify-otp", { method: "POST", body: data, auth: false }),
    // Planned companion endpoints (not yet in MVP PDF table)
    resendOtp: (data) =>
      request("/api/auth/resend-otp", { method: "POST", body: data, auth: false }),
    login: (data) => request("/api/auth/login", { method: "POST", body: data, auth: false }),
    adminLogin: (data) =>
      request("/api/auth/admin/login", { method: "POST", body: data, auth: false }),
    workerLogin: (data) =>
      request("/api/auth/worker/login", { method: "POST", body: data, auth: false }),
    forgotPassword: (data) =>
      request("/api/auth/forgot-password", { method: "POST", body: data, auth: false }),
    resetPassword: (data) =>
      request("/api/auth/reset-password", { method: "POST", body: data, auth: false }),
    changePassword: (data) => request("/api/auth/password", { method: "PATCH", body: data }),
  },

  // === 2. Skills (OFFER / NEED) ===
  skills: {
    add: (data) => request("/api/skills/add", { method: "POST", body: data }),
    // Planned companion endpoints
    list: () => request("/api/skills"),
    update: (skillId, data) => request(`/api/skills/${skillId}`, { method: "PATCH", body: data }),
    remove: (skillId) => request(`/api/skills/${skillId}`, { method: "DELETE" }),
  },

  // === 3. Smart Matchmaking ===
  matches: {
    find: (filters = {}) => request("/api/matches/find", { method: "GET", params: filters }),
  },

  // === 4. Barter Requests & Sessions ===
  barter: {
    createRequest: (data) => request("/api/barter/request", { method: "POST", body: data }),
    updateStatus: (barterId, data) =>
      request(`/api/barter/${barterId}/status`, { method: "PATCH", body: data }),
    complete: (barterId, data) =>
      request(`/api/barter/${barterId}/complete`, { method: "POST", body: data }),
    // Planned companion endpoints
    list: () => request("/api/barter"),
    getById: (barterId) => request(`/api/barter/${barterId}`),
    getMessages: (barterId) => request(`/api/barter/${barterId}/messages`),
  },

  // === 5. Profile, Photo Upload & Wallet ===
  profile: {
    me: () => request("/api/users/me"),
    getById: (userId) => request(`/api/users/${userId}`),
    update: (data) => request("/api/users/me", { method: "PATCH", body: data }),
    wallet: () => request("/api/wallet"),
    uploadPhoto: (file, tokenOverride = null) => {
      const formData = new FormData();
      formData.append("file", file);
      return request("/api/users/me/photo", {
        method: "POST",
        body: formData,
        isFormData: true,
        tokenOverride,
      });
    },
    removePhoto: (tokenOverride = null) =>
      request("/api/users/me/photo", { method: "DELETE", tokenOverride }),
  },

  // === 6. Certificates, Notifications & Complaints ===
  certificates: {
    list: () => request("/api/certificates"),
    listStaff: (tokenOverride = null) =>
      request("/api/management/certificates", { tokenOverride }),
    verify: (certificateId) =>
      request(`/api/certificates/verify/${encodeURIComponent(certificateId)}`, {
        method: "GET",
        auth: false,
      }),
  },

  notifications: {
    list: () => request("/api/notifications"),
    markRead: (id) => request(`/api/notifications/${id}/read`, { method: "PATCH" }),
    markAllRead: () => request("/api/notifications/read-all", { method: "PATCH" }),
    getPreferences: () => request("/api/notifications/preferences"),
    updatePreferences: (data) =>
      request("/api/notifications/preferences", { method: "PATCH", body: data }),
  },

  complaints: {
    create: (data) => request("/api/complaints", { method: "POST", body: data }),
    listStaff: (tokenOverride = null) =>
      request("/api/management/complaints", { tokenOverride }),
    updateStatus: (id, status, tokenOverride = null) =>
      request(`/api/management/complaints/${id}/status`, {
        method: "PATCH",
        body: { status },
        tokenOverride,
      }),
  },

  // === 7. JARVIS AI Assistant (Google Gemini backend) ===
  ai: {
    status: () => request("/api/ai/status"),
    listThreads: () => request("/api/ai/threads"),
    createThread: (data = {}) =>
      request("/api/ai/threads", { method: "POST", body: data }),
    getMessages: (threadId) => request(`/api/ai/threads/${threadId}/messages`),
    renameThread: (threadId, title) =>
      request(`/api/ai/threads/${threadId}`, { method: "PATCH", body: { title } }),
    deleteThread: (threadId) =>
      request(`/api/ai/threads/${threadId}`, { method: "DELETE" }),
    clearThreads: () => request("/api/ai/threads", { method: "DELETE" }),
    chat: (data) => request("/api/ai/chat", { method: "POST", body: data }),
    roadmap: (data) => request("/api/ai/roadmap", { method: "POST", body: data }),
    assessment: (data) => request("/api/ai/assessment", { method: "POST", body: data }),
    careerGuidance: (data) => request("/api/ai/career-guidance", { method: "POST", body: data }),
  },

  // === 8. Mutual Availability, Learning Plans & Session Scheduling (Planned endpoints) ===
  availability: {
    save: (data) => request("/api/availability", { method: "POST", body: data }),
    getByStudent: (studentId) => request(`/api/availability/${studentId}`),
    getCommonSlots: (barterId) => request(`/api/barter/${barterId}/common-slots`),
  },

  sessions: {
    list: () => request("/api/sessions"),
    schedule: (data) => request("/api/sessions", { method: "POST", body: data }),
    saveLearningPlan: (barterId, data) =>
      request(`/api/barter/${barterId}/learning-plan`, { method: "POST", body: data }),
    approveLearningPlan: (barterId, data) =>
      request(`/api/barter/${barterId}/learning-plan/approve`, { method: "PATCH", body: data }),
    getWeeklySchedule: (barterId) => request(`/api/barter/${barterId}/weekly-schedule`),
    generateWeeklySchedule: (barterId, data) =>
      request(`/api/barter/${barterId}/schedule`, { method: "POST", body: data }),
    reschedule: (sessionId, data) =>
      request(`/api/sessions/${sessionId}/reschedule`, { method: "PATCH", body: data }),
    cancel: (sessionId) =>
      request(`/api/sessions/${sessionId}/cancel`, { method: "PATCH" }),
  },

  // === 9. Admin & Worker Management (Protected by Spring Security RBAC) ===
  admin: {
    stats: () => request("/api/admin/dashboard/stats"),
    students: () => request("/api/admin/students"),
    setStudentStatus: (id, status) =>
      request(`/api/admin/students/${id}/status`, { method: "PATCH", body: { status } }),
    removeStudentPhoto: (id) =>
      request(`/api/admin/students/${id}/photo`, { method: "DELETE" }),
    workers: () => request("/api/admin/workers"),
    createWorker: (data) =>
      request("/api/admin/workers", { method: "POST", body: data }),
    updateWorker: (id, data) =>
      request(`/api/admin/workers/${id}`, { method: "PATCH", body: data }),
    auditLogs: () => request("/api/admin/audit-logs"),
    broadcast: (data) =>
      request("/api/admin/notifications/broadcast", { method: "POST", body: data }),
    listStaffSessions: (tokenOverride = null) =>
      request("/api/management/sessions", { tokenOverride }),
    assignWorkerToSession: (sessionId, workerId, tokenOverride = null) =>
      request(`/api/admin/sessions/${sessionId}/assign-worker`, {
        method: "PATCH",
        body: { worker_id: workerId || null },
        tokenOverride,
      }),
    publishMeetingLink: (sessionId, data, tokenOverride = null) =>
      request(`/api/management/meetings/${sessionId}/link`, {
        method: "PATCH",
        body: data,
        tokenOverride,
      }),
    approveCertificate: (certificateId, data, tokenOverride = null) =>
      request(`/api/admin/certificates/${encodeURIComponent(certificateId)}/status`, {
        method: "PATCH",
        body: data,
        tokenOverride,
      }),
    updateComplaintStatus: (id, status, tokenOverride = null) =>
      request(`/api/management/complaints/${id}/status`, {
        method: "PATCH",
        body: { status },
        tokenOverride,
      }),
    jarvisStatus: (tokenOverride = null) =>
      request("/api/admin/jarvis/status", { tokenOverride }),
    jarvisTest: (tokenOverride = null) =>
      request("/api/admin/jarvis/test", { method: "POST", tokenOverride }),
  },

  barterMessages: {
    list: (barterId) => request(`/api/barter/${barterId}/messages`),
    send: (barterId, messageText) =>
      request(`/api/barter/${barterId}/messages`, {
        method: "POST",
        body: { message_text: messageText },
      }),
  },
};

export default api;
