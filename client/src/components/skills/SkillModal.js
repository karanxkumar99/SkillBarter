"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/ui/Modal";
import {
  PROFICIENCY_LABELS,
  PROFICIENCY_LEVELS,
  SKILL_CATEGORIES,
} from "@/utils/validators";

const INITIAL_FORM = {
  skill_name: "",
  category: "Technology",
  skill_type: "OFFER",
  proficiency: "INTERMEDIATE",
  availability: "",
};

export default function SkillModal({
  open,
  onClose,
  onSubmit,
  initialSkill = null,
  defaultType = "OFFER",
  submitting = false,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    if (initialSkill) {
      setForm({
        skill_name: initialSkill.skill_name || "",
        category: initialSkill.category || "Technology",
        skill_type: initialSkill.skill_type || defaultType,
        proficiency: initialSkill.proficiency || "INTERMEDIATE",
        availability: initialSkill.availability || "",
      });
    } else {
      setForm({ ...INITIAL_FORM, skill_type: defaultType });
    }
    setError("");
  }, [open, initialSkill, defaultType]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.skill_name.trim()) {
      setError("Please enter a skill name.");
      return;
    }
    if (!form.availability.trim()) {
      setError("Please share your preferred availability.");
      return;
    }
    setError("");
    onSubmit({
      ...form,
      skill_name: form.skill_name.trim(),
      availability: form.availability.trim(),
    });
  };

  const isEditing = Boolean(initialSkill);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit Skill" : "Add a Skill"}
      description="List what you can teach (OFFER) or what you want to learn (NEED)."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* OFFER / NEED toggle */}
        <div>
          <span className="label">Skill Type</span>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              {
                value: "OFFER",
                title: "OFFER (Teach)",
                desc: "Skills you can mentor",
                activeClass: "border-forest-600 bg-forest-50 text-forest-800",
              },
              {
                value: "NEED",
                title: "NEED (Learn)",
                desc: "Skills you want to gain",
                activeClass: "border-terra-500 bg-terra-50 text-terra-700",
              },
            ].map((opt) => {
              const selected = form.skill_type === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, skill_type: opt.value }))}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                    selected
                      ? opt.activeClass
                      : "border-line bg-white text-ink-secondary hover:bg-paper-subtle"
                  }`}
                >
                  <p className="text-sm font-semibold">{opt.title}</p>
                  <p className="text-xs opacity-80">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="skill-name" className="label">
            Skill Name
          </label>
          <input
            id="skill-name"
            type="text"
            className="input"
            placeholder="e.g., React.js, UI/UX Design, Calculus"
            value={form.skill_name}
            onChange={(e) => setForm((p) => ({ ...p, skill_name: e.target.value }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="skill-category" className="label">
              Category
            </label>
            <select
              id="skill-category"
              className="input"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            >
              {SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="skill-proficiency" className="label">
              Proficiency Level
            </label>
            <select
              id="skill-proficiency"
              className="input"
              value={form.proficiency}
              onChange={(e) => setForm((p) => ({ ...p, proficiency: e.target.value }))}
            >
              {PROFICIENCY_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {PROFICIENCY_LABELS[lvl]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="skill-availability" className="label">
            Availability
          </label>
          <input
            id="skill-availability"
            type="text"
            className="input"
            placeholder="e.g., Weekdays 7–9 PM, Sat–Sun afternoons"
            value={form.availability}
            onChange={(e) => setForm((p) => ({ ...p, availability: e.target.value }))}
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
            {submitting
              ? "Saving…"
              : isEditing
                ? "Save Changes"
                : form.skill_type === "OFFER"
                  ? "Add Offered Skill"
                  : "Add Needed Skill"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
