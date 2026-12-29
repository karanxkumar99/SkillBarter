"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  Clock,
  Coins,
  Compass,
  Lock,
  Plus,
  Star,
  Target,
  Video,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import JarvisLogo from "@/components/ai/JarvisLogo";
import MatchCard from "@/components/matches/MatchCard";
import SkillModal from "@/components/skills/SkillModal";
import BarterRequestModal from "@/components/matches/BarterRequestModal";
import { SkillTypeBadge } from "@/components/ui/Badge";
import { computePreviewMatches } from "@/services/mockData";
import { formatTime12h, getSessionLinkVisibility } from "@/utils/scheduling";
import { PROFICIENCY_LABELS } from "@/utils/validators";
import api from "@/services/api";
import useAuth from "@/hooks/useAuth";

export default function DashboardPage() {
  const {
    user,
    skills,
    barters,
    sessions,
    notifications,
    certificates,
    isPreviewMode,
    addSkillLocal,
    createBarterLocal,
    markNotificationRead,
    showToast,
  } = useAuth();

  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [skillModalType, setSkillModalType] = useState("OFFER");
  const [requestTarget, setRequestTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const offeredSkills = useMemo(
    () => skills.filter((s) => s.skill_type === "OFFER"),
    [skills]
  );
  const neededSkills = useMemo(
    () => skills.filter((s) => s.skill_type === "NEED"),
    [skills]
  );
  const activeBartersCount = useMemo(
    () => barters.filter((b) => b.status === "ACCEPTED" || b.status === "PENDING").length,
    [barters]
  );
  const upcomingSessions = useMemo(
    () =>
      sessions.filter(
        (s) => s.status !== "Cancelled" && s.status !== "Completed"
      ),
    [sessions]
  );

  const profileCompletion = useMemo(() => {
    const checks = [
      Boolean(user?.full_name),
      Boolean(user?.college_email),
      Boolean(user?.college_name),
      Boolean(user?.branch_year),
      Boolean(user?.bio),
      offeredSkills.length > 0,
      neededSkills.length > 0,
      Boolean(user?.is_verified),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [user, offeredSkills.length, neededSkills.length]);
  const recommendedMatches = useMemo(
    () =>
      computePreviewMatches(skills)
        .sort((a, b) => (a.match_type === "DIRECT_SWAP" ? -1 : 1))
        .slice(0, 3),
    [skills]
  );

  const handleAddSkill = async (payload) => {
    setSubmitting(true);
    try {
      if (!isPreviewMode) {
        await api.skills.add(payload);
      }
      addSkillLocal(payload);
      setSkillModalOpen(false);
      showToast(
        `${payload.skill_name} added to your ${payload.skill_type === "OFFER" ? "Teaching" : "Learning"} list.`
      );
    } catch (err) {
      showToast(err.message || "Failed to add skill.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendBarterRequest = async (proposal) => {
    setSubmitting(true);
    try {
      if (!isPreviewMode) {
        await api.barter.createRequest(proposal);
      }
      createBarterLocal(proposal);
      setRequestTarget(null);
      showToast(`Barter proposal sent to ${proposal.partner_name}.`);
    } catch (err) {
      showToast(err.message || "Could not send barter request.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Overview"
      subtitle={`${user?.college_name || "Campus"} · ${user?.branch_year || "Student"}`}
      actions={
        <button
          type="button"
          onClick={() => {
            setSkillModalType("OFFER");
            setSkillModalOpen(true);
          }}
          className="btn-primary py-2 text-xs sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          Add Skill
        </button>
      }
    >
      {/* Welcome Banner */}
      <section className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-line bg-white p-6 shadow-card sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-forest-600">
            Student Dashboard
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-[26px]">
            Welcome back, {user?.full_name?.split(" ")[0] || "Student"}.
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            You have{" "}
            <span className="font-semibold text-ink">
              {barters.filter((b) => b.status === "PENDING" && b.direction === "INCOMING").length}{" "}
              incoming request
            </span>{" "}
            and{" "}
            <span className="font-semibold text-ink">
              {recommendedMatches.filter((m) => m.match_type === "DIRECT_SWAP").length}{" "}
              direct swap matches
            </span>{" "}
            ready to explore.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link href="/explore" className="btn-secondary">
            <Compass className="h-4 w-4" />
            Explore Matches
          </Link>
          <Link href="/barters" className="btn-primary">
            View Barters
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Profile Completion & Key Shortcuts */}
      <section className="mb-6 grid gap-4 lg:grid-cols-12">
        <div className="card flex flex-col justify-between p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Profile Completion
            </span>
            <span className="font-mono text-xs font-bold text-forest-700">
              {profileCompletion}%
            </span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-paper-muted">
            <div
              className="h-full rounded-full bg-forest-600 transition-all"
              style={{ width: `${profileCompletion}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-ink-secondary">
            <span>Complete your bio &amp; skills for stronger peer matches.</span>
            <Link href="/settings" className="font-semibold text-forest-600 hover:underline">
              Edit profile
            </Link>
          </div>
        </div>

        <Link
          href="/certificates"
          className="card-hover flex items-center justify-between gap-3 p-5 lg:col-span-3"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              My Certificates
            </p>
            <p className="mt-1 text-sm font-semibold text-ink">
              {certificates.length} tracked records
            </p>
          </div>
          <Award className="h-6 w-6 text-forest-600 shrink-0" />
        </Link>

        <Link
          href="/ai-assistant"
          className="card-hover flex items-center justify-between gap-3 p-5 lg:col-span-3"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              JARVIS AI
            </p>
            <p className="mt-1 text-sm font-semibold text-ink">
              Personal Skill Assistant
            </p>
          </div>
          <JarvisLogo size="sm" />
        </Link>
      </section>

      {/* Unified Linear/Stripe-style KPI Strip */}
      <section className="card grid divide-y divide-line overflow-hidden sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
        {[
          {
            label: "Skills Offered",
            value: offeredSkills.length,
            hint: "Available to teach",
            icon: BookOpen,
            accent: "text-forest-600",
          },
          {
            label: "Skills Needed",
            value: neededSkills.length,
            hint: "Actively learning",
            icon: Target,
            accent: "text-terra-600",
          },
          {
            label: "Skill Credits",
            value: user?.skill_credits ?? 0,
            hint: "Available balance",
            icon: Coins,
            accent: "text-slateTeal-600",
          },
          {
            label: "Active Barters",
            value: activeBartersCount,
            hint: "Pending & ongoing",
            icon: ArrowLeftRight,
            accent: "text-ink-secondary",
          },
          {
            label: "Trust Score",
            value: Number(user?.trust_score ?? 5).toFixed(2),
            hint: "Out of 5.00 rating",
            icon: Star,
            accent: "text-ochre-600",
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="p-5 transition-colors hover:bg-paper/45">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {metric.label}
                </span>
                <Icon className={`h-4 w-4 shrink-0 ${metric.accent}`} />
              </div>
              <p className="mt-2.5 font-display text-2xl font-bold tracking-tight text-ink tabular-nums sm:text-[28px]">
                {metric.value}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">{metric.hint}</p>
            </div>
          );
        })}
      </section>

      {/* Skills Overview + Recent Activity */}
      <section className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="card p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-ink">My Skills Overview</h3>
              <p className="text-xs text-ink-secondary">
                Keep your OFFER and NEED lists updated for sharper matches.
              </p>
            </div>
            <Link
              href="/skills"
              className="text-xs font-semibold text-forest-600 hover:text-forest-700"
            >
              Manage all
            </Link>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {/* OFFER column */}
            <div className="rounded-xl border border-forest-100 bg-forest-50/40 p-4">
              <div className="mb-3 flex items-center justify-between">
                <SkillTypeBadge type="OFFER" />
                <button
                  type="button"
                  onClick={() => {
                    setSkillModalType("OFFER");
                    setSkillModalOpen(true);
                  }}
                  className="text-xs font-semibold text-forest-700 hover:underline"
                >
                  + Add
                </button>
              </div>
              <ul className="space-y-2">
                {offeredSkills.slice(0, 4).map((skill) => (
                  <li
                    key={skill.skill_id}
                    className="flex items-center justify-between rounded-lg border border-forest-100 bg-white px-3 py-2"
                  >
                    <span className="truncate text-sm font-medium text-ink">
                      {skill.skill_name}
                    </span>
                    <span className="ml-2 shrink-0 text-[11px] font-medium text-ink-muted">
                      {PROFICIENCY_LABELS[skill.proficiency]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* NEED column */}
            <div className="rounded-xl border border-terra-100 bg-terra-50/40 p-4">
              <div className="mb-3 flex items-center justify-between">
                <SkillTypeBadge type="NEED" />
                <button
                  type="button"
                  onClick={() => {
                    setSkillModalType("NEED");
                    setSkillModalOpen(true);
                  }}
                  className="text-xs font-semibold text-terra-600 hover:underline"
                >
                  + Add
                </button>
              </div>
              <ul className="space-y-2">
                {neededSkills.slice(0, 4).map((skill) => (
                  <li
                    key={skill.skill_id}
                    className="flex items-center justify-between rounded-lg border border-terra-100 bg-white px-3 py-2"
                  >
                    <span className="truncate text-sm font-medium text-ink">
                      {skill.skill_name}
                    </span>
                    <span className="ml-2 shrink-0 text-[11px] font-medium text-ink-muted">
                      {PROFICIENCY_LABELS[skill.proficiency]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="card p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Recent Notifications</h3>
            <Link
              href="/notifications"
              className="text-xs font-semibold text-forest-600 hover:text-forest-700"
            >
              View all
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {notifications.slice(0, 4).map((item) => (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                <Link
                  href={item.href || "/notifications"}
                  onClick={() => markNotificationRead(item.id)}
                  className="flex items-start gap-3 group"
                >
                  <span
                    className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                      item.read
                        ? "border-line bg-paper-subtle text-ink-muted"
                        : "border-terra-200 bg-terra-50 text-terra-600"
                    }`}
                  >
                    <Bell className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink leading-snug group-hover:text-forest-700">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-secondary line-clamp-2">
                      {item.body}
                    </p>
                    <p className="mt-1 text-[11px] text-ink-muted">{item.time}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Upcoming Learning Sessions (15-min link visibility rule) */}
      <section className="card mt-6 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-ink">Upcoming Learning Sessions</h3>
            <p className="text-xs text-ink-secondary">
              Max 60 min/day per student · Admin-managed links unlock 15 min before start.
            </p>
          </div>
          <Link
            href="/barters"
            className="text-xs font-semibold text-forest-600 hover:text-forest-700"
          >
            Schedule / manage
          </Link>
        </div>

        {upcomingSessions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong bg-paper-subtle/50 px-4 py-6 text-center text-sm text-ink-secondary">
            No upcoming sessions scheduled yet. Accept a barter and pick a time slot.
          </p>
        ) : (
          <div className="divide-y divide-line rounded-xl border border-line overflow-hidden">
            {upcomingSessions.map((ses) => {
              const vis = getSessionLinkVisibility(ses);
              return (
                <div
                  key={ses.session_id}
                  className="flex flex-col justify-between gap-3 bg-paper/45 px-4 py-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-forest-700">
                        {ses.session_id}
                      </span>
                      <span className="text-sm font-semibold text-ink">
                        {ses.student_a_name} ↔ {ses.student_b_name}
                      </span>
                      <span className="rounded-full border border-line-strong bg-white px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                        {vis.effectiveStatus}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                      <span>{ses.skill_exchanged}</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {ses.date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatTime12h(ses.start_time)} – {formatTime12h(ses.end_time)} ({ses.duration_minutes} min)
                      </span>
                    </div>
                  </div>

                  {vis.canJoin ? (
                    <a
                      href={ses.meeting_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary shrink-0 px-3.5 py-2 text-xs"
                    >
                      <Video className="h-3.5 w-3.5" />
                      Join Learning Session
                    </a>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-medium text-ink-secondary">
                      <Lock className="h-3.5 w-3.5 text-terra-500" />
                      {vis.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recommended Matches */}
      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-ink sm:text-lg">
              Recommended Matches
            </h3>
            <p className="text-xs text-ink-secondary sm:text-sm">
              Students whose skills complement your current OFFER and NEED listings.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-600 hover:text-forest-700 sm:text-sm"
          >
            See all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {recommendedMatches.map((student) => (
            <MatchCard
              key={student.user_id}
              student={student}
              compact
              onSendRequest={setRequestTarget}
            />
          ))}
        </div>
      </section>

      <SkillModal
        open={skillModalOpen}
        onClose={() => setSkillModalOpen(false)}
        defaultType={skillModalType}
        onSubmit={handleAddSkill}
        submitting={submitting}
      />

      <BarterRequestModal
        open={Boolean(requestTarget)}
        onClose={() => setRequestTarget(null)}
        student={requestTarget}
        onSubmit={handleSendBarterRequest}
        submitting={submitting}
      />
    </AppShell>
  );
}
