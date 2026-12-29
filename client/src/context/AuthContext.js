"use client";

import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import api, {
  isApiConfigured,
  isPreviewModeEnabled,
  setUnauthorizedHandler,
  tokenStorage,
} from "@/services/api";
import {
  MOCK_AVAILABILITY_BY_USER,
  MOCK_BARTERS,
  MOCK_CERTIFICATES,
  MOCK_CURRENT_USER,
  MOCK_LEARNING_PLANS_BY_BARTER,
  MOCK_MESSAGES,
  MOCK_MY_SKILLS,
  MOCK_NOTIFICATIONS,
  MOCK_REVIEWS,
  MOCK_SESSIONS,
  MOCK_WALLET_TRANSACTIONS,
} from "@/services/mockData";
import { computeEndTime } from "@/utils/scheduling";

export const AuthContext = createContext(null);

const PREVIEW_SESSION_KEY = "skillbarter_preview_session";
const LOGGED_OUT_FLAG_KEY = "skillbarter_logged_out";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [mode, setMode] = useState("preview"); // "live" | "preview"

  // Frontend local state used in preview mode so every workflow is genuinely interactive
  const [skills, setSkills] = useState(isPreviewModeEnabled() ? MOCK_MY_SKILLS : []);
  const [barters, setBarters] = useState(isPreviewModeEnabled() ? MOCK_BARTERS : []);
  const [sessions, setSessions] = useState(isPreviewModeEnabled() ? MOCK_SESSIONS : []);
  const [availabilityByUser, setAvailabilityByUser] = useState(
    isPreviewModeEnabled() ? MOCK_AVAILABILITY_BY_USER : {}
  );
  const [learningPlansByBarter, setLearningPlansByBarter] = useState(
    isPreviewModeEnabled() ? MOCK_LEARNING_PLANS_BY_BARTER : {}
  );
  const [notifications, setNotifications] = useState(
    isPreviewModeEnabled() ? MOCK_NOTIFICATIONS : []
  );
  const [certificates, setCertificates] = useState(
    isPreviewModeEnabled() ? MOCK_CERTIFICATES : []
  );
  const [messagesByBarter, setMessagesByBarter] = useState(
    isPreviewModeEnabled() ? MOCK_MESSAGES : {}
  );
  const [reviews, setReviews] = useState(isPreviewModeEnabled() ? MOCK_REVIEWS : []);
  const [transactions, setTransactions] = useState(
    isPreviewModeEnabled() ? MOCK_WALLET_TRANSACTIONS : []
  );
  const [pendingRegistration, setPendingRegistration] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, variant = "success") => {
    setToast({ id: Date.now(), message, variant });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const logout = useCallback(() => {
    tokenStorage.clear();
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(PREVIEW_SESSION_KEY);
      window.sessionStorage.setItem(LOGGED_OUT_FLAG_KEY, "1");
    }
    setUser(null);
    setIsAuthenticated(false);
    setMode(isApiConfigured() ? "live" : "preview");
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      showToast("Your session expired. Please sign in again.", "error");
    });
  }, [logout, showToast]);

  const loadLiveStudentData = useCallback(async () => {
    try {
      const [me, mySkills, myBarters, myNotifs, myWallet, myCerts] = await Promise.all([
        api.profile.me(),
        api.skills.list().catch(() => []),
        api.barter.list().catch(() => []),
        api.notifications.list().catch(() => []),
        api.profile.wallet().catch(() => null),
        api.certificates.list().catch(() => []),
      ]);
      setUser(me);
      setIsAuthenticated(true);
      setMode("live");
      setCertificates(
        Array.isArray(myCerts)
          ? myCerts.map((c) => ({
              id: c.id,
              certificate_id: c.certificateCode ?? c.certificate_id,
              barter_id: c.barterId ?? c.barter_id,
              student_name: me.full_name,
              college_name: me.college_name || "",
              skill_name: c.skillName ?? c.skill_name,
              mentor_name: c.mentorName ?? `Mentor #${c.mentorId ?? ""}`,
              mentor_college: "",
              total_sessions: c.totalSessions ?? c.total_sessions ?? 1,
              completion_date: c.issuedAt ?? c.completion_date ?? null,
              status: c.status,
              reason:
                c.status === "Verified & Approved"
                  ? "Verified by backend."
                  : `Current status: ${c.status}. Download unlocks after verification.`,
            }))
          : []
      );
      setSkills(
        Array.isArray(mySkills)
          ? mySkills.map((s) => ({
              skill_id: s.id ?? s.skill_id,
              user_id: s.userId ?? s.user_id,
              skill_name: s.skillName ?? s.skill_name,
              category: s.category,
              skill_type: s.skillType ?? s.skill_type,
              proficiency: s.proficiency,
              availability: s.availabilityNote ?? s.availability ?? "",
            }))
          : []
      );
      setBarters(Array.isArray(myBarters) ? myBarters : []);
      setNotifications(
        Array.isArray(myNotifs)
          ? myNotifs.map((n) => ({
              id: n.id,
              type: n.type,
              title: n.title,
              body: n.body,
              href: n.href || "/notifications",
              read: Boolean(n.read),
              time: n.createdAt ? new Date(n.createdAt).toLocaleString() : "",
            }))
          : []
      );
      if (myWallet && Array.isArray(myWallet.transactions)) {
        setTransactions(
          myWallet.transactions.map((t) => ({
            id: t.id,
            type: t.txType ?? t.type,
            title: t.title,
            subtitle: t.subtitle,
            amount: t.amount,
            balance_after: t.balanceAfter ?? t.balance_after,
            created_at: t.createdAt ?? t.created_at,
          }))
        );
      }
    } catch {
      tokenStorage.clear();
      setUser(null);
      setIsAuthenticated(false);
    }
  }, []);

  // Restore session on mount
  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const token = tokenStorage.get();
        const savedPreview =
          typeof window !== "undefined"
            ? window.localStorage.getItem(PREVIEW_SESSION_KEY)
            : null;
        const explicitlyLoggedOut =
          typeof window !== "undefined"
            ? window.sessionStorage.getItem(LOGGED_OUT_FLAG_KEY) === "1"
            : false;

        if (token && isApiConfigured()) {
          await loadLiveStudentData();
        } else if (savedPreview && isPreviewModeEnabled()) {
          const parsed = JSON.parse(savedPreview);
          if (active) {
            setUser(parsed);
            setIsAuthenticated(true);
            setMode("preview");
          }
        } else if (!isApiConfigured() && isPreviewModeEnabled() && !explicitlyLoggedOut) {
          if (active) {
            setUser(MOCK_CURRENT_USER);
            setIsAuthenticated(true);
            setMode("preview");
          }
          if (typeof window !== "undefined") {
            window.localStorage.setItem(PREVIEW_SESSION_KEY, JSON.stringify(MOCK_CURRENT_USER));
          }
        } else if (active) {
          setMode(isApiConfigured() ? "live" : "preview");
        }
      } catch {
        // Ignore parse/storage errors
      } finally {
        if (active) setIsLoading(false);
      }
    }
    restore();
    return () => {
      active = false;
    };
  }, [loadLiveStudentData]);

  const startPreviewSession = useCallback(
    (overrides = {}) => {
      const previewUser = { ...MOCK_CURRENT_USER, ...overrides };
      setUser(previewUser);
      setIsAuthenticated(true);
      setMode("preview");
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(LOGGED_OUT_FLAG_KEY);
        window.localStorage.setItem(PREVIEW_SESSION_KEY, JSON.stringify(previewUser));
      }
      return previewUser;
    },
    []
  );

  const startLiveSession = useCallback(
    (token, userData) => {
      tokenStorage.set(token);
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(LOGGED_OUT_FLAG_KEY);
      }
      setUser(userData);
      setIsAuthenticated(true);
      setMode("live");
      loadLiveStudentData();
    },
    [loadLiveStudentData]
  );

  const updateUserProfile = useCallback(
    (updates) => {
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, ...updates };
        if (mode === "preview" && typeof window !== "undefined") {
          window.localStorage.setItem(PREVIEW_SESSION_KEY, JSON.stringify(next));
        }
        return next;
      });
    },
    [mode]
  );

  // Skill state helpers (local preview state)
  const addSkillLocal = useCallback((skill) => {
    const newSkill = {
      ...skill,
      skill_id: Date.now(),
      user_id: user?.user_id || 1,
    };
    setSkills((prev) => [newSkill, ...prev]);
    return newSkill;
  }, [user?.user_id]);

  const updateSkillLocal = useCallback((skillId, updates) => {
    setSkills((prev) =>
      prev.map((item) => (item.skill_id === skillId ? { ...item, ...updates } : item))
    );
  }, []);

  const deleteSkillLocal = useCallback((skillId) => {
    setSkills((prev) => prev.filter((item) => item.skill_id !== skillId));
  }, []);

  // Barter state helpers (local preview state)
  const createBarterLocal = useCallback((proposal) => {
    const newBarter = {
      barter_id: Math.floor(600 + Math.random() * 390),
      sender_id: user?.user_id || 1,
      status: "PENDING",
      direction: "OUTGOING",
      completed_sessions: 0,
      meeting_link: null,
      created_at: new Date().toISOString(),
      checklist: [
        { id: "c1", label: "Intro & learning goals alignment", done: false },
        { id: "c2", label: "Core skill session", done: false },
        { id: "c3", label: "Wrap-up & mutual rating", done: false },
      ],
      ...proposal,
    };
    setBarters((prev) => [newBarter, ...prev]);
    return newBarter;
  }, [user?.user_id]);

  const updateBarterStatusLocal = useCallback((barterId, status, meetingLink = null) => {
    setBarters((prev) =>
      prev.map((item) =>
        item.barter_id === Number(barterId)
          ? {
              ...item,
              status,
              meeting_link: meetingLink || item.meeting_link,
            }
          : item
      )
    );
  }, []);

  const toggleChecklistLocal = useCallback((barterId, itemId) => {
    setBarters((prev) =>
      prev.map((item) => {
        if (item.barter_id !== Number(barterId)) return item;
        const nextChecklist = (item.checklist || []).map((c) =>
          c.id === itemId ? { ...c, done: !c.done } : c
        );
        const completedCount = nextChecklist.filter((c) => c.done).length;
        return {
          ...item,
          checklist: nextChecklist,
          completed_sessions: Math.min(item.total_sessions, completedCount),
        };
      })
    );
  }, []);

  const appendMessageLocal = useCallback(
    (barterId, text, incoming = null) => {
      const id = Number(barterId);
      const msg = incoming
        ? {
            message_id: incoming.message_id || Date.now(),
            barter_id: id,
            sender_id: incoming.sender_id,
            sender_name: incoming.sender_name || "Partner",
            message_text: incoming.message_text || text,
            sent_at: incoming.sent_at || new Date().toISOString(),
          }
        : {
            message_id: Date.now(),
            barter_id: id,
            sender_id: user?.user_id || 1,
            sender_name: user?.full_name || "You",
            message_text: text,
            sent_at: new Date().toISOString(),
          };
      setMessagesByBarter((prev) => ({
        ...prev,
        [id]: [...(prev[id] || []), msg],
      }));
      return msg;
    },
    [user?.full_name, user?.user_id]
  );

  const addNotification = useCallback((item) => {
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        time: "Just now",
        read: false,
        href: "/notifications",
        ...item,
      },
      ...prev,
    ]);
  }, []);

  const markNotificationRead = useCallback((id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const saveUserAvailability = useCallback(
    async (userId, weeklyAvailability, barterId = null, actorLabel = "You") => {
      if (mode === "live") {
        const sanitized = {};
        Object.entries(weeklyAvailability || {}).forEach(([day, slots]) => {
          sanitized[day] = (slots || []).map(({ from, to }) => ({ from, to }));
        });
        await api.availability.save(sanitized);
      }
      setAvailabilityByUser((prev) => ({
        ...prev,
        [userId]: weeklyAvailability,
      }));
      if (barterId) {
        setLearningPlansByBarter((prev) => {
          const existing = prev[barterId];
          if (!existing) return prev;
          const wasConfirmed = existing.workflow_status === "Confirmed";
          return {
            ...prev,
            [barterId]: {
              ...existing,
              workflow_status: wasConfirmed ? "Reschedule Requested" : "Finding Common Time",
              student_a_approved: false,
              student_b_approved: false,
            },
          };
        });
      }
      addNotification({
        type: "AVAILABILITY_UPDATED",
        title:
          actorLabel === "You"
            ? "Your weekly availability updated"
            : `${actorLabel} updated availability`,
        body: barterId
          ? `Common time slots recalculated for Barter #SB-${barterId}. Mutual re-approval is required if a schedule was confirmed.`
          : "Weekly time slots saved.",
        href: barterId ? `/barters/${barterId}/schedule` : "/barters",
      });
    },
    [addNotification, mode]
  );

  const saveLearningPlan = useCallback(
    async (barterId, planByDay) => {
      if (mode === "live") {
        await api.sessions.saveLearningPlan(barterId, {
          plan_json: JSON.stringify(planByDay),
        });
      }
      setLearningPlansByBarter((prev) => ({
        ...prev,
        [barterId]: {
          workflow_status: "Awaiting Student Approval",
          student_a_approved: false,
          student_b_approved: false,
          plan_by_day: planByDay,
        },
      }));
      addNotification({
        type: "LEARNING_PLAN_PROPOSED",
        title: `Learning exchange plan updated · #SB-${barterId}`,
        body: "Teaching responsibilities updated. Both students must approve before sessions lock in.",
        href: `/barters/${barterId}/schedule`,
      });
    },
    [addNotification, mode]
  );

  const approveLearningPlan = useCallback(
    async (barterId, role, proposedSchedule = [], barterInfo = null) => {
      if (mode === "live") {
        await api.sessions.approveLearningPlan(barterId, {});
      }
      setLearningPlansByBarter((prev) => {
        const current = prev[barterId] || {
          workflow_status: "Awaiting Student Approval",
          student_a_approved: false,
          student_b_approved: false,
          plan_by_day: {},
        };
        const nextA = role === "A" ? true : current.student_a_approved;
        const nextB = role === "B" ? true : current.student_b_approved;
        const bothApproved = nextA && nextB;

        if (bothApproved && barterInfo) {
          const generated = proposedSchedule
            .filter((item) => item.scheduled)
            .map((item, idx) => ({
              session_id: `SES-${barterId}-${idx + 1}`,
              barter_id: Number(barterId),
              student_a_id: user?.user_id || 1,
              student_a_name: user?.full_name || "You",
              student_b_id:
                barterInfo.direction === "INCOMING"
                  ? barterInfo.sender_id
                  : barterInfo.receiver_id,
              student_b_name: barterInfo.partner_name,
              teacher_name: item.teacher_name,
              learner_name: item.learner_name,
              skill_exchanged: `${item.skill_focus} (${item.teacher_label})`,
              date: item.date,
              start_time: item.start_time,
              end_time: item.end_time,
              duration_minutes: item.duration_minutes,
              meeting_provider: "Google Meet",
              meeting_link: "",
              link_published: false,
              status: "Link Pending",
            }));

          setSessions((prevSessions) => [
            ...prevSessions.filter(
              (s) => !(s.barter_id === Number(barterId) && s.status === "Link Pending")
            ),
            ...generated,
          ]);
        }

        addNotification({
          type: bothApproved ? "SCHEDULE_CONFIRMED" : "PLAN_APPROVED",
          title: bothApproved
            ? `Weekly schedule confirmed · #SB-${barterId}`
            : `Approval recorded · #SB-${barterId}`,
          body: bothApproved
            ? "Both students approved the learning exchange plan. Admin-managed meeting links will publish before each session."
            : "Waiting for the other student to approve the weekly schedule.",
          href: `/barters/${barterId}/schedule`,
        });

        return {
          ...prev,
          [barterId]: {
            ...current,
            student_a_approved: nextA,
            student_b_approved: nextB,
            workflow_status: bothApproved ? "Confirmed" : "Awaiting Student Approval",
          },
        };
      });
    },
    [addNotification, mode, user?.full_name, user?.user_id]
  );

  const rejectLearningPlan = useCallback(
    (barterId) => {
      setLearningPlansByBarter((prev) => ({
        ...prev,
        [barterId]: {
          ...(prev[barterId] || { plan_by_day: {} }),
          student_a_approved: false,
          student_b_approved: false,
          workflow_status: "Reschedule Requested",
        },
      }));
      addNotification({
        type: "PLAN_REJECTED",
        title: `Reschedule requested · #SB-${barterId}`,
        body: "One student requested changes to the weekly learning plan.",
        href: `/barters/${barterId}/schedule`,
      });
    },
    [addNotification]
  );

  const scheduleSessionLocal = useCallback(
    (sessionPayload) => {
      const created = {
        session_id: `SES-${Math.floor(1100 + Math.random() * 8800)}`,
        end_time: computeEndTime(sessionPayload.start_time, sessionPayload.duration_minutes),
        meeting_provider: "Google Meet",
        meeting_link: "",
        link_published: false,
        status: "Link Pending",
        ...sessionPayload,
      };
      setSessions((prev) => [created, ...prev]);
      addNotification({
        type: "SESSION_SCHEDULED",
        title: `Session scheduled · ${created.date}`,
        body: `${created.skill_exchanged} (${created.start_time}–${created.end_time}, ${created.duration_minutes} min). Meeting link will be published by Admin.`,
        href: "/barters",
      });
      return created;
    },
    [addNotification]
  );

  const rescheduleSessionLocal = useCallback(
    (sessionId, updates) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.session_id !== sessionId) return s;
          const duration = Number(updates.duration_minutes ?? s.duration_minutes);
          const start = updates.start_time ?? s.start_time;
          return {
            ...s,
            ...updates,
            start_time: start,
            duration_minutes: duration,
            end_time: computeEndTime(start, duration),
            status: s.link_published ? "Scheduled" : "Link Pending",
          };
        })
      );
      addNotification({
        type: "SESSION_RESCHEDULED",
        title: `Session ${sessionId} rescheduled`,
        body: `Updated to ${updates.date || ""} at ${updates.start_time || ""}.`,
        href: "/barters",
      });
    },
    [addNotification]
  );

  const cancelSessionLocal = useCallback(
    (sessionId) => {
      setSessions((prev) =>
        prev.map((s) => (s.session_id === sessionId ? { ...s, status: "Cancelled" } : s))
      );
      addNotification({
        type: "SESSION_CANCELLED",
        title: `Session ${sessionId} cancelled`,
        body: "The scheduled learning session has been cancelled.",
        href: "/barters",
      });
    },
    [addNotification]
  );

  const publishMeetingLinkLocal = useCallback(
    (sessionId, { meeting_link, meeting_provider, link_published }) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.session_id === sessionId
            ? {
                ...s,
                meeting_link,
                meeting_provider: meeting_provider || s.meeting_provider,
                link_published,
                status: link_published ? "Scheduled" : "Link Pending",
              }
            : s
        )
      );
      if (link_published) {
        addNotification({
          type: "LINK_PUBLISHED",
          title: "Meeting link published by Admin",
          body: `Session ${sessionId} now has an admin-managed ${meeting_provider || "meeting"} link. Visible 15 min before start.`,
          href: "/barters",
        });
      }
    },
    [addNotification]
  );

  const updateCertificateStatusLocal = useCallback(
    (certificateId, status) => {
      const reasons = {
        Pending: "Barter request must be accepted and scheduled before eligibility begins.",
        "In Progress": "Learning sessions are currently underway.",
        "Session Scheduled": "Complete all scheduled learning sessions and mentor approval to unlock.",
        "Awaiting Mentor Approval": "Sessions completed; awaiting partner/mentor confirmation.",
        "Verification Pending": "Awaiting final backend verification and official PDF signing.",
        "Verified & Approved": "Approved in Admin preview mode. Production verification requires backend signing.",
      };
      setCertificates((prev) =>
        prev.map((c) =>
          c.certificate_id === certificateId
            ? {
                ...c,
                status,
                reason: reasons[status] || "",
                completion_date:
                  status === "Verified & Approved" && !c.completion_date
                    ? new Date().toISOString()
                    : c.completion_date,
              }
            : c
        )
      );
      addNotification({
        type: "CERTIFICATE_STATUS",
        title: `Certificate ${certificateId} updated`,
        body: `Status changed to ${status}.`,
        href: "/certificates",
      });
    },
    [addNotification]
  );

  const completeBarterLocal = useCallback(
    (barterId, { rating, comment }) => {
      const id = Number(barterId);
      const target = barters.find((b) => b.barter_id === id);
      updateBarterStatusLocal(id, "COMPLETED");

      // Record review (DO NOT mutate credit balances randomly on frontend-only actions)
      const newReview = {
        review_id: Date.now(),
        barter_id: id,
        reviewer_id: user?.user_id || 1,
        reviewer_name: user?.full_name || "You",
        reviewer_college: user?.college_name || "",
        reviewee_id: target?.receiver_id === user?.user_id ? target?.sender_id : target?.receiver_id,
        rating,
        comment,
        created_at: new Date().toISOString(),
      };
      setReviews((prev) => [newReview, ...prev]);

      addNotification({
        type: "SESSION_COMPLETED",
        title: `Barter #SB-${id} marked complete`,
        body: "Review recorded. Credit transfers and certificate verification await backend processing.",
        href: "/certificates",
      });
    },
    [addNotification, barters, updateBarterStatusLocal, user]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated,
      isLoading,
      mode,
      isPreviewMode: mode === "preview",
      skills,
      barters,
      sessions,
      availabilityByUser,
      learningPlansByBarter,
      notifications,
      unreadNotificationsCount,
      certificates,
      messagesByBarter,
      reviews,
      transactions,
      pendingRegistration,
      setPendingRegistration,
      toast,
      showToast,
      dismissToast,
      startPreviewSession,
      startLiveSession,
      logout,
      updateUserProfile,
      addSkillLocal,
      updateSkillLocal,
      deleteSkillLocal,
      createBarterLocal,
      updateBarterStatusLocal,
      toggleChecklistLocal,
      appendMessageLocal,
      completeBarterLocal,
      scheduleSessionLocal,
      rescheduleSessionLocal,
      cancelSessionLocal,
      saveUserAvailability,
      saveLearningPlan,
      approveLearningPlan,
      rejectLearningPlan,
      publishMeetingLinkLocal,
      updateCertificateStatusLocal,
      addNotification,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      user,
      isAuthenticated,
      isLoading,
      mode,
      skills,
      barters,
      sessions,
      availabilityByUser,
      learningPlansByBarter,
      notifications,
      unreadNotificationsCount,
      certificates,
      messagesByBarter,
      reviews,
      transactions,
      pendingRegistration,
      toast,
      showToast,
      dismissToast,
      startPreviewSession,
      startLiveSession,
      logout,
      updateUserProfile,
      addSkillLocal,
      updateSkillLocal,
      deleteSkillLocal,
      createBarterLocal,
      updateBarterStatusLocal,
      toggleChecklistLocal,
      appendMessageLocal,
      completeBarterLocal,
      scheduleSessionLocal,
      rescheduleSessionLocal,
      cancelSessionLocal,
      saveUserAvailability,
      saveLearningPlan,
      approveLearningPlan,
      rejectLearningPlan,
      publishMeetingLinkLocal,
      updateCertificateStatusLocal,
      addNotification,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
