"use client";

import Link from "next/link";
import WorkerShell from "@/components/management/WorkerShell";
import { usePlatform } from "@/context/PlatformContext";
import { formatTime12h, getSessionLinkVisibility } from "@/utils/scheduling";
import useAuth from "@/hooks/useAuth";

export default function WorkerDashboardPage() {
  const { workerUser, assignedWorkerBySession, complaints } = usePlatform();
  const { sessions, barters, certificates, notifications } = useAuth();

  const mySessions = sessions.filter(
    (s) => assignedWorkerBySession[s.session_id] === workerUser?.worker_id
  );
  const pendingLinks = mySessions.filter(
    (s) => !s.link_published && s.status !== "Cancelled" && s.status !== "Completed"
  );
  const myComplaints = complaints.filter(
    (c) => c.assigned_worker_id === workerUser?.worker_id && c.status !== "RESOLVED"
  );

  const metrics = [
    { label: "Assigned Sessions", value: mySessions.length },
    { label: "Pending Meeting Links", value: pendingLinks.length },
    { label: "Active Barters", value: barters.filter((b) => b.status === "ACCEPTED").length },
    { label: "Pending Approvals", value: certificates.filter((c) => c.status !== "Verified & Approved").length },
    { label: "Open Complaints", value: myComplaints.length },
    { label: "Completed Tasks", value: workerUser?.completed_tasks ?? 0 },
  ];

  return (
    <WorkerShell
      title={`Welcome, ${workerUser?.full_name || "Worker"}`}
      subtitle={`${workerUser?.worker_id} · ${workerUser?.department}`}
    >
      <section className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {metrics.map((m) => (
          <div key={m.label} className="card px-4 py-3.5">
            <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
              {m.label}
            </p>
            <p className="mt-1.5 font-display text-xl font-bold text-ink tabular-nums">
              {m.value}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-6 grid gap-5 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Assigned Learning Sessions</h2>
            <Link href="/management/meetings" className="text-xs font-semibold text-forest-600 hover:underline">
              Manage Links
            </Link>
          </div>
          <div className="mt-4 divide-y divide-line">
            {mySessions.length === 0 ? (
              <p className="py-4 text-xs text-ink-muted">No sessions assigned yet.</p>
            ) : (
              mySessions.map((ses) => {
                const vis = getSessionLinkVisibility(ses);
                return (
                  <div key={ses.session_id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-ink">
                        <span className="mr-2 font-mono text-forest-700">{ses.session_id}</span>
                        {ses.student_a_name} ↔ {ses.student_b_name}
                      </p>
                      <p className="text-ink-muted">
                        {ses.date} · {formatTime12h(ses.start_time)}–{formatTime12h(ses.end_time)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        ses.link_published ? "bg-forest-50 text-forest-700" : "bg-ochre-50 text-ochre-700"
                      }`}
                    >
                      {vis.effectiveStatus}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="card p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-ink">Recent Notifications</h2>
          <ul className="mt-4 divide-y divide-line">
            {notifications.slice(0, 4).map((n) => (
              <li key={n.id} className="py-2.5 text-xs first:pt-0 last:pb-0">
                <p className="font-medium text-ink">{n.title}</p>
                <p className="text-ink-muted">{n.time}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </WorkerShell>
  );
}
