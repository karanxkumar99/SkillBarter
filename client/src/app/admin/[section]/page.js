"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Bell, CheckCircle2, Loader2, Plus, RefreshCw, XCircle, Zap } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import JarvisLogo from "@/components/ai/JarvisLogo";
import ProfilePhotoUploader from "@/components/ui/ProfilePhotoUploader";
import api from "@/services/api";
import {
  BarChartCard,
  HorizontalBarList,
  LineAreaChart,
} from "@/components/admin/MiniCharts";
import { usePlatform } from "@/context/PlatformContext";
import { MOCK_ANALYTICS_SERIES } from "@/services/platformData";
import { CERTIFICATE_STATUSES, formatTime12h, WEEK_DAYS } from "@/utils/scheduling";
import useAuth from "@/hooks/useAuth";

export default function AdminSectionPage() {
  const { section } = useParams();
  const {
    adminUser,
    adminToken,
    categories,
    addCategory,
    complaints,
    staffCertificates,
    updateComplaintStatus,
    updateCertificateStatusStaff,
    auditLogs,
    updateAdminPhoto,
  } = usePlatform();
  const {
    barters,
    sessions,
    certificates,
    transactions,
    availabilityByUser,
    learningPlansByBarter,
    updateCertificateStatusLocal,
    addNotification,
    showToast,
  } = useAuth();

  const [newCategory, setNewCategory] = useState("");
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastBody, setBroadcastBody] = useState("");

  const [jarvisInfo, setJarvisInfo] = useState(null);
  const [jarvisLoading, setJarvisLoading] = useState(false);
  const [jarvisError, setJarvisError] = useState("");
  const [jarvisTesting, setJarvisTesting] = useState(false);
  const [jarvisTestResult, setJarvisTestResult] = useState(null);

  const loadJarvisStatus = useCallback(async () => {
    if (!adminToken) return;
    setJarvisLoading(true);
    setJarvisError("");
    try {
      const data = await api.admin.jarvisStatus(adminToken);
      setJarvisInfo(data);
    } catch (err) {
      setJarvisError(err.message || "Could not load JARVIS status from backend.");
    } finally {
      setJarvisLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    if (section === "jarvis") {
      loadJarvisStatus();
    }
  }, [section, loadJarvisStatus]);

  const handleTestJarvis = async () => {
    if (!adminToken || jarvisTesting) return;
    setJarvisTesting(true);
    setJarvisTestResult(null);
    try {
      const res = await api.admin.jarvisTest(adminToken);
      setJarvisTestResult({ ok: true, ...res });
      showToast(`Gemini connection verified (${res.latency_ms} ms).`);
      loadJarvisStatus();
    } catch (err) {
      setJarvisTestResult({ ok: false, message: err.message || "Connection test failed." });
      showToast(err.message || "Gemini test failed.", "error");
    } finally {
      setJarvisTesting(false);
    }
  };

  if (section === "skills") {
    return (
      <AdminShell title="Skill Management" subtitle="Manage skill categories and platform catalog.">
        <div className="card p-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span key={cat} className="rounded-full border border-forest-200 bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-800">
                {cat}
              </span>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newCategory.trim()) return;
              addCategory(newCategory.trim());
              setNewCategory("");
              showToast("Category added to preview catalog.");
            }}
            className="flex max-w-sm gap-2"
          >
            <input type="text" className="input py-2 text-xs" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} aria-label="New skill category" />
            <button type="submit" className="btn-primary py-2 text-xs">
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>
        </div>
      </AdminShell>
    );
  }

  if (section === "barters") {
    return (
      <AdminShell title="Barter Management" subtitle="Monitor all student barter requests and statuses.">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line bg-paper-subtle/70 text-[11px] font-semibold uppercase text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Barter ID</th>
                  <th className="px-5 py-3">Partner</th>
                  <th className="px-5 py-3">Exchange</th>
                  <th className="px-5 py-3">Mode</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {barters.map((b) => (
                  <tr key={b.barter_id}>
                    <td className="px-5 py-3 font-mono text-xs text-forest-700">#SB-{b.barter_id}</td>
                    <td className="px-5 py-3 font-medium text-ink">{b.partner_name}</td>
                    <td className="px-5 py-3 text-xs text-ink-secondary">{b.offered_skill} ↔ {b.requested_skill}</td>
                    <td className="px-5 py-3 text-xs text-ink-muted">{b.barter_mode}</td>
                    <td className="px-5 py-3 text-xs font-semibold text-ink">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </AdminShell>
    );
  }

  if (section === "availability") {
    return (
      <AdminShell title="Availability Management" subtitle="Review weekly time slots submitted by students.">
        <div className="space-y-4">
          {Object.entries(availabilityByUser).map(([userId, days]) => (
            <div key={userId} className="card p-5">
              <h3 className="font-mono text-xs font-bold text-forest-700">Student User ID #{userId}</h3>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {WEEK_DAYS.map((day) => (
                  <div key={day} className="rounded-lg border border-line bg-paper/60 p-2.5 text-xs">
                    <p className="font-semibold text-ink">{day}</p>
                    <p className="mt-0.5 text-ink-secondary">
                      {(days[day] || []).length === 0
                        ? "Unavailable"
                        : days[day].map((s) => `${formatTime12h(s.from)}–${formatTime12h(s.to)}`).join(", ")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </AdminShell>
    );
  }

  if (section === "schedules") {
    return (
      <AdminShell title="Learning Schedule Management" subtitle="Track mutually approved weekly exchange plans.">
        <div className="space-y-4">
          {Object.entries(learningPlansByBarter).map(([barterId, plan]) => (
            <div key={barterId} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-mono text-sm font-bold text-forest-700">Barter #SB-{barterId}</h3>
                <span className="rounded-full border border-forest-200 bg-forest-50 px-3 py-0.5 text-xs font-semibold text-forest-800">
                  {plan.workflow_status}
                </span>
              </div>
              <p className="mt-2 text-xs text-ink-secondary">
                Student A Approved: <strong>{plan.student_a_approved ? "Yes" : "No"}</strong> · Student B Approved:{" "}
                <strong>{plan.student_b_approved ? "Yes" : "No"}</strong>
              </p>
            </div>
          ))}
        </div>
      </AdminShell>
    );
  }

  if (section === "sessions") {
    return (
      <AdminShell title="Session Management" subtitle="All scheduled, active, completed, and cancelled learning sessions.">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-line bg-paper-subtle/70 uppercase text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Session ID</th>
                  <th className="px-5 py-3">Participants</th>
                  <th className="px-5 py-3">Date &amp; Time</th>
                  <th className="px-5 py-3">Duration</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sessions.map((s) => (
                  <tr key={s.session_id}>
                    <td className="px-5 py-3 font-mono font-semibold text-forest-700">{s.session_id}</td>
                    <td className="px-5 py-3 text-ink">{s.student_a_name} ↔ {s.student_b_name}</td>
                    <td className="px-5 py-3 text-ink-secondary">{s.date} · {formatTime12h(s.start_time)}–{formatTime12h(s.end_time)}</td>
                    <td className="px-5 py-3 font-mono">{s.duration_minutes} min</td>
                    <td className="px-5 py-3 font-semibold">{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </AdminShell>
    );
  }

  if (section === "credits") {
    return (
      <AdminShell title="Skill Credit Management" subtitle="Read-only preview of ledger transactions (credits update only via backend).">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-line bg-paper-subtle/70 uppercase text-ink-muted">
                <tr>
                  <th className="px-5 py-3">ID</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="px-5 py-3 font-mono text-ink-muted">{t.id}</td>
                    <td className="px-5 py-3 font-medium text-ink">{t.title}</td>
                    <td className="px-5 py-3">{t.type}</td>
                    <td className={`px-5 py-3 font-mono font-bold ${t.amount > 0 ? "text-forest-700" : "text-terra-700"}`}>
                      {t.amount > 0 ? `+${t.amount}` : t.amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </AdminShell>
    );
  }

  if (section === "certificates") {
    return (
      <AdminShell title="Certificate Management" subtitle="Review eligibility and approve official digital certificates.">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-line bg-paper-subtle/70 text-[11px] uppercase text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Certificate ID</th>
                  <th className="px-5 py-3">Student &amp; Skill</th>
                  <th className="px-5 py-3">Mentor</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(staffCertificates.length > 0 ? staffCertificates.map((c) => ({
                  certificate_id: c.certificateCode,
                  student_name: `Student #${c.studentId}`,
                  skill_name: c.skillName,
                  mentor_name: `Mentor #${c.mentorId}`,
                  status: c.status,
                })) : certificates).map((cert) => (
                  <tr key={cert.certificate_id}>
                    <td className="px-5 py-3 font-mono text-xs text-ink">{cert.certificate_id}</td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink">{cert.student_name}</p>
                      <p className="text-xs text-ink-muted">{cert.skill_name}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-ink-secondary">{cert.mentor_name}</td>
                    <td className="px-5 py-3">
                      <select
                        className="input py-1.5 text-xs"
                        value={cert.status}
                        onChange={async (e) => {
                          try {
                            await updateCertificateStatusStaff(cert.certificate_id, e.target.value);
                            updateCertificateStatusLocal(cert.certificate_id, e.target.value);
                            showToast(`Updated ${cert.certificate_id} to ${e.target.value}.`);
                          } catch (err) {
                            showToast(err.message || "Failed to update certificate.", "error");
                          }
                        }}
                      >
                        {CERTIFICATE_STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </AdminShell>
    );
  }

  if (section === "complaints") {
    return (
      <AdminShell title="Complaint Management" subtitle="Track student reports and worker resolutions.">
        <div className="card divide-y divide-line">
          {complaints.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <p className="text-sm font-semibold text-ink">
                  <span className="mr-2 font-mono text-xs text-ink-muted">{c.id}</span>
                  {c.subject}
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {c.student_name} · {c.category} · Priority: {c.priority} · Assigned: {c.assigned_worker_id}
                </p>
              </div>
              <select
                className="input w-auto py-1.5 text-xs"
                value={c.status}
                onChange={(e) => {
                  updateComplaintStatus(c.id, e.target.value);
                  showToast(`${c.id} marked ${e.target.value}.`);
                }}
              >
                <option value="PENDING">PENDING</option>
                <option value="IN_REVIEW">IN_REVIEW</option>
                <option value="RESOLVED">RESOLVED</option>
              </select>
            </div>
          ))}
        </div>
      </AdminShell>
    );
  }

  if (section === "notifications") {
    return (
      <AdminShell title="Notification Management" subtitle="Broadcast platform announcements to student & worker feeds.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!broadcastTitle.trim() || !broadcastBody.trim()) return;
            addNotification({ type: "ADMIN_BROADCAST", title: broadcastTitle.trim(), body: broadcastBody.trim(), href: "/notifications" });
            setBroadcastTitle("");
            setBroadcastBody("");
            showToast("Notification broadcast added to preview feed.");
          }}
          className="card max-w-xl space-y-4 p-6"
        >
          <div>
            <label className="label">Title</label>
            <input type="text" className="input" value={broadcastTitle} onChange={(e) => setBroadcastTitle(e.target.value)} />
          </div>
          <div>
            <label className="label">Message</label>
            <textarea rows={3} className="input resize-none" value={broadcastBody} onChange={(e) => setBroadcastBody(e.target.value)} />
          </div>
          <button type="submit" className="btn-primary">
            <Bell className="h-4 w-4" /> Send Broadcast
          </button>
        </form>
      </AdminShell>
    );
  }

  if (section === "analytics") {
    return (
      <AdminShell title="Analytics & Reports" subtitle="Sample growth and exchange analytics (MySQL aggregates connect in Phase 14).">
        <div className="grid gap-5 lg:grid-cols-3">
          <LineAreaChart title="Registration Growth" data={MOCK_ANALYTICS_SERIES.registrations} />
          <BarChartCard title="Barter Activity" data={MOCK_ANALYTICS_SERIES.barterActivity} />
          <HorizontalBarList title="Skill Popularity" data={MOCK_ANALYTICS_SERIES.skillPopularity} />
        </div>
      </AdminShell>
    );
  }

  if (section === "jarvis") {
    const featureEntries = Object.entries(jarvisInfo?.feature_breakdown || {});
    return (
      <AdminShell
        title="JARVIS Management"
        subtitle="Google Gemini configuration, usage telemetry, rate limits & live connection diagnostics."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadJarvisStatus}
              disabled={jarvisLoading || !adminToken}
              className="btn-secondary py-2 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${jarvisLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleTestJarvis}
              disabled={jarvisTesting || !adminToken}
              className="btn-primary py-2 text-xs"
            >
              {jarvisTesting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Zap className="h-3.5 w-3.5" />
              )}
              Test Gemini Connection
            </button>
          </div>
        }
      >
        <div className="space-y-5">
          {!adminToken && (
            <div className="card border-ochre-200 bg-ochre-50/70 p-4 text-xs text-ochre-700">
              Sign in with a live Super Admin backend session to inspect real Gemini status and MySQL usage metrics.
            </div>
          )}

          {jarvisError && (
            <div className="card border-brick-100 bg-brick-50 p-4 text-xs text-brick-700">
              {jarvisError}
            </div>
          )}

          {jarvisTestResult && (
            <div
              className={`card flex items-start gap-2.5 p-4 text-xs ${
                jarvisTestResult.ok
                  ? "border-forest-200 bg-forest-50 text-forest-800"
                  : "border-brick-100 bg-brick-50 text-brick-700"
              }`}
            >
              {jarvisTestResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <div>
                {jarvisTestResult.ok ? (
                  <>
                    <p className="font-semibold">
                      Connection verified · {jarvisTestResult.model} · {jarvisTestResult.latency_ms} ms
                    </p>
                    <p className="mt-0.5 opacity-90">
                      Reply: {jarvisTestResult.reply}
                    </p>
                  </>
                ) : (
                  <p className="font-medium">{jarvisTestResult.message}</p>
                )}
              </div>
            </div>
          )}

          {/* Provider Status Card */}
          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <JarvisLogo size="md" />
                <div>
                  <h2 className="text-base font-bold text-ink">
                    JARVIS – Your Personal AI Skill Assistant
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Provider: {jarvisInfo?.provider || "Google Gemini"} · Endpoints:{" "}
                    <code className="font-mono">/api/ai/chat</code>,{" "}
                    <code className="font-mono">/roadmap</code>,{" "}
                    <code className="font-mono">/assessment</code>,{" "}
                    <code className="font-mono">/career-guidance</code>
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  jarvisInfo?.configured
                    ? "border-forest-200 bg-forest-50 text-forest-800"
                    : "border-ochre-200 bg-ochre-50 text-ochre-700"
                }`}
              >
                {jarvisLoading
                  ? "Checking…"
                  : jarvisInfo?.configured
                    ? "API Key Configured"
                    : "API Key Not Configured"}
              </span>
            </div>

            <dl className="mt-5 grid gap-4 border-t border-line pt-5 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-ink-muted">Active Model</dt>
                <dd className="mt-1 font-mono font-semibold text-ink">
                  {jarvisInfo?.model || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Rate Limit (Per Minute)</dt>
                <dd className="mt-1 font-mono font-semibold text-ink">
                  {jarvisInfo?.rate_limit_per_minute ?? "—"} req/min
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Rate Limit (Per Day)</dt>
                <dd className="mt-1 font-mono font-semibold text-ink">
                  {jarvisInfo?.rate_limit_per_day ?? "—"} prompts/day
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Timeout / Max Tokens</dt>
                <dd className="mt-1 font-mono font-semibold text-ink">
                  {jarvisInfo ? `${jarvisInfo.timeout_seconds}s · ${jarvisInfo.max_output_tokens} tok` : "—"}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-[11px] text-ink-muted">
              Credentials are stored strictly in backend environment variables (<code className="font-mono">JARVIS_AI_API_KEY</code>) and are never exposed in API responses or the frontend bundle.
            </p>
          </div>

          {/* Usage Metrics */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total Threads", value: jarvisInfo?.total_threads ?? 0 },
              { label: "Total Prompts", value: jarvisInfo?.total_user_prompts ?? 0 },
              { label: "Prompts Today (UTC)", value: jarvisInfo?.prompts_today ?? 0 },
              { label: "Unique Students", value: jarvisInfo?.unique_users ?? 0 },
              { label: "AI Replies", value: jarvisInfo?.total_ai_replies ?? 0 },
              { label: "Failed Requests", value: jarvisInfo?.failed_requests ?? 0 },
              { label: "Prompt Tokens", value: jarvisInfo?.total_prompt_tokens ?? 0 },
              { label: "Completion Tokens", value: jarvisInfo?.total_completion_tokens ?? 0 },
            ].map((stat) => (
              <div key={stat.label} className="card p-4">
                <p className="text-xs text-ink-muted">{stat.label}</p>
                <p className="mt-1 font-mono text-2xl font-bold text-ink">{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Feature Breakdown + Recent Prompt Activity */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="card p-5 lg:col-span-4">
              <h3 className="text-sm font-semibold text-ink">Usage by Feature</h3>
              {featureEntries.length === 0 ? (
                <p className="mt-4 text-xs text-ink-muted">No prompts recorded yet.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {featureEntries.map(([feat, count]) => {
                    const max = Math.max(...featureEntries.map(([, c]) => c), 1);
                    return (
                      <div key={feat}>
                        <div className="flex justify-between text-xs">
                          <span className="font-mono text-ink-secondary">{feat}</span>
                          <span className="font-semibold text-ink">{count}</span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper-subtle">
                          <div
                            className="h-full rounded-full bg-forest-600"
                            style={{ width: `${Math.max(8, (count / max) * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card overflow-hidden lg:col-span-8">
              <div className="border-b border-line px-5 py-3.5">
                <h3 className="text-sm font-semibold text-ink">Recent JARVIS Activity</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="border-b border-line bg-paper-subtle/70 uppercase text-ink-muted">
                    <tr>
                      <th className="px-4 py-2.5">Student</th>
                      <th className="px-4 py-2.5">Feature</th>
                      <th className="px-4 py-2.5">Prompt Preview</th>
                      <th className="px-4 py-2.5">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(jarvisInfo?.recent_activity || []).length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-ink-muted">
                          No JARVIS prompts have been recorded in MySQL yet.
                        </td>
                      </tr>
                    ) : (
                      jarvisInfo.recent_activity.map((row) => (
                        <tr key={row.id}>
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-ink">{row.user_name}</p>
                            <p className="font-mono text-[10px] text-ink-muted">{row.account_code}</p>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-forest-700">
                            {row.feature_type}
                          </td>
                          <td className="px-4 py-2.5 max-w-[260px] truncate text-ink-secondary">
                            {row.prompt_preview}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[10px] text-ink-muted">
                            {new Date(row.created_at).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </AdminShell>
    );
  }

  if (section === "profile") {
    return (
      <AdminShell title="Admin Profile" subtitle="Manage your Super Admin profile photo and account info.">
        <div className="card max-w-2xl space-y-6 p-6">
          <ProfilePhotoUploader
            name={adminUser?.full_name || "Admin"}
            currentPhotoUrl={adminUser?.avatar_url}
            onSavePhoto={async (dataUrl, file) => {
              if (adminToken) {
                const res = await api.profile.uploadPhoto(file, adminToken);
                updateAdminPhoto(res.avatar_url);
              } else {
                updateAdminPhoto(dataUrl);
              }
            }}
            onRemovePhoto={async () => {
              if (adminToken) await api.profile.removePhoto(adminToken);
              updateAdminPhoto(null);
            }}
          />
          <dl className="grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-ink-muted">Admin ID</dt><dd className="font-mono font-semibold text-ink">{adminUser?.admin_id}</dd></div>
            <div><dt className="text-xs text-ink-muted">Role</dt><dd className="font-semibold text-forest-700">{adminUser?.role}</dd></div>
            <div><dt className="text-xs text-ink-muted">Full Name</dt><dd className="text-ink">{adminUser?.full_name}</dd></div>
            <div><dt className="text-xs text-ink-muted">Email</dt><dd className="text-ink">{adminUser?.email}</dd></div>
          </dl>
        </div>
      </AdminShell>
    );
  }

  if (section === "settings") {
    return (
      <AdminShell title="Admin Settings" subtitle="Platform defaults enforced across frontend & backend.">
        <div className="card max-w-2xl divide-y divide-line p-6 text-sm">
          <div className="flex justify-between py-3"><span>Starting Skill Credits (verified students)</span><strong className="font-mono">2</strong></div>
          <div className="flex justify-between py-3"><span>Max Daily Learning Participation</span><strong className="font-mono">60 min / student</strong></div>
          <div className="flex justify-between py-3"><span>Meeting Link Unlock Window</span><strong className="font-mono">15 min before start</strong></div>
          <div className="flex justify-between py-3"><span>Primary Database</span><strong className="font-mono">MySQL 8.x (skillbarter_db)</strong></div>
        </div>
      </AdminShell>
    );
  }

  // Default: audit-logs
  return (
    <AdminShell title="Audit Logs" subtitle="Chronological record of admin and worker actions.">
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-line bg-paper-subtle/70 uppercase text-ink-muted">
              <tr>
                <th className="px-5 py-3">Log ID</th>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-5 py-3 font-mono text-ink-muted">{log.id}</td>
                  <td className="px-5 py-3 font-mono font-semibold text-forest-700">{log.actor}</td>
                  <td className="px-5 py-3 text-ink">{log.action}</td>
                  <td className="px-5 py-3">{log.category}</td>
                  <td className="px-5 py-3 font-mono text-ink-muted">{log.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
