"use client";

import { useMemo, useState } from "react";
import { XCircle } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { usePlatform } from "@/context/PlatformContext";
import { formatTime12h, getSessionLinkVisibility } from "@/utils/scheduling";
import useAuth from "@/hooks/useAuth";

export default function AdminMeetingsPage() {
  const { workers, assignedWorkerBySession, assignWorkerToSession } = usePlatform();
  const {
    sessions,
    publishMeetingLinkLocal,
    rescheduleSessionLocal,
    cancelSessionLocal,
    showToast,
  } = useAuth();

  const [filter, setFilter] = useState("ALL");
  const [linkDrafts, setLinkDrafts] = useState({});
  const [providerDrafts, setProviderDrafts] = useState({});
  const [rescheduleDrafts, setRescheduleDrafts] = useState({});

  const filtered = useMemo(() => {
    if (filter === "MISSING") {
      return sessions.filter(
        (s) => !s.link_published && s.status !== "Cancelled" && s.status !== "Completed"
      );
    }
    if (filter === "UPCOMING") {
      return sessions.filter((s) => s.status !== "Cancelled" && s.status !== "Completed");
    }
    if (filter === "COMPLETED") return sessions.filter((s) => s.status === "Completed");
    return sessions;
  }, [sessions, filter]);

  const handlePublish = (ses) => {
    const url = (linkDrafts[ses.session_id] ?? ses.meeting_link ?? "").trim();
    const provider = providerDrafts[ses.session_id] || ses.meeting_provider || "Google Meet";
    if (!url || !/^https?:\/\//i.test(url)) {
      showToast("Provide a valid https:// Google Meet or Jitsi URL.", "error");
      return;
    }
    publishMeetingLinkLocal(ses.session_id, {
      meeting_link: url,
      meeting_provider: provider,
      link_published: true,
    });
    showToast(`Meeting link published for ${ses.session_id}. Visible to students 15 min prior.`);
  };

  return (
    <AdminShell
      title="Meeting Link Management"
      subtitle="Create, assign, publish, reschedule, or cancel official Google Meet / Jitsi links."
    >
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {[
          { id: "ALL", label: "All Meetings" },
          { id: "UPCOMING", label: "Upcoming" },
          { id: "MISSING", label: "Without Links" },
          { id: "COMPLETED", label: "Completed" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              filter === tab.id
                ? "bg-forest-600 text-white"
                : "border border-line bg-white text-ink-secondary hover:bg-paper-subtle"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.map((ses) => {
          const vis = getSessionLinkVisibility(ses);
          const assignedWorkerId = assignedWorkerBySession[ses.session_id] || "";
          return (
            <article key={ses.session_id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-forest-700">{ses.session_id}</span>
                    <span className="font-mono text-ink-muted">Barter #SB-{ses.barter_id}</span>
                    <span className="rounded-full border border-line-strong bg-paper-subtle px-2 py-0.5 text-[10px] font-semibold">
                      {vis.effectiveStatus}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-ink">
                    {ses.student_a_name} ↔ {ses.student_b_name}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-terra-700">Teacher:</strong> {ses.teacher_name || ses.student_a_name} ·{" "}
                    <strong className="text-ink">Learner:</strong> {ses.learner_name || ses.student_b_name} ·{" "}
                    {ses.skill_exchanged}
                  </p>
                  <p className="text-ink-muted">
                    {ses.date} · {formatTime12h(ses.start_time)} – {formatTime12h(ses.end_time)} ({ses.duration_minutes} min)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    className="input w-auto py-1.5 text-xs"
                    value={assignedWorkerId}
                    onChange={(e) => {
                      assignWorkerToSession(ses.session_id, e.target.value);
                      showToast(`Assigned ${e.target.value} to ${ses.session_id}.`);
                    }}
                    aria-label="Assign worker"
                  >
                    <option value="">Unassigned</option>
                    {workers
                      .filter((w) => w.status === "ACTIVE")
                      .map((w) => (
                        <option key={w.worker_id} value={w.worker_id}>
                          {w.worker_id} · {w.full_name}
                        </option>
                      ))}
                  </select>
                  {ses.status !== "Cancelled" && ses.status !== "Completed" && (
                    <button
                      type="button"
                      onClick={() => {
                        cancelSessionLocal(ses.session_id);
                        showToast(`Meeting ${ses.session_id} cancelled.`, "info");
                      }}
                      className="btn-danger px-3 py-1.5 text-xs"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              {ses.status !== "Cancelled" && ses.status !== "Completed" && (
                <>
                  <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-12">
                    <div className="sm:col-span-3">
                      <label className="label">Provider</label>
                      <select
                        className="input py-1.5 text-xs"
                        value={providerDrafts[ses.session_id] || ses.meeting_provider || "Google Meet"}
                        onChange={(e) =>
                          setProviderDrafts((p) => ({ ...p, [ses.session_id]: e.target.value }))
                        }
                      >
                        <option value="Google Meet">Google Meet</option>
                        <option value="Jitsi Meet">Jitsi Meet</option>
                      </select>
                    </div>
                    <div className="sm:col-span-6">
                      <label className="label">Meeting Link (hidden from students until 15 min prior)</label>
                      <input
                        type="url"
                        className="input py-1.5 font-mono text-xs"
                        value={linkDrafts[ses.session_id] ?? ses.meeting_link ?? ""}
                        onChange={(e) =>
                          setLinkDrafts((p) => ({ ...p, [ses.session_id]: e.target.value }))
                        }
                      />
                    </div>
                    <div className="flex items-end sm:col-span-3">
                      <button
                        type="button"
                        onClick={() => handlePublish(ses)}
                        className="btn-primary w-full py-1.5 text-xs"
                      >
                        {ses.link_published ? "Update & Publish" : "Publish Link"}
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-3 border-t border-line/70 pt-3 sm:grid-cols-12">
                    <div className="sm:col-span-3">
                      <label className="label">Reschedule Date</label>
                      <input
                        type="date"
                        className="input py-1.5 text-xs"
                        value={rescheduleDrafts[ses.session_id]?.date ?? ses.date}
                        onChange={(e) =>
                          setRescheduleDrafts((p) => ({
                            ...p,
                            [ses.session_id]: { ...(p[ses.session_id] || {}), date: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="label">Start Time</label>
                      <input
                        type="time"
                        className="input py-1.5 text-xs"
                        value={rescheduleDrafts[ses.session_id]?.start_time ?? ses.start_time}
                        onChange={(e) =>
                          setRescheduleDrafts((p) => ({
                            ...p,
                            [ses.session_id]: { ...(p[ses.session_id] || {}), start_time: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="label">Duration (max 60)</label>
                      <select
                        className="input py-1.5 text-xs"
                        value={rescheduleDrafts[ses.session_id]?.duration_minutes ?? ses.duration_minutes}
                        onChange={(e) =>
                          setRescheduleDrafts((p) => ({
                            ...p,
                            [ses.session_id]: {
                              ...(p[ses.session_id] || {}),
                              duration_minutes: Number(e.target.value),
                            },
                          }))
                        }
                      >
                        {[15, 30, 45, 60].map((m) => (
                          <option key={m} value={m}>
                            {m} min
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-end sm:col-span-3">
                      <button
                        type="button"
                        onClick={() => {
                          const d = rescheduleDrafts[ses.session_id] || {};
                          rescheduleSessionLocal(ses.session_id, {
                            date: d.date || ses.date,
                            start_time: d.start_time || ses.start_time,
                            duration_minutes: d.duration_minutes || ses.duration_minutes,
                          });
                          showToast(`Session ${ses.session_id} rescheduled.`);
                        }}
                        className="btn-secondary w-full py-1.5 text-xs"
                      >
                        Reschedule
                      </button>
                    </div>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>
    </AdminShell>
  );
}
