"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Calendar,
  Check,
  Clock,
  Lock,
  Video,
  X,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import Avatar from "@/components/ui/Avatar";
import EmptyState from "@/components/ui/EmptyState";
import {
  MatchTypeBadge,
  StatusBadge,
  TrustScoreBadge,
} from "@/components/ui/Badge";
import { formatTime12h, getSessionLinkVisibility } from "@/utils/scheduling";
import { formatRelativeDate } from "@/utils/validators";
import api from "@/services/api";
import useAuth from "@/hooks/useAuth";

const TABS = [
  { id: "ALL", label: "All" },
  { id: "INCOMING", label: "Incoming" },
  { id: "SENT", label: "Sent" },
  { id: "PENDING", label: "Pending" },
  { id: "ACCEPTED", label: "Accepted" },
  { id: "REJECTED", label: "Rejected" },
  { id: "COMPLETED", label: "Completed" },
  { id: "CANCELLED", label: "Cancelled" },
];

export default function MyBartersPage() {
  const {
    barters,
    sessions,
    isPreviewMode,
    updateBarterStatusLocal,
    addNotification,
    showToast,
  } = useAuth();
  const [activeTab, setActiveTab] = useState("ALL");
  const [busyId, setBusyId] = useState(null);

  const filtered = useMemo(() => {
    if (activeTab === "ALL") return barters;
    if (activeTab === "INCOMING") return barters.filter((b) => b.direction === "INCOMING");
    if (activeTab === "SENT") return barters.filter((b) => b.direction === "OUTGOING");
    return barters.filter((b) => b.status === activeTab);
  }, [barters, activeTab]);

  const countFor = (tabId) => {
    if (tabId === "ALL") return barters.length;
    if (tabId === "INCOMING") return barters.filter((b) => b.direction === "INCOMING").length;
    if (tabId === "SENT") return barters.filter((b) => b.direction === "OUTGOING").length;
    return barters.filter((b) => b.status === tabId).length;
  };

  const handleStatusChange = async (barter, nextStatus) => {
    setBusyId(barter.barter_id);
    try {
      if (!isPreviewMode) {
        await api.barter.updateStatus(barter.barter_id, { status: nextStatus });
      }
      updateBarterStatusLocal(barter.barter_id, nextStatus);
      addNotification({
        type: nextStatus === "ACCEPTED" ? "BARTER_ACCEPTED" : "BARTER_REJECTED",
        title: `Barter #SB-${barter.barter_id} ${nextStatus.toLowerCase()}`,
        body:
          nextStatus === "ACCEPTED"
            ? `Accepted with ${barter.partner_name}. You can now schedule a learning session (max 60 min/day).`
            : `Proposal with ${barter.partner_name} marked ${nextStatus.toLowerCase()}.`,
        href: "/barters",
      });
      showToast(
        nextStatus === "ACCEPTED"
          ? `Accepted! Schedule your first learning session with ${barter.partner_name}.`
          : `Request from ${barter.partner_name} ${nextStatus.toLowerCase()}.`,
        nextStatus === "ACCEPTED" ? "success" : "info"
      );
    } catch (err) {
      showToast(err.message || "Could not update barter status.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell
      title="My Barters"
      subtitle="Manage proposals, unique Barter IDs, and scheduled learning sessions."
      actions={
        <Link href="/explore" className="btn-primary py-2 text-xs sm:text-sm">
          Find New Match
        </Link>
      }
    >
      {/* Status Tabs */}
      <div className="mb-6 flex items-center gap-1.5 overflow-x-auto thin-scrollbar rounded-xl border border-line bg-white p-1.5">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-forest-600 text-white"
                  : "text-ink-secondary hover:bg-paper-subtle hover:text-ink"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  active ? "bg-white/20 text-white" : "bg-paper-subtle text-ink-muted"
                }`}
              >
                {countFor(tab.id)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Barter Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title={`No ${activeTab === "ALL" ? "" : activeTab.toLowerCase()} barters`}
          description="Explore student matches to propose your next skill swap."
          action={
            <Link href="/explore" className="btn-primary">
              Explore Matches
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((barter) => {
            const isIncomingPending =
              barter.status === "PENDING" && barter.direction === "INCOMING";
            const isAccepted = barter.status === "ACCEPTED";
            const barterSessions = sessions.filter((s) => s.barter_id === barter.barter_id);

            return (
              <article key={barter.barter_id} className="card p-5 sm:p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <Avatar name={barter.partner_name} size="lg" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-forest-700">
                          #SB-{barter.barter_id}
                        </span>
                        <h3 className="text-base font-semibold text-ink">
                          {barter.partner_name}
                        </h3>
                        <TrustScoreBadge score={barter.partner_trust_score} />
                        <span className="rounded-md bg-paper-subtle px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                          {barter.direction === "INCOMING" ? "Incoming" : "Sent"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {barter.partner_college} · {barter.partner_branch_year}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md border border-forest-200 bg-forest-50 px-2.5 py-1 font-semibold text-forest-800">
                          Offers: {barter.offered_skill}
                        </span>
                        <ArrowLeftRight className="h-3.5 w-3.5 text-ink-muted" />
                        <span className="rounded-md border border-terra-200 bg-terra-50 px-2.5 py-1 font-semibold text-terra-700">
                          Requests: {barter.requested_skill}
                        </span>
                      </div>

                      {barter.note && (
                        <p className="mt-2.5 max-w-xl rounded-lg bg-paper-subtle/70 px-3 py-2 text-xs italic text-ink-secondary">
                          &ldquo;{barter.note}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right metadata & actions */}
                  <div className="flex shrink-0 flex-col items-start gap-3 border-t border-line pt-4 lg:items-end lg:border-0 lg:pt-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <MatchTypeBadge mode={barter.barter_mode} />
                      <StatusBadge status={barter.status} />
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {barter.total_sessions}{" "}
                        {barter.total_sessions === 1 ? "session" : "sessions"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatRelativeDate(barter.created_at)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {isIncomingPending && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === barter.barter_id}
                            onClick={() => handleStatusChange(barter, "REJECTED")}
                            className="btn-danger px-3 py-1.5 text-xs"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </button>
                          <button
                            type="button"
                            disabled={busyId === barter.barter_id}
                            onClick={() => handleStatusChange(barter, "ACCEPTED")}
                            className="btn-primary px-3.5 py-1.5 text-xs"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Accept
                          </button>
                        </>
                      )}

                      {isAccepted && (
                        <Link
                          href={`/barters/${barter.barter_id}/schedule`}
                          className="btn-primary px-3.5 py-2 text-xs"
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          Shared Schedule
                        </Link>
                      )}

                      {barter.status === "COMPLETED" && (
                        <Link href="/certificates" className="btn-secondary px-3 py-1.5 text-xs">
                          View Certificate Status
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {/* Scheduled Sessions Panel (Admin-managed meeting link + 15-min rule) */}
                {barterSessions.length > 0 && (
                  <div className="mt-5 border-t border-line pt-4">
                    <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Scheduled Learning Sessions (Max 60 min/day · Admin-managed links)
                    </p>
                    <div className="space-y-2">
                      {barterSessions.map((ses) => {
                        const vis = getSessionLinkVisibility(ses);
                        return (
                          <div
                            key={ses.session_id}
                            className="flex flex-col justify-between gap-3 rounded-lg border border-line bg-paper/60 px-4 py-3 sm:flex-row sm:items-center"
                          >
                            <div className="text-xs">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono font-semibold text-ink">
                                  {ses.session_id}
                                </span>
                                <span className="font-medium text-ink">
                                  {ses.date} · {formatTime12h(ses.start_time)} –{" "}
                                  {formatTime12h(ses.end_time)} ({ses.duration_minutes} min)
                                </span>
                                <span className="rounded-full border border-line-strong bg-white px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                                  {vis.effectiveStatus}
                                </span>
                              </div>
                            </div>

                            {vis.canJoin ? (
                              <a
                                href={ses.meeting_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-primary shrink-0 px-3 py-1.5 text-xs"
                              >
                                <Video className="h-3.5 w-3.5" />
                                Join Learning Session
                              </a>
                            ) : (
                              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink-secondary">
                                <Lock className="h-3.5 w-3.5 text-terra-500" />
                                {vis.label}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
