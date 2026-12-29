"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  MessageSquarePlus,
  Pencil,
  RotateCcw,
  Send,
  Trash2,
  X,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import JarvisLogo from "@/components/ai/JarvisLogo";
import api from "@/services/api";
import useAuth from "@/hooks/useAuth";

const WELCOME_MESSAGE =
  "Hello! I'm JARVIS, your personal AI skill assistant. How can I help you grow today?";

const SUGGESTED_ACTIONS = [
  {
    label: "Find My Best Skill Partner",
    prompt: "Find my best skill partners from SkillBarter based on my OFFER and NEED skills.",
    feature: "PARTNER_MATCH",
    endpoint: "chat",
  },
  {
    label: "Create My Learning Roadmap",
    prompt: "Create a personalized week-by-week learning roadmap for my target NEED skills.",
    feature: "ROADMAP",
    endpoint: "roadmap",
  },
  {
    label: "Analyze My Learning Progress",
    prompt: "Analyze my current learning progress, barters, sessions, credits, and trust score.",
    feature: "PROGRESS_ANALYSIS",
    endpoint: "chat",
  },
  {
    label: "Recommend New Skills",
    prompt: "Recommend complementary new skills that fit my profile and unlock more Direct Swaps.",
    feature: "SKILL_RECOMMENDATION",
    endpoint: "chat",
  },
  {
    label: "Help Me Prepare for Assessment",
    prompt: "Help me prepare for a practical assessment on my top target skill with practice questions.",
    feature: "ASSESSMENT",
    endpoint: "assessment",
  },
  {
    label: "Guide My Career Development",
    prompt: "Provide personalized career guidance, roles, and project ideas based on my skills.",
    feature: "CAREER_GUIDANCE",
    endpoint: "careerGuidance",
  },
];

function formatShortTime(isoOrString) {
  if (!isoOrString) return "";
  const d = new Date(isoOrString);
  if (Number.isNaN(d.getTime())) return String(isoOrString);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  return isToday
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function renderFormattedText(text) {
  if (!text) return null;
  const lines = String(text).split("\n");
  return lines.map((line, idx) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((seg, i) => {
      if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
        return (
          <strong key={i} className="font-semibold text-ink">
            {seg.slice(2, -2)}
          </strong>
        );
      }
      if (seg.startsWith("`") && seg.endsWith("`") && seg.length > 2) {
        return (
          <code key={i} className="rounded bg-paper-subtle px-1 py-0.5 font-mono text-[0.85em]">
            {seg.slice(1, -1)}
          </code>
        );
      }
      return seg;
    });
    return (
      <span key={idx}>
        {parts}
        {idx < lines.length - 1 ? "\n" : ""}
      </span>
    );
  });
}

function dispatchJarvisEndpoint(endpoint, payload) {
  if (endpoint === "roadmap") return api.ai.roadmap(payload);
  if (endpoint === "assessment") return api.ai.assessment(payload);
  if (endpoint === "careerGuidance") return api.ai.careerGuidance(payload);
  return api.ai.chat(payload);
}

export default function JarvisAssistantPage() {
  const { isPreviewMode, showToast } = useAuth();

  const [aiStatus, setAiStatus] = useState(null);
  const [statusLoading, setStatusLoading] = useState(!isPreviewMode);

  const [threads, setThreads] = useState([]);
  const [threadsLoading, setThreadsLoading] = useState(!isPreviewMode);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [savingRename, setSavingRename] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [clearingAll, setClearingAll] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const endRef = useRef(null);

  const loadStatusAndThreads = useCallback(async () => {
    if (isPreviewMode) {
      setStatusLoading(false);
      setThreadsLoading(false);
      return;
    }
    setStatusLoading(true);
    setThreadsLoading(true);
    try {
      const [statusData, threadRows] = await Promise.all([
        api.ai.status().catch(() => null),
        api.ai.listThreads(),
      ]);
      setAiStatus(statusData);
      const list = Array.isArray(threadRows) ? threadRows : [];
      setThreads(list);
      setActiveThreadId((prev) => {
        if (prev && list.some((t) => t.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch (err) {
      showToast(err.message || "Could not load JARVIS conversation history.", "error");
    } finally {
      setStatusLoading(false);
      setThreadsLoading(false);
    }
  }, [isPreviewMode, showToast]);

  useEffect(() => {
    loadStatusAndThreads();
  }, [loadStatusAndThreads]);

  useEffect(() => {
    if (isPreviewMode || !activeThreadId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setMessagesLoading(true);
    api.ai
      .getMessages(activeThreadId)
      .then((rows) => {
        if (cancelled) return;
        const rawList = Array.isArray(rows) ? rows : [];
        const endpointForFeature = (feat) => {
          if (feat === "ROADMAP") return "roadmap";
          if (feat === "ASSESSMENT") return "assessment";
          if (feat === "CAREER_GUIDANCE") return "careerGuidance";
          return "chat";
        };
        const normalized = rawList.map((m, idx) => {
          const isError = m.status === "FAILED";
          const prevUser = isError && idx > 0 && rawList[idx - 1]?.role === "user" ? rawList[idx - 1] : null;
          const feat = m.feature_type || "CHAT";
          return {
            id: m.id,
            role: m.role,
            text: m.content ?? m.text ?? "",
            status: m.status || "COMPLETED",
            feature_type: feat,
            model_used: m.model_used || null,
            created_at: m.created_at,
            source: isError ? "error" : m.role === "assistant" ? "gemini" : "user",
            retryPayload: prevUser
              ? {
                  prompt: prevUser.content ?? prevUser.text ?? "",
                  feature: feat,
                  endpoint: endpointForFeature(feat),
                }
              : null,
          };
        });
        setMessages(normalized);
      })
      .catch((err) => {
        if (!cancelled) {
          showToast(err.message || "Unable to load messages.", "error");
        }
      })
      .finally(() => {
        if (!cancelled) setMessagesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeThreadId, isPreviewMode, showToast]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  const handleNewChat = async () => {
    if (isPreviewMode) {
      showToast("Connect the live backend to create persistent JARVIS chats.", "error");
      return;
    }
    try {
      const created = await api.ai.createThread({ title: "New conversation", feature_type: "CHAT" });
      setThreads((prev) => [created, ...prev]);
      setActiveThreadId(created.id);
      setMessages([]);
      setInput("");
    } catch (err) {
      showToast(err.message || "Could not create a new chat.", "error");
    }
  };

  const handleStartRename = (thread) => {
    setRenamingId(thread.id);
    setRenameValue(thread.title);
  };

  const handleSaveRename = async (threadId) => {
    const clean = renameValue.trim();
    if (!clean) {
      showToast("Conversation title cannot be empty.", "error");
      return;
    }
    setSavingRename(true);
    try {
      const updated = await api.ai.renameThread(threadId, clean);
      setThreads((prev) => prev.map((t) => (t.id === threadId ? updated : t)));
      setRenamingId(null);
      setRenameValue("");
    } catch (err) {
      showToast(err.message || "Rename failed.", "error");
    } finally {
      setSavingRename(false);
    }
  };

  const handleDeleteThread = async (threadId) => {
    if (deletingId) return;
    setDeletingId(threadId);
    try {
      await api.ai.deleteThread(threadId);
      setThreads((prev) => {
        const remaining = prev.filter((t) => t.id !== threadId);
        if (activeThreadId === threadId) {
          setActiveThreadId(remaining[0]?.id ?? null);
          setMessages([]);
        }
        return remaining;
      });
      showToast("Conversation deleted.");
    } catch (err) {
      showToast(err.message || "Could not delete conversation.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearHistory = async () => {
    if (isPreviewMode || clearingAll || threads.length === 0) return;
    if (!window.confirm("Delete all saved JARVIS conversations? This cannot be undone.")) return;
    setClearingAll(true);
    try {
      await api.ai.clearThreads();
      setThreads([]);
      setActiveThreadId(null);
      setMessages([]);
      showToast("All JARVIS conversations cleared.");
    } catch (err) {
      showToast(err.message || "Could not clear chat history.", "error");
    } finally {
      setClearingAll(false);
    }
  };

  const handleSend = async (
    rawText,
    { feature = "CHAT", endpoint = "chat", retry = false } = {}
  ) => {
    const clean = String(rawText || "").trim();
    if (!clean || sending) return;

    if (isPreviewMode) {
      showToast(
        "Preview mode is enabled. Disable NEXT_PUBLIC_ENABLE_PREVIEW_MODE and configure JARVIS_AI_API_KEY on the backend for real Gemini responses.",
        "error"
      );
      return;
    }

    const tempUserId = `u-${Date.now()}`;
    if (!retry) {
      setMessages((prev) => [
        ...prev,
        {
          id: tempUserId,
          role: "user",
          text: clean,
          feature_type: feature,
          created_at: new Date().toISOString(),
          source: "user",
        },
      ]);
      setInput("");
    } else {
      // Remove trailing error bubble before retrying
      setMessages((prev) => {
        if (prev.length > 0 && prev[prev.length - 1].source === "error") {
          return prev.slice(0, -1);
        }
        return prev;
      });
    }

    setSending(true);
    setPendingAction(feature);

    try {
      const res = await dispatchJarvisEndpoint(endpoint, {
        thread_id: activeThreadId || undefined,
        message: clean,
        feature_type: feature,
        retry,
      });

      const returnedThread = res.thread || {
        id: res.thread_id,
        title: res.thread_title || clean.slice(0, 40),
        feature_type: res.feature_type || feature,
        updated_at: new Date().toISOString(),
        message_count: 2,
      };

      setThreads((prev) => {
        const exists = prev.some((t) => t.id === returnedThread.id);
        if (exists) {
          const updated = prev.map((t) => (t.id === returnedThread.id ? returnedThread : t));
          return [
            returnedThread,
            ...updated.filter((t) => t.id !== returnedThread.id),
          ];
        }
        return [returnedThread, ...prev];
      });
      setActiveThreadId(returnedThread.id);

      setMessages((prev) => {
        const withoutTemp = prev.filter((m) => m.id !== tempUserId);
        const alreadyHasUser =
          res.user_message && withoutTemp.some((m) => m.id === res.user_message.id);
        const next = [...withoutTemp];
        if (res.user_message && !alreadyHasUser) {
          next.push({
            id: res.user_message.id,
            role: "user",
            text: res.user_message.content ?? clean,
            feature_type: res.user_message.feature_type || feature,
            created_at: res.user_message.created_at,
            source: "user",
          });
        }
        next.push({
          id: res.message?.id || `a-${Date.now()}`,
          role: "assistant",
          text: res.reply || res.message?.content || "",
          feature_type: res.feature_type || feature,
          model_used: res.model || null,
          created_at: res.message?.created_at || new Date().toISOString(),
          source: "gemini",
        });
        return next;
      });

      if (res.rate_limit) {
        setAiStatus((prev) => ({
          ...(prev || { provider: "Google Gemini", configured: true, model: res.model }),
          configured: true,
          model: res.model || prev?.model,
          rate_limit: res.rate_limit,
        }));
      }
    } catch (err) {
      const errorText =
        err.status === 503
          ? "JARVIS is not configured yet: JARVIS_AI_API_KEY is missing in the backend environment. No fake AI reply was generated."
          : err.status === 429
            ? err.message || "Rate limit reached. Please wait a moment and retry."
            : err.status === 401
              ? "Your session expired. Please log in again to continue using JARVIS."
              : err.message || "Unable to reach the Gemini AI backend.";

      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: errorText,
          source: "error",
          retryPayload: { prompt: clean, feature, endpoint },
          created_at: new Date().toISOString(),
        },
      ]);

      if (err.status === 503) {
        setAiStatus((prev) => ({ ...(prev || {}), configured: false }));
      } else if (err.status !== 401) {
        api.ai
          .listThreads()
          .then((rows) => {
            if (Array.isArray(rows)) setThreads(rows);
          })
          .catch(() => {});
        api.ai
          .status()
          .then((st) => {
            if (st) setAiStatus(st);
          })
          .catch(() => {});
      }
    } finally {
      setSending(false);
      setPendingAction(null);
    }
  };

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1500);
    } catch {
      showToast("Could not copy to clipboard.", "error");
    }
  };

  const badge = isPreviewMode
    ? {
        label: "Preview Mode",
        cls: "border-terra-200 bg-terra-50 text-terra-700",
      }
    : statusLoading
      ? {
          label: "Checking AI…",
          cls: "border-line bg-paper-subtle text-ink-muted",
        }
      : aiStatus?.configured
        ? {
            label: `Gemini · ${aiStatus.model || "Live"}`,
            cls: "border-forest-200 bg-forest-50 text-forest-800",
          }
        : {
            label: "API Key Not Configured",
            cls: "border-ochre-200 bg-ochre-50 text-ochre-700",
          };

  const remainingToday = aiStatus?.rate_limit?.remaining_today;
  const dailyLimit = aiStatus?.rate_limit?.daily_limit;

  return (
    <AppShell
      title="JARVIS AI"
      subtitle="JARVIS – Your Personal AI Skill Assistant"
      actions={
        <button
          type="button"
          onClick={handleNewChat}
          disabled={sending || isPreviewMode}
          className="btn-primary py-2 text-xs sm:text-sm"
        >
          <MessageSquarePlus className="h-4 w-4" />
          New Chat
        </button>
      }
    >
      <div className="grid gap-5 lg:grid-cols-12 min-h-[600px]">
        {/* Left Chat History Sidebar */}
        <aside className="card flex flex-col overflow-hidden lg:col-span-3">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Chat History
            </span>
            <button
              type="button"
              onClick={handleClearHistory}
              disabled={isPreviewMode || clearingAll || threads.length === 0}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-ink-muted hover:bg-brick-50 hover:text-brick-600 disabled:opacity-40"
              title="Clear all conversations"
            >
              {clearingAll ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Clear
            </button>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto thin-scrollbar p-2.5 max-h-[460px]">
            {threadsLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading history…
              </div>
            ) : threads.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-ink-muted">
                No saved conversations yet. Send a message or click a quick action to start.
              </div>
            ) : (
              threads.map((thread) => {
                const isSelected = thread.id === activeThreadId;
                const isRenaming = renamingId === thread.id;
                return (
                  <div
                    key={thread.id}
                    className={`group rounded-lg px-2.5 py-2 transition-colors ${
                      isSelected
                        ? "bg-forest-50 text-forest-800"
                        : "text-ink-secondary hover:bg-paper-subtle hover:text-ink"
                    }`}
                  >
                    {isRenaming ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveRename(thread.id);
                            if (e.key === "Escape") setRenamingId(null);
                          }}
                          autoFocus
                          className="input py-1 px-2 text-xs"
                          aria-label="Rename conversation"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(thread.id)}
                          disabled={savingRename}
                          className="rounded p-1 text-forest-700 hover:bg-forest-100"
                          title="Save title"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="rounded p-1 text-ink-muted hover:bg-paper"
                          title="Cancel"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveThreadId(thread.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-xs font-semibold">{thread.title}</p>
                          <p className="mt-0.5 text-[10px] text-ink-muted">
                            {thread.message_count ?? 0} msgs · {formatShortTime(thread.updated_at)}
                          </p>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                          <button
                            type="button"
                            onClick={() => handleStartRename(thread)}
                            className="rounded p-1 text-ink-muted hover:bg-white hover:text-forest-700"
                            title="Rename conversation"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteThread(thread.id)}
                            disabled={deletingId === thread.id}
                            className="rounded p-1 text-ink-muted hover:bg-brick-50 hover:text-brick-600"
                            title="Delete conversation"
                          >
                            {deletingId === thread.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="border-t border-line bg-paper-subtle/60 px-4 py-3 text-[11px] text-ink-secondary">
            {isPreviewMode ? (
              <span>Preview mode active — live MySQL &amp; Gemini endpoints disabled.</span>
            ) : aiStatus?.configured ? (
              <span>
                Connected to Google Gemini via backend.
                {typeof remainingToday === "number" && (
                  <strong className="ml-1 text-ink">
                    {remainingToday}/{dailyLimit} left today.
                  </strong>
                )}
              </span>
            ) : (
              <span>
                Backend endpoint ready. Set <code className="font-mono">JARVIS_AI_API_KEY</code> on
                the server to enable live Gemini responses.
              </span>
            )}
          </div>
        </aside>

        {/* Central Chat-First Conversation Area */}
        <section className="card flex flex-col overflow-hidden lg:col-span-9 max-h-[680px] min-h-[540px]">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-5 py-3.5">
            <div className="flex items-center gap-3">
              <JarvisLogo size="sm" />
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  JARVIS – Your Personal AI Skill Assistant
                </h2>
                <p className="text-[11px] text-ink-muted">
                  Powered by Google Gemini · Personalized from your SkillBarter profile · Keys stay server-side
                </p>
              </div>
            </div>
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.cls}`}>
              {badge.label}
            </span>
          </header>

          {!isPreviewMode && !statusLoading && aiStatus && !aiStatus.configured && (
            <div className="flex items-center gap-2.5 border-b border-ochre-200 bg-ochre-50/70 px-5 py-2.5 text-xs text-ochre-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                Google Gemini API key (<code className="font-mono">JARVIS_AI_API_KEY</code>) is not
                configured on the Spring Boot backend. Responses will honestly report unavailable
                until the key is set.
              </span>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto thin-scrollbar bg-paper/45 p-5">
            {/* Persistent welcome greeting when thread is empty */}
            {!messagesLoading && messages.length === 0 && (
              <div className="flex flex-col items-start">
                <span className="mb-1 text-[11px] font-medium text-ink-muted">JARVIS</span>
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-line bg-white px-4 py-3 text-sm leading-relaxed text-ink">
                  {WELCOME_MESSAGE}
                </div>
              </div>
            )}

            {messagesLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading conversation…
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div className="mb-1 flex items-center gap-2 text-[11px] font-medium text-ink-muted">
                    <span>{msg.role === "user" ? "You" : "JARVIS"}</span>
                    {msg.model_used && msg.source !== "error" && (
                      <span className="rounded bg-paper-subtle px-1.5 py-0.5 font-mono text-[10px]">
                        {msg.model_used}
                      </span>
                    )}
                    {msg.created_at && (
                      <span className="text-[10px]">{formatShortTime(msg.created_at)}</span>
                    )}
                  </div>
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "rounded-tr-sm bg-forest-600 text-white"
                        : msg.source === "error"
                          ? "rounded-tl-sm border border-brick-100 bg-brick-50 text-brick-700"
                          : "rounded-tl-sm border border-line bg-white text-ink"
                    }`}
                  >
                    {msg.role === "user" ? msg.text : renderFormattedText(msg.text)}
                  </div>

                  {msg.role === "assistant" && msg.source !== "error" && (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-ink-muted hover:bg-white hover:text-ink"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="h-3 w-3 text-forest-700" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy
                        </>
                      )}
                    </button>
                  )}

                  {msg.source === "error" && msg.retryPayload && (
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() =>
                        handleSend(msg.retryPayload.prompt, {
                          feature: msg.retryPayload.feature,
                          endpoint: msg.retryPayload.endpoint,
                          retry: true,
                        })
                      }
                      className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-brick-100 bg-white px-2.5 py-1 text-[11px] font-semibold text-brick-700 hover:bg-brick-50 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3 w-3" /> Retry
                    </button>
                  )}
                </div>
              ))
            )}

            {sending && (
              <div className="flex flex-col items-start">
                <span className="mb-1 text-[11px] font-medium text-ink-muted">JARVIS</span>
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-line bg-white px-4 py-3 text-xs text-ink-secondary">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-forest-600" />
                  <span>
                    {pendingAction === "ROADMAP"
                      ? "Generating personalized learning roadmap…"
                      : pendingAction === "ASSESSMENT"
                        ? "Preparing skill assessment guide…"
                        : pendingAction === "CAREER_GUIDANCE"
                          ? "Analyzing career paths for your skills…"
                          : pendingAction === "PARTNER_MATCH"
                            ? "Checking your real SkillBarter matches…"
                            : "Thinking with Google Gemini…"}
                  </span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Suggested Actions */}
          <div className="flex items-center gap-2 overflow-x-auto thin-scrollbar border-t border-line bg-paper-subtle/50 px-4 py-2.5">
            {SUGGESTED_ACTIONS.map((action) => (
              <button
                key={action.label}
                type="button"
                disabled={sending}
                onClick={() =>
                  handleSend(action.prompt, {
                    feature: action.feature,
                    endpoint: action.endpoint,
                  })
                }
                className="shrink-0 rounded-full border border-line-strong bg-white px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-forest-400 hover:text-forest-700 disabled:opacity-50"
              >
                {action.label}
              </button>
            ))}
          </div>

          {/* Bottom Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input, { feature: "CHAT", endpoint: "chat" });
            }}
            className="flex items-center gap-2.5 border-t border-line bg-white p-3.5"
          >
            <input
              type="text"
              className="input py-2.5"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask JARVIS about skills, matches, roadmaps, or career paths…"
              disabled={sending}
              aria-label="Message JARVIS"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="btn-primary shrink-0 px-4 py-2.5"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
