"use client";

import Link from "next/link";
import {
  CheckCircle2,
  Coins,
  GraduationCap,
  Pencil,
  Star,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import Avatar from "@/components/ui/Avatar";
import {
  SkillTypeBadge,
  TrustScoreBadge,
  VerifiedBadge,
} from "@/components/ui/Badge";
import { formatRelativeDate, PROFICIENCY_LABELS } from "@/utils/validators";
import useAuth from "@/hooks/useAuth";

export default function MyProfilePage() {
  const { user, skills, barters, reviews } = useAuth();

  const offered = skills.filter((s) => s.skill_type === "OFFER");
  const needed = skills.filter((s) => s.skill_type === "NEED");
  const completedCount = barters.filter((b) => b.status === "COMPLETED").length;

  return (
    <AppShell
      title="My Profile"
      subtitle="How other verified students see your skills and trust history."
      actions={
        <Link href="/settings" className="btn-secondary py-2 text-xs sm:text-sm">
          <Pencil className="h-4 w-4" />
          Edit Profile
        </Link>
      }
    >
      {/* Profile Header Card */}
      <section className="card p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar name={user?.full_name} src={user?.avatar_url} size="2xl" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-2xl font-bold text-ink">
                  {user?.full_name}
                </h2>
                {user?.is_verified && <VerifiedBadge />}
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-secondary">
                <GraduationCap className="h-4 w-4 text-ink-muted" />
                {user?.college_name} · {user?.branch_year}
              </p>
              <p className="mt-1 font-mono text-xs text-ink-muted">
                {user?.college_email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start">
            <TrustScoreBadge score={user?.trust_score} />
          </div>
        </div>

        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-ink-secondary">
          {user?.bio || "No bio added yet. Update your bio in Settings so peers know your learning goals."}
        </p>

        <div className="mt-6 grid gap-3 border-t border-line pt-6 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl bg-paper-subtle/70 px-4 py-3">
            <Coins className="h-5 w-5 text-slateTeal-600" />
            <div>
              <p className="font-mono text-lg font-bold text-ink tabular-nums">
                {user?.skill_credits ?? 0}
              </p>
              <p className="text-xs text-ink-secondary">Available Skill Credits</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-paper-subtle/70 px-4 py-3">
            <Star className="h-5 w-5 text-ochre-600" />
            <div>
              <p className="font-mono text-lg font-bold text-ink tabular-nums">
                {Number(user?.trust_score ?? 5).toFixed(2)}
              </p>
              <p className="text-xs text-ink-secondary">Average Trust Score</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-paper-subtle/70 px-4 py-3">
            <CheckCircle2 className="h-5 w-5 text-forest-600" />
            <div>
              <p className="font-mono text-lg font-bold text-ink tabular-nums">
                {completedCount}
              </p>
              <p className="text-xs text-ink-secondary">Completed Barters</p>
            </div>
          </div>
        </div>
      </section>

      {/* Skills Grid */}
      <section className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Skills Offered</h3>
            <SkillTypeBadge type="OFFER" />
          </div>
          <div className="space-y-2.5">
            {offered.map((skill) => (
              <div
                key={skill.skill_id}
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
            {needed.map((skill) => (
              <div
                key={skill.skill_id}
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

      {/* Reviews & Ratings */}
      <section id="reviews" className="card mt-6 p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-ink">Reviews &amp; Ratings</h3>
            <p className="text-xs text-ink-secondary">
              Verified peer feedback from completed barters.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-ink-muted">
            {reviews.length} reviews
          </span>
        </div>

        <div className="space-y-4">
          {reviews.map((review) => (
            <article
              key={review.review_id}
              className="rounded-xl border border-line bg-paper/60 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Avatar name={review.reviewer_name} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {review.reviewer_name}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {review.reviewer_college} · {formatRelativeDate(review.created_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-3.5 w-3.5 ${
                        star <= review.rating
                          ? "fill-ochre-600 text-ochre-600"
                          : "text-line-strong"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                {review.comment}
              </p>
            </article>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
