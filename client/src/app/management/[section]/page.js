"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import WorkerShell from "@/components/management/WorkerShell";
import ProfilePhotoUploader from "@/components/ui/ProfilePhotoUploader";
import api from "@/services/api";
import { usePlatform } from "@/context/PlatformContext";
import { CERTIFICATE_STATUSES, formatTime12h, getSessionLinkVisibility } from "@/utils/scheduling";
import useAuth from "@/hooks/useAuth";

export default function WorkerSectionPage() {
  const { section } = useParams();
  const {
    workerUser,
    workerToken,
    students,
    complaints,
    assignedWorkerBySession,
    updateComplaintStatus,
    updateWorkerPhoto,
  } = usePlatform();
  const {
    barters,
    sessions,
    certificates,
    notifications,
    publishMeetingLinkLocal,
    updateCertificateStatusLocal,
    showToast,
  } = useAuth();

  const [linkDrafts, setLinkDrafts] = useState({});
  const [providerDrafts, setProviderDrafts] = useState({});

  const perms = workerUser?.permissions || [];

  const deny = (label) => (
    <WorkerShell title={label} subtitle="Permission restricted">
      <div className="card p-8 text-center text-sm text-ink-secondary">
        Your Worker account does not have permission to access <strong>{label}</strong>. Contact Super Admin if needed.
      </div>
    </WorkerShell>
  );

  if (section === "students") {
    if (!perms.includes("VIEW_STUDENTS")) return deny("Assigned Students");
    return (
      <WorkerShell title="Assigned Students" subtitle="Permitted student profiles (read-only).">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-line bg-paper-subtle/70 uppercase text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Student ID</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">College</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {students.map((s) => (
                  <tr key={s.student_id}>
                    <td className="px-5 py-3 font-mono text-forest-700">{s.student_id}</td>
                    <td className="px-5 py-3 font-medium text-ink">{s.full_name}</td>
                    <td className="px-5 py-3 text-ink-secondary">{s.college_name}</td>
                    <td className="px-5 py-3 font-semibold">{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </WorkerShell>
    );
  }

  if (section === "barters") {
    if (!perms.includes("MANAGE_BARTERS")) return deny("Assigned Barters");
    return (
      <WorkerShell title="Assigned Barters" subtitle="Barter requests assigned to your queue.">
        <div className="card divide-y divide-line">
          {barters.map((b) => (
            <div key={b.barter_id} className="flex flex-wrap items-center justify-between gap-2 p-5 text-xs">
              <div>
                <p className="font-semibold text-ink">
                  <span className="mr-2 font-mono text-forest-700">#SB-{b.barter_id}</span>
                  {b.partner_name}
                </p>
                <p className="text-ink-secondary">{b.offered_skill} ↔ {b.requested_skill}</p>
              </div>
              <span className="rounded-full bg-paper-subtle px-2.5 py-0.5 font-semibold">{b.status}</span>
            </div>
          ))}
        </div>
      </WorkerShell>
    );
  }

  if (section === "schedules") {
    if (!perms.includes("VIEW_AVAILABILITY")) return deny("Availability & Schedules");
    return (
      <WorkerShell title="Availability & Schedules" subtitle="Mutually approved learning schedules.">
        <div className="card p-6 text-sm text-ink-secondary">
          Viewing {sessions.length} scheduled sessions across active barters. To update meeting links, open{" "}
          <strong>Meeting Links</strong>.
        </div>
      </WorkerShell>
    );
  }

  if (section === "meetings") {
    if (!perms.includes("PUBLISH_MEETING_LINKS")) return deny("Meeting Links");
    const mySessions = sessions.filter(
      (s) => assignedWorkerBySession[s.session_id] === workerUser?.worker_id || !assignedWorkerBySession[s.session_id]
    );
    return (
      <WorkerShell title="Meeting Links" subtitle="Publish official Google Meet / Jitsi links for assigned sessions.">
        <div className="space-y-4">
          {mySessions.map((ses) => {
            const vis = getSessionLinkVisibility(ses);
            return (
              <article key={ses.session_id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-forest-700">
                      {ses.session_id} · Barter #SB-{ses.barter_id}
                    </p>
                    <p className="text-sm font-semibold text-ink">
                      {ses.student_a_name} ↔ {ses.student_b_name}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {ses.date} · {formatTime12h(ses.start_time)}–{formatTime12h(ses.end_time)} ({ses.duration_minutes} min)
                    </p>
                  </div>
                  <span className="rounded-full border border-line bg-paper-subtle px-2.5 py-0.5 text-[11px] font-semibold">
                    {vis.effectiveStatus}
                  </span>
                </div>

                {ses.status !== "Cancelled" && ses.status !== "Completed" && (
                  <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-12">
                    <select
                      className="input py-1.5 text-xs sm:col-span-3"
                      value={providerDrafts[ses.session_id] || ses.meeting_provider || "Google Meet"}
                      onChange={(e) => setProviderDrafts((p) => ({ ...p, [ses.session_id]: e.target.value }))}
                    >
                      <option value="Google Meet">Google Meet</option>
                      <option value="Jitsi Meet">Jitsi Meet</option>
                    </select>
                    <input
                      type="url"
                      className="input py-1.5 font-mono text-xs sm:col-span-6"
                      value={linkDrafts[ses.session_id] ?? ses.meeting_link ?? ""}
                      onChange={(e) => setLinkDrafts((p) => ({ ...p, [ses.session_id]: e.target.value }))}
                      aria-label="Meeting URL"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const url = (linkDrafts[ses.session_id] ?? ses.meeting_link ?? "").trim();
                        if (!url || !/^https?:\/\//i.test(url)) {
                          showToast("Enter a valid https:// meeting URL.", "error");
                          return;
                        }
                        publishMeetingLinkLocal(ses.session_id, {
                          meeting_link: url,
                          meeting_provider: providerDrafts[ses.session_id] || ses.meeting_provider || "Google Meet",
                          link_published: true,
                        });
                        showToast(`Meeting link published for ${ses.session_id}.`);
                      }}
                      className="btn-primary py-1.5 text-xs sm:col-span-3"
                    >
                      {ses.link_published ? "Update Link" : "Publish Link"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </WorkerShell>
    );
  }

  if (section === "certificates") {
    if (!perms.includes("REVIEW_CERTIFICATES")) return deny("Certificates");
    return (
      <WorkerShell title="Certificate Review" subtitle="Review and transition assigned certificate requests.">
        <div className="card divide-y divide-line">
          {certificates.map((cert) => (
            <div key={cert.certificate_id} className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <p className="font-mono text-xs text-forest-700">{cert.certificate_id}</p>
                <p className="text-sm font-semibold text-ink">{cert.student_name} · {cert.skill_name}</p>
              </div>
              <select
                className="input w-auto py-1.5 text-xs"
                value={cert.status}
                onChange={(e) => {
                  updateCertificateStatusLocal(cert.certificate_id, e.target.value);
                  showToast(`Updated ${cert.certificate_id} to ${e.target.value}.`);
                }}
              >
                {CERTIFICATE_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </WorkerShell>
    );
  }

  if (section === "complaints") {
    if (!perms.includes("HANDLE_COMPLAINTS")) return deny("Complaints");
    return (
      <WorkerShell title="Assigned Complaints" subtitle="Resolve student support tickets.">
        <div className="card divide-y divide-line">
          {complaints.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <p className="text-sm font-semibold text-ink">{c.id} · {c.subject}</p>
                <p className="text-xs text-ink-secondary">{c.student_name} · {c.details}</p>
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
      </WorkerShell>
    );
  }

  if (section === "notifications") {
    return (
      <WorkerShell title="Notifications" subtitle="Recent task and platform updates.">
        <div className="card divide-y divide-line">
          {notifications.map((n) => (
            <div key={n.id} className="p-4 text-xs">
              <p className="font-semibold text-ink">{n.title}</p>
              <p className="text-ink-secondary">{n.body}</p>
              <p className="mt-0.5 text-ink-muted">{n.time}</p>
            </div>
          ))}
        </div>
      </WorkerShell>
    );
  }

  return (
    <WorkerShell title="My Profile" subtitle="Manage your Worker profile photo and assigned permissions.">
      <div className="card max-w-2xl space-y-6 p-6">
        <ProfilePhotoUploader
          name={workerUser?.full_name || "Worker"}
          currentPhotoUrl={workerUser?.avatar_url}
          onSavePhoto={async (dataUrl, file) => {
            if (workerToken) {
              const res = await api.profile.uploadPhoto(file, workerToken);
              updateWorkerPhoto(workerUser.worker_id, res.avatar_url);
            } else {
              updateWorkerPhoto(workerUser.worker_id, dataUrl);
            }
          }}
          onRemovePhoto={async () => {
            if (workerToken) await api.profile.removePhoto(workerToken);
            updateWorkerPhoto(workerUser.worker_id, null);
          }}
        />
        <dl className="grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-ink-muted">Worker ID</dt><dd className="font-mono font-semibold text-forest-700">{workerUser?.worker_id}</dd></div>
          <div><dt className="text-xs text-ink-muted">Department</dt><dd className="text-ink">{workerUser?.department}</dd></div>
        </dl>
      </div>
    </WorkerShell>
  );
}
