"use client";

import { useEffect, useState } from "react";
import { ArrowLeftRight, Coins } from "lucide-react";
import Modal from "@/components/ui/Modal";
import useAuth from "@/hooks/useAuth";

export default function BarterRequestModal({
  open,
  onClose,
  student,
  onSubmit,
  submitting = false,
}) {
  const { skills, user } = useAuth();
  const myOffered = skills.filter((s) => s.skill_type === "OFFER");

  const [mode, setMode] = useState("DIRECT_SWAP");
  const [offeredSkill, setOfferedSkill] = useState("");
  const [requestedSkill, setRequestedSkill] = useState("");
  const [totalSessions, setTotalSessions] = useState(2);
  const [preferredTiming, setPreferredTiming] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !student) return;
    const defaultMode = student.match_type === "DIRECT_SWAP" ? "DIRECT_SWAP" : "CREDIT_BASED";
    setMode(defaultMode);
    setRequestedSkill(
      student.matched_they_teach?.[0] || student.offered_skills?.[0]?.skill_name || ""
    );
    setOfferedSkill(
      student.matched_you_teach?.[0] || myOffered[0]?.skill_name || ""
    );
    setTotalSessions(2);
    setPreferredTiming("Weekdays, 7:00 PM IST");
    setNote("");
    setError("");
  }, [open, student]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!requestedSkill) {
      setError("Select the skill you want to learn.");
      return;
    }
    if (mode === "DIRECT_SWAP" && !offeredSkill) {
      setError("Select one of your offered skills to swap.");
      return;
    }
    if (mode === "CREDIT_BASED" && (user?.skill_credits ?? 0) < 1) {
      setError("You need at least 1 Skill Credit to send a credit-based request.");
      return;
    }
    if (!preferredTiming.trim()) {
      setError("Share a preferred timing for your sessions.");
      return;
    }
    setError("");
    onSubmit({
      receiver_id: student.user_id,
      partner_name: student.full_name,
      partner_college: student.college_name,
      partner_branch_year: student.branch_year,
      partner_trust_score: student.trust_score,
      barter_mode: mode,
      offered_skill: mode === "DIRECT_SWAP" ? offeredSkill : "1 Skill Credit",
      requested_skill: requestedSkill,
      total_sessions: Number(totalSessions),
      preferred_timing: preferredTiming.trim(),
      note: note.trim(),
    });
  };

  if (!student) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Propose Barter with ${student.full_name}`}
      description={`${student.college_name} · Once accepted, your Barter Room & Jitsi link unlock.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <span className="label">Barter Mode</span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMode("DIRECT_SWAP")}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                mode === "DIRECT_SWAP"
                  ? "border-forest-600 bg-forest-50 text-forest-800"
                  : "border-line bg-white text-ink-secondary hover:bg-paper-subtle"
              }`}
            >
              <ArrowLeftRight className="h-4 w-4 shrink-0" />
              <span>
                <span className="block text-sm font-semibold">Direct Swap</span>
                <span className="block text-[11px] opacity-80">Skill for skill</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMode("CREDIT_BASED")}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                mode === "CREDIT_BASED"
                  ? "border-slateTeal-600 bg-slateTeal-50 text-slateTeal-700"
                  : "border-line bg-white text-ink-secondary hover:bg-paper-subtle"
              }`}
            >
              <Coins className="h-4 w-4 shrink-0" />
              <span>
                <span className="block text-sm font-semibold">Credit-Based</span>
                <span className="block text-[11px] opacity-80">
                  Balance: {user?.skill_credits ?? 0}
                </span>
              </span>
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="req-skill" className="label">
              Skill You Want to Learn
            </label>
            <select
              id="req-skill"
              className="input"
              value={requestedSkill}
              onChange={(e) => setRequestedSkill(e.target.value)}
            >
              {student.offered_skills?.map((s) => (
                <option key={s.skill_name} value={s.skill_name}>
                  {s.skill_name}
                </option>
              ))}
            </select>
          </div>

          {mode === "DIRECT_SWAP" ? (
            <div>
              <label htmlFor="off-skill" className="label">
                Skill You Will Teach
              </label>
              <select
                id="off-skill"
                className="input"
                value={offeredSkill}
                onChange={(e) => setOfferedSkill(e.target.value)}
              >
                {myOffered.length === 0 ? (
                  <option value="">No offered skills added</option>
                ) : (
                  myOffered.map((s) => (
                    <option key={s.skill_id} value={s.skill_name}>
                      {s.skill_name}
                    </option>
                  ))
                )}
              </select>
            </div>
          ) : (
            <div>
              <span className="label">Credit Exchange</span>
              <div className="flex h-[42px] items-center rounded-lg border border-slateTeal-200 bg-slateTeal-50 px-3 text-sm font-medium text-slateTeal-700">
                1 Skill Credit held until completion
              </div>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="total-sessions" className="label">
              Number of Sessions
            </label>
            <select
              id="total-sessions"
              className="input"
              value={totalSessions}
              onChange={(e) => setTotalSessions(e.target.value)}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "session" : "sessions"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="timing" className="label">
              Preferred Timing
            </label>
            <input
              id="timing"
              type="text"
              className="input"
              placeholder="e.g., Tue & Thu, 7:30 PM IST"
              value={preferredTiming}
              onChange={(e) => setPreferredTiming(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="proposal-note" className="label">
            Introductory Note (Optional)
          </label>
          <textarea
            id="proposal-note"
            rows={3}
            className="input resize-none"
            placeholder="Share your current level, goals, or topics you'd like to cover…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {error && (
          <p className="rounded-lg border border-brick-100 bg-brick-50 px-3 py-2 text-xs font-medium text-brick-600">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? "Sending…" : "Send Barter Request"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
