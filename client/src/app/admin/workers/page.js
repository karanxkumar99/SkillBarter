"use client";

import { useState } from "react";
import { KeyRound, Plus, Shield } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import Avatar from "@/components/ui/Avatar";
import Modal from "@/components/ui/Modal";
import { usePlatform } from "@/context/PlatformContext";
import { ALL_WORKER_PERMISSIONS } from "@/services/platformData";
import useAuth from "@/hooks/useAuth";

export default function AdminWorkersPage() {
  const { workers, createWorker, updateWorker } = usePlatform();
  const { showToast } = useAuth();

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    worker_id: "",
    full_name: "",
    email: "",
    department: "Session Operations",
    password: "",
    permissions: ["VIEW_STUDENTS", "PUBLISH_MEETING_LINKS"],
  });
  const [resetTarget, setResetTarget] = useState(null);
  const [newPwd, setNewPwd] = useState("");

  const togglePerm = (id) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(id)
        ? prev.permissions.filter((p) => p !== id)
        : [...prev.permissions, id],
    }));
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.email.trim()) {
      showToast("Full name and email are required.", "error");
      return;
    }
    const created = createWorker(form);
    setCreateOpen(false);
    setForm({
      worker_id: "",
      full_name: "",
      email: "",
      department: "Session Operations",
      password: "",
      permissions: ["VIEW_STUDENTS", "PUBLISH_MEETING_LINKS"],
    });
    showToast(`Worker ${created.worker_id} created in preview state.`);
  };

  const toggleWorkerStatus = (w) => {
    const next = w.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    updateWorker(w.worker_id, { status: next });
    showToast(`Worker ${w.worker_id} marked ${next}.`);
  };

  const handleResetPassword = (e) => {
    e.preventDefault();
    if (!newPwd || newPwd.length < 8) {
      showToast("Enter a password with at least 8 characters.", "error");
      return;
    }
    updateWorker(resetTarget.worker_id, { password: newPwd });
    showToast(`Password reset request sent for ${resetTarget.worker_id}.`);
    setResetTarget(null);
    setNewPwd("");
  };

  return (
    <AdminShell
      title="Worker Management"
      subtitle="Create worker accounts, assign unique Worker IDs, permissions, and tasks."
      actions={
        <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary py-2 text-xs">
          <Plus className="h-4 w-4" />
          Create Worker
        </button>
      }
    >
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {workers.map((w) => (
          <article key={w.worker_id} className="card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={w.full_name} src={w.avatar_url} size="md" />
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-ink">{w.full_name}</h3>
                    <p className="font-mono text-xs text-forest-700">{w.worker_id}</p>
                    <p className="truncate text-xs text-ink-muted">{w.department}</p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    w.status === "ACTIVE"
                      ? "bg-forest-50 text-forest-700"
                      : "bg-ochre-50 text-ochre-700"
                  }`}
                >
                  {w.status}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-paper-subtle p-2.5">
                  <span className="text-ink-muted">Assigned Tasks</span>
                  <p className="font-mono font-bold text-ink">{w.assigned_tasks}</p>
                </div>
                <div className="rounded-lg bg-paper-subtle p-2.5">
                  <span className="text-ink-muted">Completed</span>
                  <p className="font-mono font-bold text-forest-700">{w.completed_tasks}</p>
                </div>
              </div>

              <div className="mt-4">
                <p className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                  <Shield className="h-3 w-3" />
                  Permissions ({w.permissions.length})
                </p>
                <div className="flex flex-wrap gap-1">
                  {w.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded border border-line bg-paper px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => toggleWorkerStatus(w)}
                className={w.status === "ACTIVE" ? "btn-danger flex-1 py-1.5 text-xs" : "btn-primary flex-1 py-1.5 text-xs"}
              >
                {w.status === "ACTIVE" ? "Deactivate" : "Activate"}
              </button>
              <button
                type="button"
                onClick={() => setResetTarget(w)}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Reset Pwd
              </button>
            </div>
          </article>
        ))}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Worker Account"
        description="Assign a unique Worker ID and granular permissions."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Unique Worker ID</label>
              <input
                type="text"
                className="input font-mono"
                value={form.worker_id}
                onChange={(e) => setForm((p) => ({ ...p, worker_id: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Department</label>
              <input
                type="text"
                className="input"
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="label">Full Name <span className="text-brick-600">*</span></label>
            <input
              type="text"
              className="input"
              value={form.full_name}
              onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
            />
          </div>

          <div>
            <label className="label">Work Email <span className="text-brick-600">*</span></label>
            <input
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            />
          </div>

          <div>
            <label className="label">Initial Password</label>
            <input
              type="password"
              className="input"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            />
          </div>

          <div>
            <span className="label">Assigned Permissions</span>
            <div className="grid gap-2 sm:grid-cols-2">
              {ALL_WORKER_PERMISSIONS.map((perm) => (
                <label
                  key={perm.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-paper/50 px-3 py-2 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={form.permissions.includes(perm.id)}
                    onChange={() => togglePerm(perm.id)}
                    className="h-3.5 w-3.5 rounded text-forest-600"
                  />
                  <span>{perm.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Worker
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reset Password · ${resetTarget?.worker_id || ""}`}
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="label">New Password (min 8 chars)</label>
            <input
              type="password"
              className="input"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setResetTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Update Password
            </button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
