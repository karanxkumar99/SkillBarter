"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { isApiConfigured, isPreviewModeEnabled } from "@/services/api";
import {
  DEV_ADMIN_ACCOUNT,
  MOCK_ADMIN_STUDENTS,
  MOCK_AUDIT_LOGS,
  MOCK_COMPLAINTS,
  MOCK_WORKERS,
} from "@/services/platformData";
import { SKILL_CATEGORIES } from "@/utils/validators";

const PlatformContext = createContext(null);

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/+$/, "");
const ADMIN_SESSION_KEY = "skillbarter_admin_session";
const ADMIN_TOKEN_KEY = "skillbarter_admin_token";
const WORKER_SESSION_KEY = "skillbarter_worker_session";
const WORKER_TOKEN_KEY = "skillbarter_worker_token";

async function staffFetch(path, token, { method = "GET", body } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(payload?.message || payload?.error || `Request failed (${res.status})`);
  }
  return payload;
}

function normalizeStudent(u) {
  return {
    student_id: u.account_code || u.student_id || `STU-${u.user_id}`,
    user_id: u.user_id,
    full_name: u.full_name,
    college_email: u.college_email,
    college_name: u.college_name || "—",
    branch_year: u.branch_year || "—",
    is_verified: Boolean(u.is_verified),
    status: u.status || "ACTIVE",
    skill_credits: u.skill_credits ?? 0,
    trust_score: Number(u.trust_score ?? 5),
    registered_at: u.registered_at || (u.created_at ? String(u.created_at).slice(0, 10) : "—"),
    offered_skills: Array.isArray(u.offered_skills) ? u.offered_skills : [],
    needed_skills: Array.isArray(u.needed_skills) ? u.needed_skills : [],
    completed_barters: u.completed_barters ?? 0,
    avatar_url: u.avatar_url || null,
  };
}

function normalizeWorker(w) {
  return {
    worker_id: w.account_code || w.worker_id,
    user_id: w.user_id,
    full_name: w.full_name,
    email: w.college_email || w.email,
    department: w.department || "Operations",
    role: w.role || "WORKER",
    status: w.status || "ACTIVE",
    avatar_url: w.avatar_url || null,
    assigned_tasks: w.assigned_tasks ?? 0,
    completed_tasks: w.completed_tasks ?? 0,
    permissions: Array.isArray(w.permissions) ? w.permissions : ["VIEW_STUDENTS", "PUBLISH_MEETING_LINKS"],
    assigned_barter_ids: w.assigned_barter_ids || [],
    last_active: w.last_active || "Active",
  };
}

export function PlatformProvider({ children }) {
  const live = isApiConfigured();
  const preview = isPreviewModeEnabled();

  const [adminUser, setAdminUser] = useState(null);
  const [adminToken, setAdminToken] = useState(null);
  const [workerUser, setWorkerUser] = useState(null);
  const [workerToken, setWorkerToken] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [liveStats, setLiveStats] = useState(null);
  const [students, setStudents] = useState(preview ? MOCK_ADMIN_STUDENTS : []);
  const [workers, setWorkers] = useState(preview ? MOCK_WORKERS : []);
  const [complaints, setComplaints] = useState(preview ? MOCK_COMPLAINTS : []);
  const [auditLogs, setAuditLogs] = useState(preview ? MOCK_AUDIT_LOGS : []);
  const [categories, setCategories] = useState(SKILL_CATEGORIES);
  const [assignedWorkerBySession, setAssignedWorkerBySession] = useState({});

  const [staffSessions, setStaffSessions] = useState([]);
  const [staffCertificates, setStaffCertificates] = useState([]);

  const refreshAdminLiveData = useCallback(async (token) => {
    if (!API_BASE || !token) return;
    try {
      const [statsData, studentRows, workerRows, logs, sessionRows, complaintRows, certRows] =
        await Promise.all([
          staffFetch("/api/admin/dashboard/stats", token),
          staffFetch("/api/admin/students", token),
          staffFetch("/api/admin/workers", token),
          staffFetch("/api/admin/audit-logs", token).catch(() => []),
          staffFetch("/api/management/sessions", token).catch(() => []),
          staffFetch("/api/management/complaints", token).catch(() => []),
          staffFetch("/api/management/certificates", token).catch(() => []),
        ]);
      setLiveStats(statsData);
      setStudents(Array.isArray(studentRows) ? studentRows.map(normalizeStudent) : []);
      setWorkers(Array.isArray(workerRows) ? workerRows.map(normalizeWorker) : []);
      setStaffSessions(Array.isArray(sessionRows) ? sessionRows : []);
      setStaffCertificates(Array.isArray(certRows) ? certRows : []);
      setComplaints(
        Array.isArray(complaintRows)
          ? complaintRows.map((c) => ({
              id: c.id,
              complaint_code: c.complaintCode || c.id,
              student_name: `User #${c.reporterId ?? ""}`,
              subject: c.subject,
              category: c.category,
              priority: c.priority,
              status: c.status,
              assigned_worker_id: c.assignedWorkerId ?? "",
              details: c.details || "",
              created_at: c.createdAt,
            }))
          : []
      );
      setAuditLogs(
        Array.isArray(logs)
          ? logs.map((l) => ({
              id: l.id,
              actor: l.actor,
              action: l.action,
              category: l.category,
              timestamp: l.createdAt ? new Date(l.createdAt).toLocaleString() : "",
            }))
          : []
      );
    } catch {
      // Token may have expired
    }
  }, []);

  useEffect(() => {
    try {
      const savedAdmin = window.sessionStorage.getItem(ADMIN_SESSION_KEY);
      const savedAToken = window.sessionStorage.getItem(ADMIN_TOKEN_KEY);
      const savedWorker = window.sessionStorage.getItem(WORKER_SESSION_KEY);
      const savedWToken = window.sessionStorage.getItem(WORKER_TOKEN_KEY);
      if (savedAdmin) setAdminUser(JSON.parse(savedAdmin));
      if (savedAToken) {
        setAdminToken(savedAToken);
        if (live) refreshAdminLiveData(savedAToken);
      }
      if (savedWorker) setWorkerUser(JSON.parse(savedWorker));
      if (savedWToken) setWorkerToken(savedWToken);
    } catch {
      // Ignore storage errors
    } finally {
      setAuthReady(true);
    }
  }, [live, refreshAdminLiveData]);

  const logAudit = useCallback((actor, action, category = "System") => {
    const stamp = new Date().toLocaleString();
    setAuditLogs((prev) => [
      { id: `AUD-${Date.now()}`, actor, action, category, timestamp: stamp },
      ...prev,
    ]);
  }, []);

  const loginAdmin = useCallback(
    async (adminId, password) => {
      if (live) {
        try {
          const res = await staffFetch("/api/auth/admin/login", null, {
            method: "POST",
            body: { account_id: adminId.trim(), password },
          });
          const normalized = {
            ...res.user,
            admin_id: res.user.account_code,
            email: res.user.college_email,
          };
          setAdminUser(normalized);
          setAdminToken(res.token);
          window.sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(normalized));
          window.sessionStorage.setItem(ADMIN_TOKEN_KEY, res.token);
          await refreshAdminLiveData(res.token);
          return { ok: true, user: normalized };
        } catch (err) {
          return { ok: false, error: err.message };
        }
      }

      if (preview && process.env.NODE_ENV !== "production") {
        const previewAdminPass = process.env.NEXT_PUBLIC_PREVIEW_ADMIN_PASSWORD || "";
        if (
          previewAdminPass &&
          adminId.trim().toUpperCase() === DEV_ADMIN_ACCOUNT.admin_id &&
          password === previewAdminPass
        ) {
          setAdminUser(DEV_ADMIN_ACCOUNT);
          window.sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(DEV_ADMIN_ACCOUNT));
          return { ok: true, user: DEV_ADMIN_ACCOUNT };
        }
        if (!previewAdminPass) {
          return {
            ok: false,
            error: "Connect the backend API for admin sign-in (or set local preview credentials).",
          };
        }
      }
      return { ok: false, error: "Invalid Admin ID or password." };
    },
    [live, preview, refreshAdminLiveData]
  );

  const logoutAdmin = useCallback(() => {
    setAdminUser(null);
    setAdminToken(null);
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  }, []);

  const updateAdminPhoto = useCallback((avatarUrl) => {
    setAdminUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, avatar_url: avatarUrl };
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const loginWorker = useCallback(
    async (workerId, password) => {
      if (live) {
        try {
          const res = await staffFetch("/api/auth/worker/login", null, {
            method: "POST",
            body: { account_id: workerId.trim(), password },
          });
          const normalized = normalizeWorker(res.user);
          setWorkerUser(normalized);
          setWorkerToken(res.token);
          window.sessionStorage.setItem(WORKER_SESSION_KEY, JSON.stringify(normalized));
          window.sessionStorage.setItem(WORKER_TOKEN_KEY, res.token);
          return { ok: true, user: normalized };
        } catch (err) {
          return { ok: false, error: err.message };
        }
      }

      if (preview && process.env.NODE_ENV !== "production") {
        const previewWorkerPass = process.env.NEXT_PUBLIC_PREVIEW_WORKER_PASSWORD || "";
        if (!previewWorkerPass) {
          return {
            ok: false,
            error: "Connect the backend API for worker sign-in (or set local preview credentials).",
          };
        }
        const match = workers.find(
          (w) =>
            w.worker_id.toUpperCase() === workerId.trim().toUpperCase() &&
            password === previewWorkerPass
        );
        if (!match) return { ok: false, error: "Invalid Worker ID or password." };
        if (match.status !== "ACTIVE") {
          return { ok: false, error: "This worker account is deactivated." };
        }
        setWorkerUser(match);
        window.sessionStorage.setItem(WORKER_SESSION_KEY, JSON.stringify(match));
        return { ok: true, user: match };
      }
      return { ok: false, error: "Invalid Worker ID or password." };
    },
    [live, preview, workers]
  );

  const logoutWorker = useCallback(() => {
    setWorkerUser(null);
    setWorkerToken(null);
    window.sessionStorage.removeItem(WORKER_SESSION_KEY);
    window.sessionStorage.removeItem(WORKER_TOKEN_KEY);
  }, []);

  const updateWorkerPhoto = useCallback((workerId, avatarUrl) => {
    setWorkers((prev) =>
      prev.map((w) => (w.worker_id === workerId ? { ...w, avatar_url: avatarUrl } : w))
    );
    setWorkerUser((prev) => {
      if (!prev || prev.worker_id !== workerId) return prev;
      const next = { ...prev, avatar_url: avatarUrl };
      window.sessionStorage.setItem(WORKER_SESSION_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const setStudentStatus = useCallback(
    async (studentId, status) => {
      const target = students.find((s) => s.student_id === studentId);
      if (live && adminToken && target?.user_id) {
        await staffFetch(`/api/admin/students/${target.user_id}/status`, adminToken, {
          method: "PATCH",
          body: { status },
        });
        await refreshAdminLiveData(adminToken);
        return;
      }
      setStudents((prev) =>
        prev.map((s) => (s.student_id === studentId ? { ...s, status } : s))
      );
      logAudit(adminUser?.admin_id || "SUPER_ADMIN", `Set ${studentId} to ${status}`, "Accounts");
    },
    [adminToken, adminUser?.admin_id, live, logAudit, refreshAdminLiveData, students]
  );

  const removeStudentPhotoAdmin = useCallback(
    async (studentId) => {
      const target = students.find((s) => s.student_id === studentId);
      if (live && adminToken && target?.user_id) {
        await staffFetch(`/api/admin/students/${target.user_id}/photo`, adminToken, {
          method: "DELETE",
        });
        await refreshAdminLiveData(adminToken);
        return;
      }
      setStudents((prev) =>
        prev.map((s) => (s.student_id === studentId ? { ...s, avatar_url: null } : s))
      );
    },
    [adminToken, live, refreshAdminLiveData, students]
  );

  const createWorker = useCallback(
    async (payload) => {
      if (live && adminToken) {
        const created = await staffFetch("/api/admin/workers", adminToken, {
          method: "POST",
          body: payload,
        });
        await refreshAdminLiveData(adminToken);
        return normalizeWorker(created);
      }
      const workerId =
        payload.worker_id?.trim().toUpperCase() || `WRK-${Math.floor(110 + Math.random() * 880)}`;
      const created = {
        worker_id: workerId,
        full_name: payload.full_name,
        email: payload.email,
        department: payload.department || "Operations",
        role: "WORKER",
        status: "ACTIVE",
        avatar_url: null,
        assigned_tasks: 0,
        completed_tasks: 0,
        permissions: payload.permissions || ["VIEW_STUDENTS"],
        assigned_barter_ids: [],
        last_active: "Just created",
      };
      setWorkers((prev) => [created, ...prev]);
      return created;
    },
    [adminToken, live, refreshAdminLiveData]
  );

  const updateWorker = useCallback(
    async (workerId, updates) => {
      const target = workers.find((w) => w.worker_id === workerId);
      if (live && adminToken && target?.user_id) {
        await staffFetch(`/api/admin/workers/${target.user_id}`, adminToken, {
          method: "PATCH",
          body: updates,
        });
        await refreshAdminLiveData(adminToken);
        return;
      }
      setWorkers((prev) =>
        prev.map((w) => (w.worker_id === workerId ? { ...w, ...updates } : w))
      );
    },
    [adminToken, live, refreshAdminLiveData, workers]
  );

  const assignWorkerToSession = useCallback(
    async (sessionId, workerId) => {
      if (live && adminToken) {
        await staffFetch(`/api/admin/sessions/${sessionId}/assign-worker`, adminToken, {
          method: "PATCH",
          body: { worker_id: workerId || null },
        });
        await refreshAdminLiveData(adminToken);
        return;
      }
      setAssignedWorkerBySession((prev) => ({ ...prev, [sessionId]: workerId }));
    },
    [adminToken, live, refreshAdminLiveData]
  );

  const updateComplaintStatus = useCallback(
    async (complaintId, status) => {
      const token = adminToken || workerToken;
      if (live && token) {
        await staffFetch(`/api/management/complaints/${complaintId}/status`, token, {
          method: "PATCH",
          body: { status },
        });
        if (adminToken) await refreshAdminLiveData(adminToken);
        return;
      }
      setComplaints((prev) =>
        prev.map((c) => (c.id === complaintId ? { ...c, status } : c))
      );
    },
    [adminToken, live, refreshAdminLiveData, workerToken]
  );

  const updateCertificateStatusStaff = useCallback(
    async (certificateCode, status) => {
      const token = adminToken || workerToken;
      if (live && token) {
        await staffFetch(
          `/api/admin/certificates/${encodeURIComponent(certificateCode)}/status`,
          token,
          { method: "PATCH", body: { status } }
        );
        if (adminToken) await refreshAdminLiveData(adminToken);
        return;
      }
      setStaffCertificates((prev) =>
        prev.map((c) => (c.certificateCode === certificateCode ? { ...c, status } : c))
      );
    },
    [adminToken, live, refreshAdminLiveData, workerToken]
  );

  const addCategory = useCallback((name) => {
    setCategories((prev) => (prev.includes(name) ? prev : [...prev, name]));
  }, []);

  const value = useMemo(
    () => ({
      authReady,
      adminUser,
      adminToken,
      workerUser,
      workerToken,
      liveStats,
      staffSessions,
      staffCertificates,
      students,
      workers,
      complaints,
      auditLogs,
      categories,
      assignedWorkerBySession,
      refreshAdminLiveData,
      loginAdmin,
      logoutAdmin,
      updateAdminPhoto,
      loginWorker,
      logoutWorker,
      updateWorkerPhoto,
      setStudentStatus,
      removeStudentPhotoAdmin,
      createWorker,
      updateWorker,
      assignWorkerToSession,
      updateComplaintStatus,
      updateCertificateStatusStaff,
      addCategory,
      logAudit,
    }),
    [
      authReady,
      adminUser,
      adminToken,
      workerUser,
      workerToken,
      liveStats,
      staffSessions,
      staffCertificates,
      students,
      workers,
      complaints,
      auditLogs,
      categories,
      assignedWorkerBySession,
      refreshAdminLiveData,
      loginAdmin,
      logoutAdmin,
      updateAdminPhoto,
      loginWorker,
      logoutWorker,
      updateWorkerPhoto,
      setStudentStatus,
      removeStudentPhotoAdmin,
      createWorker,
      updateWorker,
      assignWorkerToSession,
      updateComplaintStatus,
      updateCertificateStatusStaff,
      addCategory,
      logAudit,
    ]
  );

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error("usePlatform must be used inside PlatformProvider");
  return ctx;
}
