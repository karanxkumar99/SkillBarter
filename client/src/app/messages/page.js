"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  ExternalLink,
  MessageSquare,
  Search,
  Send,
  Video,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import Avatar from "@/components/ui/Avatar";
import EmptyState from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/Badge";
import { formatTime } from "@/utils/validators";
import useAuth from "@/hooks/useAuth";

export default function MessagesPage() {
  const { user, barters, messagesByBarter, appendMessageLocal } = useAuth();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState("");
  const endRef = useRef(null);

  const conversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return barters
      .filter((b) => b.status === "ACCEPTED" || b.status === "COMPLETED" || b.status === "PENDING")
      .filter((b) => {
        if (!q) return true;
        return (
          b.partner_name.toLowerCase().includes(q) ||
          b.offered_skill.toLowerCase().includes(q) ||
          b.requested_skill.toLowerCase().includes(q)
        );
      });
  }, [barters, search]);

  useEffect(() => {
    if (!selectedId && conversations.length > 0) {
      const accepted = conversations.find((c) => c.status === "ACCEPTED");
      setSelectedId((accepted || conversations[0]).barter_id);
    }
  }, [conversations, selectedId]);

  const activeBarter = useMemo(
    () => conversations.find((c) => c.barter_id === selectedId) || null,
    [conversations, selectedId]
  );

  const messages = useMemo(
    () => (activeBarter ? messagesByBarter[activeBarter.barter_id] || [] : []),
    [activeBarter, messagesByBarter]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, selectedId]);

  const handleSend = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeBarter) return;
    appendMessageLocal(activeBarter.barter_id, text);
    setDraft("");
  };

  return (
    <AppShell
      title="Messages"
      subtitle="Coordinate schedules, share resources, and jump into Barter Rooms."
      actions={
        activeBarter && activeBarter.status === "ACCEPTED" ? (
          <Link
            href={`/room/${activeBarter.barter_id}`}
            className="btn-primary py-2 text-xs sm:text-sm"
          >
            <Video className="h-4 w-4" />
            Open Full Room
          </Link>
        ) : null
      }
    >
      {barters.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="Send or accept a barter request to start messaging a peer."
          action={
            <Link href="/explore" className="btn-primary">
              Explore Matches
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12 min-h-[560px]">
          {/* Conversation List */}
          <aside className="card flex flex-col overflow-hidden lg:col-span-4">
            <div className="border-b border-line p-3.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="text"
                  className="input py-2 pl-9 text-xs sm:text-sm"
                  placeholder="Search chats or skills…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="flex-1 divide-y divide-line overflow-y-auto thin-scrollbar max-h-[520px]">
              {conversations.length === 0 ? (
                <p className="p-6 text-center text-xs text-ink-muted">
                  No matching conversations.
                </p>
              ) : (
                conversations.map((conv) => {
                  const list = messagesByBarter[conv.barter_id] || [];
                  const last = list[list.length - 1];
                  const active = conv.barter_id === selectedId;
                  return (
                    <button
                      key={conv.barter_id}
                      type="button"
                      onClick={() => setSelectedId(conv.barter_id)}
                      className={`flex w-full items-start gap-3 p-4 text-left transition-colors ${
                        active ? "bg-forest-50/75" : "hover:bg-paper-subtle/60"
                      }`}
                    >
                      <Avatar name={conv.partner_name} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-ink">
                            {conv.partner_name}
                          </p>
                          <StatusBadge status={conv.status} className="scale-90 origin-right" />
                        </div>
                        <p className="mt-0.5 truncate text-[11px] font-medium text-forest-700">
                          {conv.offered_skill} ↔ {conv.requested_skill}
                        </p>
                        <p className="mt-1 truncate text-xs text-ink-muted">
                          {last ? last.message_text : conv.note || "No messages yet"}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Active Conversation Pane */}
          <section className="card flex flex-col overflow-hidden lg:col-span-8 min-h-[480px] max-h-[640px]">
            {activeBarter ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-5 py-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={activeBarter.partner_name} size="sm" />
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-ink">
                        {activeBarter.partner_name}
                      </h2>
                      <p className="inline-flex items-center gap-1.5 text-[11px] text-ink-secondary">
                        <ArrowLeftRight className="h-3 w-3 text-ink-muted" />
                        {activeBarter.offered_skill} ↔ {activeBarter.requested_skill}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/room/${activeBarter.barter_id}`}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Workspace &amp; Video
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="flex-1 space-y-3.5 overflow-y-auto thin-scrollbar bg-paper/45 p-4 sm:p-5">
                  {messages.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-center text-xs text-ink-muted">
                      No messages in this thread yet. Say hello below!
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
                            {isMine ? "You" : msg.sender_name || activeBarter.partner_name} ·{" "}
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
                  <div ref={endRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2.5 border-t border-line bg-white p-3.5"
                >
                  <input
                    type="text"
                    className="input py-2.5"
                    placeholder="Write a message (local preview until Socket.io server connects)…"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    className="btn-primary shrink-0 px-4 py-2.5"
                  >
                    <Send className="h-4 w-4" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-sm text-ink-muted">
                Select a conversation from the left to view messages.
              </div>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}
