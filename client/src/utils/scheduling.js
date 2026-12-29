/**
 * Session Scheduling, 60-Minute Daily Limit & 15-Minute Meeting Link Visibility Rules
 * -----------------------------------------------------------------------------------
 * Frontend enforcement mirrors the planned MySQL backend validation.
 * Final security & enforcement MUST also live on the server.
 */

export const MAX_DAILY_LEARNING_MINUTES = 60;
export const LINK_VISIBILITY_LEAD_MINUTES = 15;

export const WEEK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const SCHEDULE_WORKFLOW_STATUSES = [
  "Availability Pending",
  "Waiting for Partner Availability",
  "Finding Common Time",
  "Learning Plan Pending",
  "Awaiting Student Approval",
  "Confirmed",
  "Reschedule Requested",
];

/**
 * Format integer minutes from midnight (e.g. 1080 -> "18:00")
 */
export function minutesToTime24(mins) {
  const clamped = Math.max(0, Math.min(1440, Math.round(mins)));
  const hh = Math.floor(clamped / 60) % 24;
  const mm = clamped % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/**
 * Compare weekly availability of two students across Monday–Sunday.
 * Supports multiple slots per day.
 * Returns per-day comparison with:
 *  - status: "common" (green) | "partial" (grey) | "none" (red)
 *  - mySlots, partnerSlots, commonSlots
 */
export function computeMutualAvailability(myAvailability = {}, partnerAvailability = {}) {
  const result = {};

  WEEK_DAYS.forEach((day) => {
    const mySlots = (myAvailability[day] || []).filter(
      (s) => s.from && s.to && toMinutes(s.to) > toMinutes(s.from)
    );
    const partnerSlots = (partnerAvailability[day] || []).filter(
      (s) => s.from && s.to && toMinutes(s.to) > toMinutes(s.from)
    );

    const commonRaw = [];
    mySlots.forEach((a) => {
      const aStart = toMinutes(a.from);
      const aEnd = toMinutes(a.to);
      partnerSlots.forEach((b) => {
        const bStart = toMinutes(b.from);
        const bEnd = toMinutes(b.to);
        const start = Math.max(aStart, bStart);
        const end = Math.min(aEnd, bEnd);
        if (end > start) {
          commonRaw.push({
            start,
            end,
            from: minutesToTime24(start),
            to: minutesToTime24(end),
            duration_minutes: end - start,
          });
        }
      });
    });

    // Sort & merge overlapping common slots
    commonRaw.sort((x, y) => x.start - y.start);
    const commonSlots = [];
    commonRaw.forEach((slot) => {
      const last = commonSlots[commonSlots.length - 1];
      if (last && slot.start <= last.end) {
        last.end = Math.max(last.end, slot.end);
        last.to = minutesToTime24(last.end);
        last.duration_minutes = last.end - last.start;
      } else {
        commonSlots.push({ ...slot });
      }
    });

    let status = "none"; // Red: no availability or no overlap
    if (commonSlots.length > 0) status = "common"; // Green: both available
    else if (mySlots.length > 0 || partnerSlots.length > 0) status = "partial"; // Grey: only one available

    result[day] = {
      day,
      status,
      mySlots,
      partnerSlots,
      commonSlots,
    };
  });

  const hasAnyCommon = WEEK_DAYS.some((d) => result[d].commonSlots.length > 0);
  return { byDay: result, hasAnyCommon };
}

/**
 * Find next upcoming local YYYY-MM-DD date matching a weekday name.
 */
export function getNextDateForWeekday(dayName) {
  const targetMap = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
  };
  const now = new Date();
  const target = targetMap[dayName] ?? 1;
  let diff = target - now.getDay();
  if (diff <= 0) diff += 7;
  const next = new Date(now);
  next.setDate(now.getDate() + diff);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(
    next.getDate()
  ).padStart(2, "0")}`;
}

/**
 * Build a proposed weekly schedule strictly inside common slots and capped
 * at MAX_DAILY_LEARNING_MINUTES (60 min/day per student).
 */
export function buildProposedWeeklySchedule({
  comparisonByDay,
  planByDay = {},
  studentAName = "You",
  studentBName = "Partner",
  offeredSkill = "",
  requestedSkill = "",
}) {
  return WEEK_DAYS.map((day) => {
    const info = comparisonByDay[day];
    const assignment = planByDay[day] || { teacher: "NONE", duration_minutes: 60 };

    if (!info || info.commonSlots.length === 0 || assignment.teacher === "NONE") {
      return {
        day,
        date: getNextDateForWeekday(day),
        scheduled: false,
        status: info?.commonSlots?.length ? "Optional / No Session" : "No Common Time",
        teacher_role: "NONE",
        teacher_label: "No session",
        start_time: null,
        end_time: null,
        duration_minutes: 0,
      };
    }

    // Use chosen slot or first common slot
    const chosenSlot =
      info.commonSlots.find((s) => s.from === assignment.start_time) || info.commonSlots[0];
    const maxAllowed = Math.min(MAX_DAILY_LEARNING_MINUTES, chosenSlot.duration_minutes);
    const duration = Math.max(15, Math.min(Number(assignment.duration_minutes || 60), maxAllowed));
    const startTime = chosenSlot.from;
    const endTime = computeEndTime(startTime, duration);
    const isATeaching = assignment.teacher === "A";

    return {
      day,
      date: getNextDateForWeekday(day),
      scheduled: true,
      status: "Proposed",
      teacher_role: assignment.teacher,
      teacher_name: isATeaching ? studentAName : studentBName,
      learner_name: isATeaching ? studentBName : studentAName,
      skill_focus: isATeaching ? offeredSkill : requestedSkill,
      teacher_label: isATeaching
        ? `${studentAName} teaches ${studentBName}`
        : `${studentBName} teaches ${studentAName}`,
      start_time: startTime,
      end_time: endTime,
      duration_minutes: duration,
      available_common_minutes: chosenSlot.duration_minutes,
    };
  });
}

export const SESSION_STATUSES = [
  "Awaiting Schedule",
  "Scheduled",
  "Link Pending",
  "Link Available",
  "In Progress",
  "Completed",
  "Cancelled",
];

export const CERTIFICATE_STATUSES = [
  "Pending",
  "In Progress",
  "Session Scheduled",
  "Awaiting Mentor Approval",
  "Verification Pending",
  "Verified & Approved",
];

/**
 * Convert "YYYY-MM-DD" + "HH:MM" (local timezone) to a Date object.
 */
export function parseLocalDateTime(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return null;
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

/**
 * Add minutes to a "HH:MM" string and return formatted "HH:MM".
 */
export function computeEndTime(startTime, durationMinutes) {
  if (!startTime || !durationMinutes) return "";
  const [hh, mm] = startTime.split(":").map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return "";
  const total = hh * 60 + mm + Number(durationMinutes);
  const endH = Math.floor((total % 1440) / 60);
  const endM = total % 60;
  return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
}

export function formatTime12h(timeStr) {
  if (!timeStr) return "";
  const [hh, mm] = timeStr.split(":").map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return timeStr;
  const period = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${String(mm).padStart(2, "0")} ${period}`;
}

export function toMinutes(timeStr) {
  const [hh, mm] = String(timeStr || "00:00").split(":").map(Number);
  return hh * 60 + mm;
}

/**
 * Calculate total scheduled minutes for a given student on a specific date.
 * Cancelled sessions and an optional excludedSessionId (for rescheduling) are skipped.
 */
export function getStudentDailyMinutes(sessions, studentId, dateStr, excludeSessionId = null) {
  return sessions
    .filter((s) => {
      if (s.status === "Cancelled") return false;
      if (excludeSessionId && s.session_id === excludeSessionId) return false;
      if (s.date !== dateStr) return false;
      return s.student_a_id === studentId || s.student_b_id === studentId;
    })
    .reduce((sum, s) => sum + Number(s.duration_minutes || 0), 0);
}

/**
 * Validate a proposed session against:
 * 1) Maximum 60 minutes per day for Student A AND Student B
 * 2) No overlapping sessions for either student on the same date
 */
export function validateSessionSchedule({
  sessions,
  studentAId,
  studentAName = "You",
  studentBId,
  studentBName = "Partner",
  date,
  startTime,
  durationMinutes,
  excludeSessionId = null,
}) {
  const duration = Number(durationMinutes);
  if (!date || !startTime || !duration || duration <= 0) {
    return { valid: false, error: "Select a valid date, start time, and duration." };
  }

  const startMin = toMinutes(startTime);
  const endMin = startMin + duration;
  if (endMin > 1440) {
    return { valid: false, error: "Session cannot extend past midnight on the selected date." };
  }

  // Daily 60-minute cap for both students
  const studentAMins = getStudentDailyMinutes(sessions, studentAId, date, excludeSessionId);
  const studentBMins = getStudentDailyMinutes(sessions, studentBId, date, excludeSessionId);

  if (studentAMins + duration > MAX_DAILY_LEARNING_MINUTES) {
    const remaining = Math.max(0, MAX_DAILY_LEARNING_MINUTES - studentAMins);
    return {
      valid: false,
      error: `Daily limit exceeded for ${studentAName}: ${studentAMins} min already scheduled on ${date}. You have ${remaining} min remaining (max 60 min/day).`,
    };
  }

  if (studentBMins + duration > MAX_DAILY_LEARNING_MINUTES) {
    const remaining = Math.max(0, MAX_DAILY_LEARNING_MINUTES - studentBMins);
    return {
      valid: false,
      error: `Daily limit exceeded for ${studentBName}: ${studentBMins} min already scheduled on ${date}. Only ${remaining} min remaining (max 60 min/day).`,
    };
  }

  // Overlap check for both students
  const conflicting = sessions.find((s) => {
    if (s.status === "Cancelled") return false;
    if (excludeSessionId && s.session_id === excludeSessionId) return false;
    if (s.date !== date) return false;
    const involvesEither =
      s.student_a_id === studentAId ||
      s.student_b_id === studentAId ||
      s.student_a_id === studentBId ||
      s.student_b_id === studentBId;
    if (!involvesEither) return false;

    const existingStart = toMinutes(s.start_time);
    const existingEnd = existingStart + Number(s.duration_minutes || 0);
    return startMin < existingEnd && endMin > existingStart;
  });

  if (conflicting) {
    return {
      valid: false,
      error: `Time overlap detected with an existing session (${formatTime12h(
        conflicting.start_time
      )} – ${formatTime12h(conflicting.end_time)}) on ${date}.`,
    };
  }

  return {
    valid: true,
    error: "",
    endTime: computeEndTime(startTime, duration),
    studentARemainingAfter: MAX_DAILY_LEARNING_MINUTES - (studentAMins + duration),
    studentBRemainingAfter: MAX_DAILY_LEARNING_MINUTES - (studentBMins + duration),
  };
}

/**
 * Compute real-time meeting link visibility & effective session status
 * strictly enforcing the 15-minute lead-time rule and unpublished-link protection.
 */
export function getSessionLinkVisibility(session, now = new Date()) {
  if (!session) {
    return { canJoin: false, label: "Awaiting Schedule", effectiveStatus: "Awaiting Schedule" };
  }
  if (session.status === "Cancelled") {
    return { canJoin: false, label: "Session Cancelled", effectiveStatus: "Cancelled" };
  }
  if (session.status === "Completed") {
    return { canJoin: false, label: "Session Completed", effectiveStatus: "Completed" };
  }

  const startDate = parseLocalDateTime(session.date, session.start_time);
  if (!startDate) {
    return { canJoin: false, label: "Awaiting Schedule", effectiveStatus: "Awaiting Schedule" };
  }

  const endDate = new Date(startDate.getTime() + Number(session.duration_minutes || 30) * 60000);
  const unlockDate = new Date(startDate.getTime() - LINK_VISIBILITY_LEAD_MINUTES * 60000);
  const unlockTimeLabel = unlockDate.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (now >= endDate) {
    return { canJoin: false, label: "Session Ended", effectiveStatus: "Completed" };
  }

  if (!session.link_published || !session.meeting_link) {
    return {
      canJoin: false,
      label: now >= unlockDate ? "Meeting Link Pending (Admin)" : `Meeting Link Available at ${unlockTimeLabel}`,
      unlockTimeLabel,
      effectiveStatus: "Link Pending",
    };
  }

  if (now < unlockDate) {
    return {
      canJoin: false,
      label: `Meeting Link Available at ${unlockTimeLabel}`,
      unlockTimeLabel,
      effectiveStatus: "Scheduled",
    };
  }

  return {
    canJoin: true,
    label: "Join Learning Session",
    unlockTimeLabel,
    effectiveStatus: now >= startDate ? "In Progress" : "Link Available",
  };
}
