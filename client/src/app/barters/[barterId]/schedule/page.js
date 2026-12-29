"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  GitCompare,
  List,
  Lock,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Users,
  Video,
  XCircle,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import Avatar from "@/components/ui/Avatar";
import {
  buildProposedWeeklySchedule,
  computeMutualAvailability,
  formatTime12h,
  getSessionLinkVisibility,
  MAX_DAILY_LEARNING_MINUTES,
  toMinutes,
  WEEK_DAYS,
} from "@/utils/scheduling";
import useAuth from "@/hooks/useAuth";

const STEPS = [
  { id: "my-availability", label: "My Availability", short: "1" },
  { id: "partner-availability", label: "Partner Availability", short: "2" },
  { id: "common-slots", label: "Common Slots", short: "3" },
  { id: "learning-plan", label: "Learning Exchange Plan", short: "4" },
  { id: "weekly-schedule", label: "Weekly Schedule", short: "5" },
  { id: "meetings", label: "Meeting Sessions", short: "6" },
];

const WORKFLOW_TONES = {
  "Availability Pending": "border-line-strong bg-paper-subtle text-ink-secondary",
  "Waiting for Partner Availability": "border-ochre-200 bg-ochre-50 text-ochre-700",
  "Finding Common Time": "border-slateTeal-200 bg-slateTeal-50 text-slateTeal-700",
  "Learning Plan Pending": "border-ochre-200 bg-ochre-50 text-ochre-700",
  "Awaiting Student Approval": "border-terra-200 bg-terra-50 text-terra-700",
  Confirmed: "border-forest-200 bg-forest-50 text-forest-800",
  "Reschedule Requested": "border-brick-100 bg-brick-50 text-brick-700",
};

export default function SharedLearningSchedulePage() {
  const params = useParams();
  const barterId = Number(params?.barterId);

  const {
    user,
    barters,
    sessions,
    availabilityByUser,
    learningPlansByBarter,
    saveUserAvailability,
    saveLearningPlan,
    approveLearningPlan,
    rejectLearningPlan,
    showToast,
  } = useAuth();

  const barter = useMemo(
    () => barters.find((b) => b.barter_id === barterId) || null,
    [barters, barterId]
  );

  const myId = user?.user_id || 1;
  const partnerId = barter
    ? barter.direction === "INCOMING"
      ? barter.sender_id
      : barter.receiver_id
    : null;

  const savedMyAvailability = availabilityByUser[myId] || {};
  const partnerAvailability = (partnerId && availabilityByUser[partnerId]) || {};
  const planRecord = learningPlansByBarter[barterId] || {
    workflow_status: "Learning Plan Pending",
    student_a_approved: false,
    student_b_approved: false,
    plan_by_day: {},
  };

  const [activeStep, setActiveStep] = useState("my-availability");
  const [myDraft, setMyDraft] = useState(savedMyAvailability);
  const [planDraft, setPlanDraft] = useState(planRecord.plan_by_day || {});
  const [scheduleView, setScheduleView] = useState("calendar"); // "calendar" | "list"

  useEffect(() => {
    setMyDraft(savedMyAvailability);
  }, [savedMyAvailability]);

  useEffect(() => {
    setPlanDraft(planRecord.plan_by_day || {});
  }, [planRecord.plan_by_day]);

  const comparison = useMemo(
    () => computeMutualAvailability(myDraft, partnerAvailability),
    [myDraft, partnerAvailability]
  );

  const proposedSchedule = useMemo(
    () =>
      barter
        ? buildProposedWeeklySchedule({
            comparisonByDay: comparison.byDay,
            planByDay: planDraft,
            studentAName: user?.full_name || "You",
            studentBName: barter.partner_name,
            offeredSkill: barter.offered_skill,
            requestedSkill: barter.requested_skill,
          })
        : [],
    [barter, comparison.byDay, planDraft, user?.full_name]
  );

  const barterSessions = useMemo(
    () => sessions.filter((s) => s.barter_id === barterId),
    [sessions, barterId]
  );

  const addSlot = (day) => {
    setMyDraft((prev) => ({
      ...prev,
      [day]: [
        ...(prev[day] || []),
        { id: `slot-${Date.now()}-${Math.floor(Math.random() * 999)}`, from: "18:00", to: "19:00" },
      ],
    }));
  };

  const updateSlot = (day, slotId, field, value) => {
    setMyDraft((prev) => ({
      ...prev,
      [day]: (prev[day] || []).map((s) =>
        s.id === slotId ? { ...s, [field]: value } : s
      ),
    }));
  };

  const removeSlot = (day, slotId) => {
    setMyDraft((prev) => ({
      ...prev,
      [day]: (prev[day] || []).filter((s) => s.id !== slotId),
    }));
  };

  const handleSaveAvailability = async () => {
    for (const day of WEEK_DAYS) {
      for (const slot of myDraft[day] || []) {
        if (!slot.from || !slot.to || toMinutes(slot.to) <= toMinutes(slot.from)) {
          showToast(`Fix invalid time range on ${day} (End time must be after Start time).`, "error");
          return;
        }
      }
    }
    try {
      await saveUserAvailability(myId, myDraft, barterId, "You");
      showToast("Weekly availability saved. Common slots recalculated.");
      setActiveStep("common-slots");
    } catch (err) {
      showToast(err.message || "Could not save availability.", "error");
    }
  };

  const handleUpdatePlanDay = (day, updates) => {
    setPlanDraft((prev) => ({
      ...prev,
      [day]: {
        teacher: "NONE",
        duration_minutes: 60,
        start_time: comparison.byDay[day]?.commonSlots?.[0]?.from || "",
        ...(prev[day] || {}),
        ...updates,
      },
    }));
  };

  const handleSavePlan = async () => {
    const hasAnySession = WEEK_DAYS.some((d) => {
      const assign = planDraft[d];
      return assign && assign.teacher !== "NONE" && comparison.byDay[d]?.commonSlots?.length > 0;
    });
    if (!hasAnySession) {
      showToast("Assign at least one common available day before saving the plan.", "error");
      return;
    }
    try {
      await saveLearningPlan(barterId, planDraft);
      showToast("Learning Exchange Plan saved. Awaiting mutual approval.");
      setActiveStep("weekly-schedule");
    } catch (err) {
      showToast(err.message || "Could not save learning plan.", "error");
    }
  };

  if (!barter) {
    return (
      <AppShell title="Shared Learning Schedule">
        <div className="card p-10 text-center">
          <h2 className="text-lg font-semibold text-ink">Barter not found</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Return to My Barters to choose an accepted exchange.
          </p>
          <Link href="/barters" className="btn-primary mt-5">
            Back to My Barters
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={`Shared Schedule · #SB-${barter.barter_id}`}
      subtitle={`${user?.full_name || "You"} ↔ ${barter.partner_name} (${barter.offered_skill} ↔ ${barter.requested_skill})`}
      actions={
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
            WORKFLOW_TONES[planRecord.workflow_status] || WORKFLOW_TONES["Learning Plan Pending"]
          }`}
        >
          {planRecord.workflow_status}
        </span>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/barters"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Barters
        </Link>
        <p className="text-xs text-ink-muted">
          Local preview mode — changes sync locally until backend scheduling APIs are connected.
        </p>
      </div>

      {/* Multi-Step Workflow Progress Bar */}
      <nav
        className="card mb-6 flex items-center gap-1.5 overflow-x-auto thin-scrollbar p-2"
        aria-label="Scheduling workflow steps"
      >
        {STEPS.map((step) => {
          const active = activeStep === step.id;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setActiveStep(step.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-forest-600 text-white"
                  : "text-ink-secondary hover:bg-paper-subtle hover:text-ink"
              }`}
            >
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] ${
                  active ? "bg-white/20 text-white" : "bg-paper-subtle text-ink-muted"
                }`}
              >
                {step.short}
              </span>
              {step.label}
            </button>
          );
        })}
      </nav>

      {/* STEP 1: MY AVAILABILITY */}
      {activeStep === "my-availability" && (
        <section className="card p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-bold text-ink">My Time Availability</h2>
              <p className="text-xs text-ink-secondary">
                Set one or more weekly time slots for each day you can teach or learn.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveAvailability}
              className="btn-primary py-2 text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              Save &amp; Find Common Time
            </button>
          </div>

          <div className="divide-y divide-line">
            {WEEK_DAYS.map((day) => {
              const slots = myDraft[day] || [];
              return (
                <div
                  key={day}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="w-32 shrink-0">
                    <p className="text-sm font-semibold text-ink">{day}</p>
                    <p className="text-[11px] text-ink-muted">
                      {slots.length === 0
                        ? "Unavailable"
                        : `${slots.length} slot${slots.length === 1 ? "" : "s"}`}
                    </p>
                  </div>

                  <div className="flex-1 space-y-2">
                    {slots.map((slot) => (
                      <div key={slot.id} className="flex flex-wrap items-center gap-2">
                        <input
                          type="time"
                          aria-label={`${day} available from`}
                          className="input w-auto py-1.5 text-xs"
                          value={slot.from}
                          onChange={(e) => updateSlot(day, slot.id, "from", e.target.value)}
                        />
                        <span className="text-xs text-ink-muted">to</span>
                        <input
                          type="time"
                          aria-label={`${day} available until`}
                          className="input w-auto py-1.5 text-xs"
                          value={slot.to}
                          onChange={(e) => updateSlot(day, slot.id, "to", e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => removeSlot(day, slot.id)}
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-brick-50 hover:text-brick-600"
                          aria-label={`Remove ${day} slot`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => addSlot(day)}
                    className="btn-secondary shrink-0 py-1.5 px-3 text-xs self-start"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Slot
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* STEP 2: PARTNER AVAILABILITY */}
      {activeStep === "partner-availability" && (
        <section className="card p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-3">
              <Avatar name={barter.partner_name} size="md" />
              <div>
                <h2 className="text-base font-bold text-ink">
                  {barter.partner_name}&apos;s Availability
                </h2>
                <p className="text-xs text-ink-secondary">
                  {barter.partner_college} · Read-only view synced from partner&apos;s schedule
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveStep("common-slots")}
              className="btn-primary py-2 text-xs"
            >
              <GitCompare className="h-3.5 w-3.5" />
              Compare Availability
            </button>
          </div>

          <div className="divide-y divide-line">
            {WEEK_DAYS.map((day) => {
              const slots = partnerAvailability[day] || [];
              return (
                <div key={day} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <span className="w-32 text-sm font-semibold text-ink">{day}</span>
                  <div className="flex flex-1 flex-wrap gap-2">
                    {slots.length === 0 ? (
                      <span className="text-xs text-ink-muted">Unavailable</span>
                    ) : (
                      slots.map((s) => (
                        <span
                          key={s.id}
                          className="rounded-md border border-line bg-paper-subtle px-2.5 py-1 font-mono text-xs text-ink"
                        >
                          {formatTime12h(s.from)} – {formatTime12h(s.to)}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* STEP 3: FIND COMMON AVAILABLE TIME */}
      {activeStep === "common-slots" && (
        <section className="card p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-bold text-ink">Find Common Available Time</h2>
              <p className="text-xs text-ink-secondary">
                Only overlapping slots where both students are available can be scheduled.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 text-forest-700">
                <span className="h-2.5 w-2.5 rounded-full bg-forest-600" />
                Both Available
              </span>
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <span className="h-2.5 w-2.5 rounded-full bg-ink-faint" />
                One Available
              </span>
              <span className="inline-flex items-center gap-1.5 text-brick-600">
                <span className="h-2.5 w-2.5 rounded-full bg-brick-600" />
                No Common Time
              </span>
            </div>
          </div>

          {!comparison.hasAnyCommon && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-brick-100 bg-brick-50 px-4 py-3 text-sm font-medium text-brick-700">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p>No common availability found. Please update your weekly availability.</p>
                <button
                  type="button"
                  onClick={() => setActiveStep("my-availability")}
                  className="mt-1 text-xs font-semibold underline underline-offset-2"
                >
                  Update My Availability
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
              <thead className="border-b border-line bg-paper-subtle/70 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Day</th>
                  <th className="px-4 py-3">My Availability</th>
                  <th className="px-4 py-3">{barter.partner_name.split(" ")[0]}&apos;s Availability</th>
                  <th className="px-4 py-3">Common Available Slots</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {WEEK_DAYS.map((day) => {
                  const row = comparison.byDay[day];
                  const indicator =
                    row.status === "common"
                      ? "bg-forest-600"
                      : row.status === "partial"
                        ? "bg-ink-faint"
                        : "bg-brick-600";
                  return (
                    <tr key={day} className="hover:bg-paper/50">
                      <td className="px-4 py-3.5 font-semibold text-ink">
                        <span className="inline-flex items-center gap-2">
                          <span className={`h-2.5 w-2.5 rounded-full ${indicator}`} />
                          {day}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">
                        {row.mySlots.length === 0
                          ? "—"
                          : row.mySlots.map((s) => `${formatTime12h(s.from)}–${formatTime12h(s.to)}`).join(", ")}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">
                        {row.partnerSlots.length === 0
                          ? "—"
                          : row.partnerSlots
                              .map((s) => `${formatTime12h(s.from)}–${formatTime12h(s.to)}`)
                              .join(", ")}
                      </td>
                      <td className="px-4 py-3.5">
                        {row.commonSlots.length === 0 ? (
                          <span
                            className={`text-xs font-medium ${
                              row.status === "partial" ? "text-ink-muted" : "text-brick-600"
                            }`}
                          >
                            {row.status === "partial" ? "Only one available" : "No common availability"}
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {row.commonSlots.map((s) => (
                              <span
                                key={`${s.from}-${s.to}`}
                                className="rounded-md border border-forest-200 bg-forest-50 px-2.5 py-1 font-mono text-xs font-semibold text-forest-800"
                              >
                                {formatTime12h(s.from)} – {formatTime12h(s.to)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              disabled={!comparison.hasAnyCommon}
              onClick={() => setActiveStep("learning-plan")}
              className="btn-primary text-xs"
            >
              Configure Learning Exchange Plan
            </button>
          </div>
        </section>
      )}

      {/* STEP 4: LEARNING EXCHANGE PLAN */}
      {activeStep === "learning-plan" && (
        <section className="card p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-bold text-ink">Learning Exchange Plan</h2>
              <p className="text-xs text-ink-secondary">
                Customize who teaches each common day. Maximum{" "}
                <strong>{MAX_DAILY_LEARNING_MINUTES} minutes/day</strong> per student.
              </p>
            </div>
            <button
              type="button"
              disabled={!comparison.hasAnyCommon}
              onClick={handleSavePlan}
              className="btn-primary py-2 text-xs"
            >
              Save Plan &amp; Review Schedule
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
              <thead className="border-b border-line bg-paper-subtle/70 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Day</th>
                  <th className="px-4 py-3">Common Slot</th>
                  <th className="px-4 py-3">Teaching Responsibility</th>
                  <th className="px-4 py-3">Duration (Max 60 min)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {WEEK_DAYS.map((day) => {
                  const row = comparison.byDay[day];
                  const hasCommon = row.commonSlots.length > 0;
                  const assign = planDraft[day] || { teacher: "NONE", duration_minutes: 60 };
                  const maxDur = hasCommon
                    ? Math.min(MAX_DAILY_LEARNING_MINUTES, row.commonSlots[0].duration_minutes)
                    : 0;
                  const durationOptions = [15, 30, 45, 60].filter((m) => m <= maxDur);

                  return (
                    <tr key={day} className={hasCommon ? "" : "bg-paper-subtle/40 opacity-70"}>
                      <td className="px-4 py-3.5 font-semibold text-ink">{day}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-forest-700">
                        {hasCommon
                          ? `${formatTime12h(row.commonSlots[0].from)} – ${formatTime12h(
                              row.commonSlots[0].to
                            )}`
                          : "No common time"}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          disabled={!hasCommon}
                          className="input py-1.5 text-xs"
                          value={hasCommon ? assign.teacher : "NONE"}
                          onChange={(e) =>
                            handleUpdatePlanDay(day, { teacher: e.target.value })
                          }
                        >
                          <option value="NONE">Optional / No Session</option>
                          <option value="A">
                            {user?.full_name || "You"} teaches {barter.partner_name} (
                            {barter.offered_skill})
                          </option>
                          <option value="B">
                            {barter.partner_name} teaches {user?.full_name || "You"} (
                            {barter.requested_skill})
                          </option>
                        </select>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          disabled={!hasCommon || assign.teacher === "NONE"}
                          className="input py-1.5 text-xs"
                          value={Math.min(assign.duration_minutes || 60, maxDur || 60)}
                          onChange={(e) =>
                            handleUpdatePlanDay(day, {
                              duration_minutes: Number(e.target.value),
                            })
                          }
                        >
                          {durationOptions.length === 0 ? (
                            <option value={0}>—</option>
                          ) : (
                            durationOptions.map((m) => (
                              <option key={m} value={m}>
                                {m} min
                              </option>
                            ))
                          )}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* STEP 5: PROPOSED WEEKLY SCHEDULE & MUTUAL APPROVAL */}
      {activeStep === "weekly-schedule" && (
        <div className="space-y-6">
          {/* Mutual Approval Banner */}
          <section className="card p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-bold text-ink">Mutual Schedule Approval</h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Both students must approve before weekly sessions become confirmed.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold ${
                      planRecord.student_a_approved
                        ? "border-forest-200 bg-forest-50 text-forest-800"
                        : "border-line-strong bg-white text-ink-secondary"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {user?.full_name || "Student A"}:{" "}
                    {planRecord.student_a_approved ? "Approved" : "Pending"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold ${
                      planRecord.student_b_approved
                        ? "border-forest-200 bg-forest-50 text-forest-800"
                        : "border-line-strong bg-white text-ink-secondary"
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    {barter.partner_name}:{" "}
                    {planRecord.student_b_approved ? "Approved" : "Pending"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    rejectLearningPlan(barterId);
                    showToast("Reschedule request recorded.", "info");
                  }}
                  className="btn-danger py-2 text-xs"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Request Revision
                </button>
                <button
                  type="button"
                  disabled={planRecord.student_a_approved}
                  onClick={() => {
                    approveLearningPlan(barterId, "A", proposedSchedule, barter);
                    showToast("Your approval has been recorded.");
                  }}
                  className="btn-primary py-2 text-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {planRecord.student_a_approved ? "You Approved" : "Approve Plan"}
                </button>
                {!planRecord.student_b_approved && (
                  <button
                    type="button"
                    onClick={() => {
                      approveLearningPlan(barterId, "B", proposedSchedule, barter);
                      showToast("Demo: Partner approval simulated.");
                    }}
                    className="btn-secondary py-2 text-xs"
                    title="Preview helper to simulate partner approval"
                  >
                    Simulate Partner Approval
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* View Toggle */}
          <section className="card p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-ink">
                  Weekly Schedule · Barter #SB-{barter.barter_id}
                </h3>
                <p className="text-xs text-ink-secondary">
                  Generated strictly from mutual availability and your exchange plan.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-line bg-paper-subtle p-1">
                <button
                  type="button"
                  onClick={() => setScheduleView("calendar")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold ${
                    scheduleView === "calendar"
                      ? "bg-white text-ink shadow-sm"
                      : "text-ink-muted"
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Calendar
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleView("list")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold ${
                    scheduleView === "list"
                      ? "bg-white text-ink shadow-sm"
                      : "text-ink-muted"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  List
                </button>
              </div>
            </div>

            {scheduleView === "calendar" ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
                {proposedSchedule.map((item) => (
                  <div
                    key={item.day}
                    className={`rounded-xl border p-3.5 ${
                      item.scheduled
                        ? item.teacher_role === "A"
                          ? "border-forest-200 bg-forest-50/60"
                          : "border-terra-200 bg-terra-50/60"
                        : "border-line bg-paper-subtle/50"
                    }`}
                  >
                    <p className="text-xs font-bold text-ink">{item.day}</p>
                    <p className="text-[10px] font-mono text-ink-muted">{item.date}</p>
                    {item.scheduled ? (
                      <div className="mt-3 space-y-1 text-[11px]">
                        <p className="font-mono font-semibold text-ink">
                          {formatTime12h(item.start_time)} – {formatTime12h(item.end_time)}
                        </p>
                        <p className="font-medium text-ink-secondary">{item.teacher_label}</p>
                        <span className="inline-block rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-ink-muted border border-line">
                          {item.duration_minutes} min
                        </span>
                      </div>
                    ) : (
                      <p className="mt-3 text-[11px] text-ink-muted">No session</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-line rounded-xl border border-line overflow-hidden">
                {proposedSchedule.map((item) => (
                  <div
                    key={item.day}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-28 font-semibold text-ink">{item.day}</span>
                      <span className="font-mono text-xs text-ink-muted">{item.date}</span>
                    </div>
                    {item.scheduled ? (
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="font-mono font-semibold text-forest-800">
                          {formatTime12h(item.start_time)} – {formatTime12h(item.end_time)} ({item.duration_minutes} min)
                        </span>
                        <span className="font-medium text-ink-secondary">
                          {item.teacher_label}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-ink-muted">No session</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* STEP 6: MEETING SESSIONS (Admin-managed links + 15-min rule) */}
      {activeStep === "meetings" && (
        <section className="card p-6">
          <div className="mb-4 flex items-start justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-bold text-ink">
                Meeting Sessions · Barter #SB-{barter.barter_id}
              </h2>
              <p className="text-xs text-ink-secondary">
                Links are created and published exclusively by the SkillBarter Admin team and
                unlock 15 minutes before each session.
              </p>
            </div>
            <ShieldCheck className="h-5 w-5 text-forest-600 shrink-0" />
          </div>

          {barterSessions.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-secondary">
              No sessions confirmed yet. Complete mutual approval on Step 5 to generate recurring sessions.
            </p>
          ) : (
            <div className="space-y-3">
              {barterSessions.map((ses) => {
                const vis = getSessionLinkVisibility(ses);
                return (
                  <div
                    key={ses.session_id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-paper/60 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-forest-700">
                          {ses.session_id}
                        </span>
                        <span className="rounded-full border border-line-strong bg-white px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                          {vis.effectiveStatus}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-ink">
                        {ses.skill_exchanged}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-2 text-xs text-ink-muted">
                        <Clock className="h-3.5 w-3.5" />
                        {ses.date} · {formatTime12h(ses.start_time)} –{" "}
                        {formatTime12h(ses.end_time)} ({ses.duration_minutes} min)
                      </p>
                    </div>

                    {vis.canJoin ? (
                      <a
                        href={ses.meeting_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary shrink-0 px-4 py-2 text-xs"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Join Learning Session
                      </a>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-medium text-ink-secondary">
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
      )}
    </AppShell>
  );
}
