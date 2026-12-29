"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  ExternalLink,
  Send,
  Star,
  Video,
  VideoOff,
  Wifi,
  WifiOff,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import Avatar from "@/components/ui/Avatar";
import CompleteBarterModal from "@/components/barter/CompleteBarterModal";
import {
  MatchTypeBadge,
  StatusBadge,
  TrustScoreBadge,
} from "@/components/ui/Badge";
import { buildJitsiEmbedUrl, buildJitsiMeetingLink } from "@/services/jitsi";
import { isSocketConfigured, joinBarterRoom } from "@/services/socket";
import { formatTime } from "@/utils/validators";
import api from "@/services/api";
import useAuth from "@/hooks/useAuth";

export default function BarterRoomPage() {
  const params = useParams();
  const barterId = params?.id;

  const {
    user,
    barters,
    messagesByBarter,
    isPreviewMode,
    toggleChecklistLocal,
    appendMessageLocal,
    completeBarterLocal,
    showToast,
  } = useAuth();

  const barter = useMemo(
    () => barters.find((b) => String(b.barter_id) === String(barterId)) || null,
    [barters, barterId]
  );

  const messages = useMemo(
    () => (barter ? messagesByBarter[barter.barter_id] || [] : []),
    [barter, messagesByBarter]
  );

  const [draft, setDraft] = useState("");
  const [socketStatus, setSocketStatus] = useState("preview"); // "live" | "preview" | "disconnected"
  const [videoOpen, setVideoOpen] = useState(false);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const socketHandleRef = useRef(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    if (!barter) return;
    if (!isSocketConfigured() || isPreviewMode) {
      setSocketStatus("preview");
      return;
    }

    const handle = joinBarterRoom(barter.barter_id, {
      onConnect: () => setSocketStatus("live"),
      onDisconnect: () => setSocketStatus("disconnected"),
      onError: () => setSocketStatus("disconnected"),
      onMessage: (payload) => {
        if (payload?.message_text && payload?.sender_id !== user?.user_id) {
          appendMessageLocal(barter.barter_id, payload.message_text, payload);
        }
      },
    });
    socketHandleRef.current = handle;

    return () => handle.cleanup();
  }, [barter, isPreviewMode, appendMessageLocal, user?.user_id]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !barter) return;

    if (socketStatus === "live" && socketHandleRef.current) {
      socketHandleRef.current.sendMessage(text, user?.user_id, user?.full_name || "Student");
    }
    appendMessageLocal(barter.barter_id, text);
    setDraft("");
  };

  const handleCompleteBarter = async ({ rating, comment }) => {
    if (!barter) return;
    setSubmitting(true);
    try {
      if (!isPreviewMode) {
        await api.barter.complete(barter.barter_id, { rating, comment });
      }
      completeBarterLocal(barter.barter_id, { rating, comment });
      setCompleteModalOpen(false);
      showToast("Barter marked complete and review submitted!");
    } catch (err) {
      showToast(err.message || "Could not complete barter.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (!barter) {
    return (
      <AppShell title="Barter Workspace">
        <div className="card p-10 text-center">
          <h2 className="text-lg font-semibold text-ink">Barter room not found</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Return to My Barters to open an accepted skill exchange room.
          </p>
          <Link href="/barters" className="btn-primary mt-5">
            Go to My Barters
          </Link>
        </div>
      </AppShell>
    );
  }

  const checklist = barter.checklist || [];
  const doneCount = checklist.filter((c) => c.done).length;
  const progressPct =
    checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;

  const meetingLink = buildJitsiMeetingLink(barter.barter_id, barter.meeting_link);
  const embedUrl = buildJitsiEmbedUrl(
    barter.barter_id,
    user?.full_name || "Student",
    barter.meeting_link
  );

  return (
    <AppShell
      title={`Room #${barter.barter_id} · ${barter.partner_name}`}
      subtitle={`${barter.offered_skill} ↔ ${barter.requested_skill}`}
      actions={
        barter.status !== "COMPLETED" && (
          <button
            type="button"
            onClick={() => setCompleteModalOpen(true)}
            className="btn-primary py-2 text-xs sm:text-sm"
          >
            <CheckCircle2 className="h-4 w-4" />
            Mark Complete &amp; Rate
          </button>
        )
      }
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link
          href="/barters"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Barters
        </Link>
        <div className="flex items-center gap-2">
          <MatchTypeBadge mode={barter.barter_mode} />
          <StatusBadge status={barter.status} />
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: Partner Info, Barter Details & Session Checklist */}
        <div className="space-y-5 lg:col-span-5">
          <section className="card p-5">
            <div className="flex items-center gap-3.5">
              <Avatar name={barter.partner_name} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="truncate text-base font-bold text-ink">
                    {barter.partner_name}
                  </h2>
                  <TrustScoreBadge score={barter.partner_trust_score} />
                </div>
                <p className="text-xs text-ink-secondary">{barter.partner_college}</p>
                <p className="text-[11px] text-ink-muted">{barter.partner_branch_year}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-line pt-4">
              <div className="rounded-lg border border-forest-200 bg-forest-50 p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-forest-700">
                  Offered
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-ink">
                  {barter.offered_skill}
                </span>
              </div>
              <div className="rounded-lg border border-terra-200 bg-terra-50 p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-terra-600">
                  Requested
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-ink">
                  {barter.requested_skill}
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <ArrowLeftRight className="h-3.5 w-3.5 text-ink-muted" />
                {barter.total_sessions} sessions scheduled
              </span>
              <span>{barter.preferred_timing}</span>
            </div>
          </section>

          {/* Session Progress & Checklist */}
          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">Session Checklist</h3>
              <span className="font-mono text-xs font-semibold text-forest-700 tabular-nums">
                {progressPct}%
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-paper-muted">
              <div
                className="h-full rounded-full bg-forest-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <ul className="mt-4 space-y-2.5">
              {checklist.length === 0 ? (
                <li className="text-xs text-ink-muted">
                  No checklist items added yet.
                </li>
              ) : (
                checklist.map((item) => (
                  <li key={item.id}>
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-paper/50 px-3 py-2.5 text-sm transition-colors hover:bg-paper-subtle">
                      <input
                        type="checkbox"
                        checked={item.done}
                        disabled={barter.status === "COMPLETED"}
                        onChange={() => toggleChecklistLocal(barter.barter_id, item.id)}
                        className="mt-0.5 h-4 w-4 rounded border-line-strong text-forest-600 focus:ring-forest-500"
                      />
                      <span
                        className={`text-xs leading-snug sm:text-sm ${
                          item.done
                            ? "text-ink-muted line-through"
                            : "font-medium text-ink"
                        }`}
                      >
                        {item.label}
                      </span>
                    </label>
                  </li>
                ))
              )}
            </ul>
          </section>

          {/* Video Session Section (Jitsi Meet Preparation) */}
          <section className="card p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4 text-forest-600" />
                <h3 className="text-sm font-semibold text-ink">Jitsi Video Session</h3>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  videoOpen
                    ? "bg-forest-50 text-forest-700"
                    : "bg-paper-subtle text-ink-muted"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    videoOpen ? "bg-forest-500" : "bg-ink-faint"
                  }`}
                />
                {videoOpen ? "Connected" : "Ready"}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setVideoOpen((prev) => !prev)}
                className={videoOpen ? "btn-secondary flex-1 text-xs" : "btn-primary flex-1 text-xs"}
              >
                {videoOpen ? (
                  <>
                    <VideoOff className="h-3.5 w-3.5" />
                    Hide Embedded Call
                  </>
                ) : (
                  <>
                    <Video className="h-3.5 w-3.5" />
                    Join Video Session
                  </>
                )}
              </button>
              <a
                href={meetingLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Tab
              </a>
            </div>

            {videoOpen && (
              <div className="mt-4 overflow-hidden rounded-xl border border-line bg-ink">
                <iframe
                  title={`Jitsi Video Session for Barter ${barter.barter_id}`}
                  src={embedUrl}
                  allow="camera; microphone; fullscreen; display-capture"
                  className="h-72 w-full border-0"
                />
              </div>
            )}
          </section>

          {/* Completion Summary Card */}
          <section className="card p-5">
            {barter.status === "COMPLETED" ? (
              <div className="flex items-start gap-3">
                <Star className="mt-0.5 h-5 w-5 fill-ochre-600 text-ochre-600 shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold text-ink">Barter Completed</h3>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    This skill exchange is closed and your peer feedback has been recorded.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-ink">Finished your sessions?</h3>
                  <p className="text-xs text-ink-secondary">
                    Rate {barter.partner_name.split(" ")[0]} to update Trust Scores &amp; credits.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCompleteModalOpen(true)}
                  className="btn-secondary shrink-0 text-xs"
                >
                  Complete &amp; Rate
                </button>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT: Real-time Chat Workspace */}
        <section className="card flex flex-col overflow-hidden lg:col-span-7 min-h-[520px] max-h-[760px]">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5 bg-white">
            <div className="flex items-center gap-2.5">
              <Avatar name={barter.partner_name} size="sm" />
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Chat with {barter.partner_name}
                </h3>
                <p className="text-[11px] text-ink-muted">
                  Socket.io prepared room · ID #{barter.barter_id}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                socketStatus === "live"
                  ? "border-forest-200 bg-forest-50 text-forest-700"
                  : "border-ochre-200 bg-ochre-50 text-ochre-700"
              }`}
            >
              {socketStatus === "live" ? (
                <>
                  <Wifi className="h-3 w-3" /> Live Socket
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3" /> Local Preview
                </>
              )}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto thin-scrollbar bg-paper/45 p-4 sm:p-5 space-y-3.5">
            {messages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-center text-xs text-ink-muted">
                No messages yet. Say hello and confirm your first session agenda!
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = msg.sender_id === (user?.user_id || 1);
                return (
                  <div
                    key={msg.message_id}
                    className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                  >
                    <span className="mb-1 text-[11px] font-medium text-ink-muted">
                      {isMine ? "You" : msg.sender_name || barter.partner_name} ·{" "}
                      {formatTime(msg.sent_at)}
                    </span>
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                        isMine
                          ? "rounded-tr-sm bg-forest-600 text-white"
                          : "rounded-tl-sm border border-line bg-white text-ink"
                      }`}
                    >
                      {msg.message_text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-2.5 border-t border-line bg-white p-3.5"
          >
            <input
              type="text"
              className="input py-2.5"
              placeholder="Write a message, share a Figma/GitHub link, or propose a time…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="btn-primary shrink-0 px-4 py-2.5"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>
      </div>

      <CompleteBarterModal
        open={completeModalOpen}
        onClose={() => setCompleteModalOpen(false)}
        partnerName={barter.partner_name}
        barterMode={barter.barter_mode}
        onConfirm={handleCompleteBarter}
        submitting={submitting}
      />
    </AppShell>
  );
}
