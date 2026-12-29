"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Clock,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import SkillModal from "@/components/skills/SkillModal";
import EmptyState from "@/components/ui/EmptyState";
import { SkillTypeBadge } from "@/components/ui/Badge";
import { PROFICIENCY_LABELS } from "@/utils/validators";
import api from "@/services/api";
import useAuth from "@/hooks/useAuth";

export default function SkillsPage() {
  const {
    skills,
    isPreviewMode,
    addSkillLocal,
    updateSkillLocal,
    deleteSkillLocal,
    showToast,
  } = useAuth();

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [defaultType, setDefaultType] = useState("OFFER");
  const [editingSkill, setEditingSkill] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return skills;
    return skills.filter(
      (s) =>
        s.skill_name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
    );
  }, [skills, search]);

  const offerSkills = filtered.filter((s) => s.skill_type === "OFFER");
  const needSkills = filtered.filter((s) => s.skill_type === "NEED");

  const openAddModal = (type) => {
    setEditingSkill(null);
    setDefaultType(type);
    setModalOpen(true);
  };

  const openEditModal = (skill) => {
    setEditingSkill(skill);
    setDefaultType(skill.skill_type);
    setModalOpen(true);
  };

  const handleSaveSkill = async (payload) => {
    setSubmitting(true);
    try {
      if (editingSkill) {
        if (!isPreviewMode) {
          await api.skills.update(editingSkill.skill_id, payload);
        }
        updateSkillLocal(editingSkill.skill_id, payload);
        showToast(`Updated ${payload.skill_name}.`);
      } else {
        if (!isPreviewMode) {
          await api.skills.add(payload);
        }
        addSkillLocal(payload);
        showToast(`Added ${payload.skill_name} to your ${payload.skill_type} list.`);
      }
      setModalOpen(false);
      setEditingSkill(null);
    } catch (err) {
      showToast(err.message || "Could not save skill.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (skill) => {
    try {
      if (!isPreviewMode) {
        await api.skills.remove(skill.skill_id);
      }
      deleteSkillLocal(skill.skill_id);
      showToast(`Removed ${skill.skill_name}.`, "info");
    } catch (err) {
      showToast(err.message || "Could not remove skill.", "error");
    }
  };

  const renderSkillCard = (skill) => {
    const isOffer = skill.skill_type === "OFFER";
    return (
      <article
        key={skill.skill_id}
        className={`group rounded-xl border bg-white p-4 transition-all hover:shadow-soft ${
          isOffer
            ? "border-forest-100 hover:border-forest-300"
            : "border-terra-100 hover:border-terra-300"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[15px] font-semibold text-ink">
                {skill.skill_name}
              </h3>
              <SkillTypeBadge type={skill.skill_type} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
              <span className="rounded-md bg-paper-subtle px-2 py-0.5 font-medium">
                {skill.category}
              </span>
              <span className="font-medium">
                {PROFICIENCY_LABELS[skill.proficiency] || skill.proficiency}
              </span>
              <span className="inline-flex items-center gap-1 text-ink-muted">
                <Clock className="h-3.5 w-3.5" />
                {skill.availability}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => openEditModal(skill)}
              className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-paper-subtle hover:text-ink"
              aria-label={`Edit ${skill.skill_name}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleDelete(skill)}
              className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-brick-50 hover:text-brick-600"
              aria-label={`Delete ${skill.skill_name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <AppShell
      title="My Skills"
      subtitle="Manage skills you can teach (OFFER) and skills you want to learn (NEED)."
      actions={
        <button
          type="button"
          onClick={() => openAddModal("OFFER")}
          className="btn-primary py-2 text-xs sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          Add Skill
        </button>
      }
    >
      {/* Search bar */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            className="input pl-9"
            placeholder="Filter by skill name or category…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 text-xs text-ink-secondary">
          <span className="font-mono font-semibold text-forest-700">
            {offerSkills.length} OFFER
          </span>
          <span className="text-line-strong">·</span>
          <span className="font-mono font-semibold text-terra-600">
            {needSkills.length} NEED
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Section A: OFFER */}
        <section className="rounded-2xl border border-forest-200 bg-forest-50/35 p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3 border-b border-forest-200/70 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-600 text-white">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">
                  Skills I Can Teach
                </h2>
                <p className="text-xs font-medium text-forest-700">
                  OFFER · Earn Skill Credits or swap 1-on-1
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openAddModal("OFFER")}
              className="btn-primary py-1.5 px-3 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          {offerSkills.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No offered skills yet"
              description="Add at least one subject or tool you feel comfortable teaching."
              action={
                <button
                  type="button"
                  onClick={() => openAddModal("OFFER")}
                  className="btn-primary text-xs"
                >
                  Add First Offered Skill
                </button>
              }
            />
          ) : (
            <div className="space-y-3">{offerSkills.map(renderSkillCard)}</div>
          )}
        </section>

        {/* Section B: NEED */}
        <section className="rounded-2xl border border-terra-200 bg-terra-50/35 p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3 border-b border-terra-200/70 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-terra-500 text-white">
                <Target className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">
                  Skills I Want to Learn
                </h2>
                <p className="text-xs font-medium text-terra-700">
                  NEED · Match with verified student mentors
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openAddModal("NEED")}
              className="btn-accent py-1.5 px-3 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          {needSkills.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No learning goals yet"
              description="Tell the matchmaking engine what skills you want to acquire next."
              action={
                <button
                  type="button"
                  onClick={() => openAddModal("NEED")}
                  className="btn-accent text-xs"
                >
                  Add First Needed Skill
                </button>
              }
            />
          ) : (
            <div className="space-y-3">{needSkills.map(renderSkillCard)}</div>
          )}
        </section>
      </div>

      <SkillModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingSkill(null);
        }}
        initialSkill={editingSkill}
        defaultType={defaultType}
        onSubmit={handleSaveSkill}
        submitting={submitting}
      />
    </AppShell>
  );
}
