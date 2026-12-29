"use client";

import { useMemo, useState } from "react";
import { Eye, Search, Trash2 } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import Avatar from "@/components/ui/Avatar";
import Modal from "@/components/ui/Modal";
import { usePlatform } from "@/context/PlatformContext";
import useAuth from "@/hooks/useAuth";

export default function AdminStudentsPage() {
  const { students, setStudentStatus, removeStudentPhotoAdmin } = usePlatform();
  const { barters, sessions, certificates, reviews, transactions, showToast } = useAuth();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.full_name.toLowerCase().includes(q) ||
        s.college_email.toLowerCase().includes(q) ||
        s.student_id.toLowerCase().includes(q)
      );
    });
  }, [students, search, statusFilter]);

  const changeStatus = (student, next) => {
    setStudentStatus(student.student_id, next);
    setSelected((prev) =>
      prev && prev.student_id === student.student_id ? { ...prev, status: next } : prev
    );
    showToast(`${student.full_name} marked ${next}.`);
  };

  return (
    <AdminShell
      title="Student Management"
      subtitle="Inspect registered student profiles, skills, barters, credits, and account status."
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            className="input pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search students by name, email, or student ID"
          />
        </div>
        <select
          className="input w-auto py-2 text-xs sm:text-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      <section className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-line bg-paper-subtle/70 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">ID &amp; Email</th>
                <th className="px-5 py-3">Verified</th>
                <th className="px-5 py-3">Credits</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((stu) => (
                <tr key={stu.student_id} className="hover:bg-paper/50">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={stu.full_name} src={stu.avatar_url} size="sm" />
                      <div>
                        <p className="font-semibold text-ink">{stu.full_name}</p>
                        <p className="text-xs text-ink-muted">{stu.college_name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    <p className="font-mono font-semibold text-forest-700">{stu.student_id}</p>
                    <p className="text-ink-secondary">{stu.college_email}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    {stu.is_verified ? (
                      <span className="text-forest-700 font-semibold">Verified</span>
                    ) : (
                      <span className="text-ink-muted">Pending</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-ink">
                    {stu.skill_credits}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        stu.status === "ACTIVE"
                          ? "bg-forest-50 text-forest-700"
                          : stu.status === "SUSPENDED"
                            ? "bg-brick-50 text-brick-600"
                            : "bg-ochre-50 text-ochre-700"
                      }`}
                    >
                      {stu.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelected(stu)}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </button>
                      {stu.status === "ACTIVE" ? (
                        <button
                          type="button"
                          onClick={() => changeStatus(stu, "SUSPENDED")}
                          className="btn-danger px-2.5 py-1 text-xs"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => changeStatus(stu, "ACTIVE")}
                          className="btn-primary px-2.5 py-1 text-xs"
                        >
                          Activate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.full_name} · ${selected.student_id}` : ""}
        description="Complete read-only account overview (passwords & secrets are never exposed)."
        size="lg"
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <div className="flex items-center gap-3.5">
                <Avatar name={selected.full_name} src={selected.avatar_url} size="xl" />
                <div>
                  <p className="font-semibold text-ink">{selected.full_name}</p>
                  <p className="text-xs text-ink-secondary">{selected.college_email}</p>
                  <p className="text-xs text-ink-muted">
                    {selected.college_name} · {selected.branch_year} · Joined {selected.registered_at}
                  </p>
                </div>
              </div>
              {selected.avatar_url && (
                <button
                  type="button"
                  onClick={() => {
                    removeStudentPhotoAdmin(selected.student_id);
                    setSelected((p) => ({ ...p, avatar_url: null }));
                    showToast("Inappropriate photo removed.");
                  }}
                  className="btn-danger py-1.5 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove Photo
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-forest-100 bg-forest-50/50 p-3">
                <p className="text-[11px] font-semibold uppercase text-forest-700">Offered Skills</p>
                <p className="mt-1 text-xs text-ink">{selected.offered_skills.join(", ")}</p>
              </div>
              <div className="rounded-lg border border-terra-100 bg-terra-50/50 p-3">
                <p className="text-[11px] font-semibold uppercase text-terra-700">Required Skills</p>
                <p className="mt-1 text-xs text-ink">{selected.needed_skills.join(", ")}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4 text-xs">
              <div className="rounded-lg bg-paper-subtle p-3">
                <span className="text-ink-muted">Skill Credits</span>
                <p className="mt-1 font-mono text-base font-bold text-ink">{selected.skill_credits}</p>
              </div>
              <div className="rounded-lg bg-paper-subtle p-3">
                <span className="text-ink-muted">Trust Score</span>
                <p className="mt-1 font-mono text-base font-bold text-ochre-700">{selected.trust_score}</p>
              </div>
              <div className="rounded-lg bg-paper-subtle p-3">
                <span className="text-ink-muted">Completed Barters</span>
                <p className="mt-1 font-mono text-base font-bold text-ink">{selected.completed_barters}</p>
              </div>
              <div className="rounded-lg bg-paper-subtle p-3">
                <span className="text-ink-muted">Account Status</span>
                <p className="mt-1 font-semibold text-forest-700">{selected.status}</p>
              </div>
            </div>

            <div className="text-xs text-ink-secondary space-y-1 border-t border-line pt-4">
              <p>
                <strong className="text-ink">Related Preview Records:</strong>{" "}
                {barters.filter((b) => b.partner_name === selected.full_name || selected.user_id === 1).length} barters ·{" "}
                {sessions.filter((s) => s.student_a_id === selected.user_id || s.student_b_id === selected.user_id).length} sessions ·{" "}
                {certificates.filter((c) => c.student_name === selected.full_name).length} certificates ·{" "}
                {reviews.filter((r) => r.reviewee_id === selected.user_id).length} reviews ·{" "}
                {selected.user_id === 1 ? transactions.length : 0} wallet txns.
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              {selected.status === "ACTIVE" ? (
                <button
                  type="button"
                  onClick={() => changeStatus(selected, "SUSPENDED")}
                  className="btn-danger text-xs"
                >
                  Suspend Account
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => changeStatus(selected, "ACTIVE")}
                  className="btn-primary text-xs"
                >
                  Reactivate Account
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
