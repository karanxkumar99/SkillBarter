"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  GraduationCap,
  MessageSquare,
  Send,
  Star,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import Avatar from "@/components/ui/Avatar";
import BarterRequestModal from "@/components/matches/BarterRequestModal";
import {
  MatchTypeBadge,
  SkillTypeBadge,
  TrustScoreBadge,
  VerifiedBadge,
} from "@/components/ui/Badge";
import { computePreviewMatches } from "@/services/mockData";
import { PROFICIENCY_LABELS } from "@/utils/validators";
import api from "@/services/api";
import useAuth from "@/hooks/useAuth";

export default function StudentProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { skills, barters, isPreviewMode, createBarterLocal, showToast } = useAuth();
  const [requestOpen, setRequestOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const student = useMemo(() => {
    const matches = computePreviewMatches(skills);
    return matches.find((m) => String(m.user_id) === String(params?.id)) || null;
  }, [params?.id, skills]);

  const existingBarter = useMemo(
    () =>
      student
        ? barters.find(
            (b) =>
              b.receiver_id === student.user_id || b.sender_id === student.user_id
          )
        : null,
    [barters, student]
  );

  const handleSendRequest = async (proposal) => {
    setSubmitting(true);
    try {
      if (!isPreviewMode) {
        await api.barter.createRequest(proposal);
      }
      createBarterLocal(proposal);
      setRequestOpen(false);
      showToast(`Barter request sent to ${proposal.partner_name}.`);
    } catch (err) {
      showToast(err.message || "Could not send request.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (!student) {
    return (
      <AppShell title="Student Profile">
        <div className="card p-10 text-center">
          <h2 className="text-lg font-semibold text-ink">Student not found</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            This profile could not be found in the current directory.
          </p>
          <Link href="/explore" className="btn-primary mt-5">
            Back to Explore Matches
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={student.full_name}
      subtitle={`${student.college_name} · ${student.branch_year}`}
    >
      <Link
        href="/explore"
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Explore Matches
      </Link>

      <section className="card p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar name={student.full_name} src={student.avatar_url} size="2xl" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-2xl font-bold text-ink">
                  {student.full_name}
                </h2>
                {student.is_verified && <VerifiedBadge />}
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-secondary">
                <GraduationCap className="h-4 w-4 text-ink-muted" />
                {student.college_name} · {student.branch_year}
              </p>
              <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                <MatchTypeBadge mode={student.match_type} />
                <TrustScoreBadge score={student.trust_score} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setRequestOpen(true)}
              className="btn-primary"
            >
              <Send className="h-4 w-4" />
              Send Barter Request
            </button>
            <button
              type="button"
              onClick={() => {
                if (existingBarter) {
                  router.push(`/room/${existingBarter.barter_id}`);
                } else {
                  showToast(
                    "Send and accept a barter request first to unlock the live chat room.",
                    "info"
                  );
                }
              }}
              className="btn-secondary"
            >
              <MessageSquare className="h-4 w-4" />
              Message Student
            </button>
            <a href="#student-reviews" className="btn-ghost">
              View Reviews
            </a>
          </div>
        </div>

        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-ink-secondary">
          {student.bio}
        </p>

        <div className="mt-6 grid gap-3 border-t border-line pt-6 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl bg-paper-subtle/70 px-4 py-3">
            <Coins className="h-5 w-5 text-slateTeal-600" />
            <div>
              <p className="font-mono text-lg font-bold text-ink tabular-nums">
                {student.skill_credits}
              </p>
              <p className="text-xs text-ink-secondary">Skill Credits</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-paper-subtle/70 px-4 py-3">
            <Star className="h-5 w-5 text-ochre-600" />
            <div>
              <p className="font-mono text-lg font-bold text-ink tabular-nums">
                {Number(student.trust_score).toFixed(2)}
              </p>
              <p className="text-xs text-ink-secondary">Trust Score</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-paper-subtle/70 px-4 py-3">
            <CheckCircle2 className="h-5 w-5 text-forest-600" />
            <div>
              <p className="font-mono text-lg font-bold text-ink tabular-nums">
                {student.completed_barters}
              </p>
              <p className="text-xs text-ink-secondary">Completed Barters</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Skills Offered</h3>
            <SkillTypeBadge type="OFFER" />
          </div>
          <div className="space-y-2.5">
            {student.offered_skills.map((skill) => (
              <div
                key={skill.skill_name}
                className="flex items-center justify-between rounded-xl border border-forest-100 bg-forest-50/40 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-ink">{skill.skill_name}</p>
                  <p className="text-xs text-ink-secondary">
                    {skill.category} · {skill.availability}
                  </p>
                </div>
                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-forest-700 border border-forest-200">
                  {PROFICIENCY_LABELS[skill.proficiency]}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Skills Needed</h3>
            <SkillTypeBadge type="NEED" />
          </div>
          <div className="space-y-2.5">
            {student.needed_skills.map((skill) => (
              <div
                key={skill.skill_name}
                className="flex items-center justify-between rounded-xl border border-terra-100 bg-terra-50/40 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-ink">{skill.skill_name}</p>
                  <p className="text-xs text-ink-secondary">
                    {skill.category} · {skill.availability}
                  </p>
                </div>
                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-terra-600 border border-terra-200">
                  {PROFICIENCY_LABELS[skill.proficiency]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="student-reviews" className="card mt-6 p-6">
        <h3 className="text-base font-semibold text-ink">Reviews &amp; Ratings</h3>
        <p className="mt-1 text-sm text-ink-secondary">
          Rated{" "}
          <span className="font-mono font-semibold text-ink">
            {Number(student.trust_score).toFixed(2)} / 5.00
          </span>{" "}
          across {student.completed_barters} completed peer barters. Individual
          written reviews will load from the MySQL <code className="font-mono text-xs">reviews</code>{" "}
          table once the backend API is connected.
        </p>
      </section>

      <BarterRequestModal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        student={student}
        onSubmit={handleSendRequest}
        submitting={submitting}
      />
    </AppShell>
  );
}
