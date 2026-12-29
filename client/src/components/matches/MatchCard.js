"use client";

import Link from "next/link";
import { GraduationCap, Send } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { MatchTypeBadge, TrustScoreBadge, VerifiedBadge } from "@/components/ui/Badge";

export default function MatchCard({ student, onSendRequest, compact = false }) {
  return (
    <article className="card-hover flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar name={student.full_name} src={student.avatar_url} size="lg" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="truncate text-[15px] font-semibold text-ink">
                {student.full_name}
              </h3>
              {student.is_verified && <VerifiedBadge />}
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-ink-secondary">
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
              {student.college_name}
            </p>
            {!compact && student.branch_year && (
              <p className="truncate text-[11px] text-ink-muted">{student.branch_year}</p>
            )}
          </div>
        </div>
        <TrustScoreBadge score={student.trust_score} />
      </div>

      {/* Match type & honest computed match percentage */}
      {student.match_type && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-lg bg-paper-subtle/75 px-3 py-2">
          <MatchTypeBadge mode={student.match_type} />
          {typeof student.match_score === "number" && (
            <span className="font-mono text-xs font-semibold text-forest-700 tabular-nums">
              {student.match_score}% match
            </span>
          )}
        </div>
      )}

      {/* Skills offered */}
      <div className="mt-4 space-y-3 flex-1">
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-forest-700">
            Can Teach (Offer)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {student.offered_skills?.map((skill) => {
              const isMatched = student.matched_they_teach?.includes(skill.skill_name);
              return (
                <span
                  key={skill.skill_name}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    isMatched
                      ? "border-forest-300 bg-forest-50 text-forest-800"
                      : "border-line bg-white text-ink-secondary"
                  }`}
                >
                  {skill.skill_name}
                </span>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-terra-600">
            Wants to Learn (Need)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {student.needed_skills?.map((skill) => {
              const isMatched = student.matched_you_teach?.includes(skill.skill_name);
              return (
                <span
                  key={skill.skill_name}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    isMatched
                      ? "border-terra-300 bg-terra-50 text-terra-700"
                      : "border-line bg-white text-ink-secondary"
                  }`}
                >
                  {skill.skill_name}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-5 flex items-center gap-2 border-t border-line pt-4">
        <Link
          href={`/profile/${student.user_id}`}
          className="btn-secondary flex-1 py-2 text-xs"
        >
          View Profile
        </Link>
        <button
          type="button"
          onClick={() => onSendRequest?.(student)}
          className="btn-primary flex-1 py-2 text-xs"
        >
          <Send className="h-3.5 w-3.5" />
          Send Request
        </button>
      </div>
    </article>
  );
}
