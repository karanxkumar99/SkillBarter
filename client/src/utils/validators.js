/**
 * Frontend validation helpers aligned with the Student Skill-Barter blueprint.
 */

export const ALLOWED_EMAIL_DOMAINS = [".ac.in", ".edu", ".edu.in", ".ac.uk"];

export function isValidCollegeEmail(email) {
  if (!email || typeof email !== "string") return false;
  const trimmed = email.trim().toLowerCase();
  const basicRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!basicRegex.test(trimmed)) return false;
  return ALLOWED_EMAIL_DOMAINS.some((suffix) => trimmed.endsWith(suffix));
}

export function isValidEmailFormat(email) {
  if (!email || typeof email !== "string") return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function getPasswordChecks(password = "") {
  return [
    {
      id: "length",
      label: "Minimum 8 characters",
      passed: password.length >= 8,
    },
    {
      id: "upper",
      label: "At least one uppercase letter (A–Z)",
      passed: /[A-Z]/.test(password),
    },
    {
      id: "lower",
      label: "At least one lowercase letter (a–z)",
      passed: /[a-z]/.test(password),
    },
    {
      id: "number",
      label: "At least one number (0–9)",
      passed: /[0-9]/.test(password),
    },
    {
      id: "special",
      label: "At least one special character (!@#$%^&*…)",
      passed: /[^A-Za-z0-9]/.test(password),
    },
  ];
}

export function validatePassword(password) {
  if (!password) {
    return "Password is required.";
  }
  const failed = getPasswordChecks(password).find((check) => !check.passed);
  return failed ? `Password requirement not met: ${failed.label}.` : null;
}

export const ACADEMIC_YEARS = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
  "5th Year",
  "Postgraduate",
];

export function validateOtp(otp) {
  return /^\d{6}$/.test(String(otp || "").trim());
}

export function formatRelativeDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getInitials(fullName) {
  if (!fullName) return "ST";
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export const SKILL_CATEGORIES = [
  "Technology",
  "Design",
  "Academics",
  "Music",
  "Communication",
  "Business",
  "Other",
];

export const PROFICIENCY_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

export const PROFICIENCY_LABELS = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};
