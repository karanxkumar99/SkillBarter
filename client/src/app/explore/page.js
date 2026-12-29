"use client";

import { useMemo, useState } from "react";
import { Compass, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import MatchCard from "@/components/matches/MatchCard";
import BarterRequestModal from "@/components/matches/BarterRequestModal";
import EmptyState from "@/components/ui/EmptyState";
import { computePreviewMatches } from "@/services/mockData";
import {
  PROFICIENCY_LABELS,
  PROFICIENCY_LEVELS,
  SKILL_CATEGORIES,
} from "@/utils/validators";
import api from "@/services/api";
import useAuth from "@/hooks/useAuth";

export default function ExploreMatchesPage() {
  const { skills, isPreviewMode, createBarterLocal, showToast } = useAuth();

  const [search, setSearch] = useState("");
  const [college, setCollege] = useState("ALL");
  const [category, setCategory] = useState("ALL");
  const [proficiency, setProficiency] = useState("ALL");
  const [matchType, setMatchType] = useState("ALL");
  const [minTrust, setMinTrust] = useState("0");
  const [sortBy, setSortBy] = useState("MATCH");
  const [showFilters, setShowFilters] = useState(true);
  const [requestTarget, setRequestTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const allMatches = useMemo(() => computePreviewMatches(skills), [skills]);

  const colleges = useMemo(
    () => Array.from(new Set(allMatches.map((m) => m.college_name))).sort(),
    [allMatches]
  );

  const filteredMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minTrustNum = Number(minTrust);

    const list = allMatches.filter((student) => {
      if (matchType !== "ALL" && student.match_type !== matchType) return false;
      if (college !== "ALL" && student.college_name !== college) return false;
      if (student.trust_score < minTrustNum) return false;

      if (category !== "ALL") {
        const hasCat = student.offered_skills.some((s) => s.category === category);
        if (!hasCat) return false;
      }

      if (proficiency !== "ALL") {
        const hasProf = student.offered_skills.some((s) => s.proficiency === proficiency);
        if (!hasProf) return false;
      }

      if (q) {
        const haystack = [
          student.full_name,
          student.college_name,
          student.branch_year,
          ...student.offered_skills.map((s) => `${s.skill_name} ${s.category}`),
          ...student.needed_skills.map((s) => `${s.skill_name} ${s.category}`),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === "TRUST") return b.trust_score - a.trust_score;
      if (sortBy === "NAME") return a.full_name.localeCompare(b.full_name);
      // Default: Direct swaps first, then computed match_score, then trust score
      if (a.match_type !== b.match_type) {
        return a.match_type === "DIRECT_SWAP" ? -1 : 1;
      }
      return (b.match_score ?? 0) - (a.match_score ?? 0) || b.trust_score - a.trust_score;
    });
  }, [allMatches, search, college, category, proficiency, matchType, minTrust, sortBy]);

  const resetFilters = () => {
    setSearch("");
    setCollege("ALL");
    setCategory("ALL");
    setProficiency("ALL");
    setMatchType("ALL");
    setMinTrust("0");
    setSortBy("MATCH");
  };

  const handleSendRequest = async (proposal) => {
    setSubmitting(true);
    try {
      if (!isPreviewMode) {
        await api.barter.createRequest(proposal);
      }
      createBarterLocal(proposal);
      setRequestTarget(null);
      showToast(`Barter request sent to ${proposal.partner_name}.`);
    } catch (err) {
      showToast(err.message || "Could not send request.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Smart Match Explorer"
      subtitle="Discover direct 1-on-1 skill swaps and credit-based student mentors."
      actions={
        <button
          type="button"
          onClick={() => setShowFilters((prev) => !prev)}
          className="btn-secondary py-2 text-xs sm:text-sm"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {showFilters ? "Hide Filters" : "Filters"}
        </button>
      }
    >
      {/* Search + Sort Bar */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            className="input pl-10"
            placeholder="Search by skill name, student, or college…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-ink-muted whitespace-nowrap">
            {filteredMatches.length}{" "}
            {filteredMatches.length === 1 ? "student" : "students"}
          </span>
          <select
            className="input w-auto py-2 text-xs sm:text-sm"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort matches"
          >
            <option value="MATCH">Sort: Best Match</option>
            <option value="TRUST">Sort: Highest Trust</option>
            <option value="NAME">Sort: Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <section className="card mb-6 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label htmlFor="f-match" className="label">
                Match Type
              </label>
              <select
                id="f-match"
                className="input py-2 text-xs sm:text-sm"
                value={matchType}
                onChange={(e) => setMatchType(e.target.value)}
              >
                <option value="ALL">All Matches</option>
                <option value="DIRECT_SWAP">Direct Barter</option>
                <option value="CREDIT_BASED">Credit-Based</option>
              </select>
            </div>

            <div>
              <label htmlFor="f-category" className="label">
                Skill Category
              </label>
              <select
                id="f-category"
                className="input py-2 text-xs sm:text-sm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="f-college" className="label">
                College
              </label>
              <select
                id="f-college"
                className="input py-2 text-xs sm:text-sm"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
              >
                <option value="ALL">All Colleges</option>
                {colleges.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="f-prof" className="label">
                Proficiency
              </label>
              <select
                id="f-prof"
                className="input py-2 text-xs sm:text-sm"
                value={proficiency}
                onChange={(e) => setProficiency(e.target.value)}
              >
                <option value="ALL">Any Level</option>
                {PROFICIENCY_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {PROFICIENCY_LABELS[lvl]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="f-trust" className="label">
                Trust Score
              </label>
              <select
                id="f-trust"
                className="input py-2 text-xs sm:text-sm"
                value={minTrust}
                onChange={(e) => setMinTrust(e.target.value)}
              >
                <option value="0">Any Score</option>
                <option value="4.5">4.50+ Stars</option>
                <option value="4.8">4.80+ Stars</option>
                <option value="4.9">4.90+ Stars</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
            <p className="text-[11px] text-ink-muted">
              Match percentage is calculated only when offered and needed skills overlap directly.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest-600 hover:text-forest-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </button>
          </div>
        </section>
      )}

      {/* Results Grid */}
      {filteredMatches.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No matching students found"
          description="Try broadening your search, category, or trust score filters to see more peers."
          action={
            <button type="button" onClick={resetFilters} className="btn-secondary">
              Clear All Filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredMatches.map((student) => (
            <MatchCard
              key={student.user_id}
              student={student}
              onSendRequest={setRequestTarget}
            />
          ))}
        </div>
      )}

      <BarterRequestModal
        open={Boolean(requestTarget)}
        onClose={() => setRequestTarget(null)}
        student={requestTarget}
        onSubmit={handleSendRequest}
        submitting={submitting}
      />
    </AppShell>
  );
}
