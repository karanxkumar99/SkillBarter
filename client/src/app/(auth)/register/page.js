"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  MailCheck,
} from "lucide-react";
import api, { isPreviewModeEnabled } from "@/services/api";
import {
  ACADEMIC_YEARS,
  getPasswordChecks,
  isValidCollegeEmail,
  isValidEmailFormat,
  validatePassword,
} from "@/utils/validators";
import useAuth from "@/hooks/useAuth";

function RequiredMark() {
  return (
    <span className="ml-0.5 text-brick-600" aria-hidden="true">
      *
    </span>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const { setPendingRegistration } = useAuth();

  const [form, setForm] = useState({
    full_name: "",
    college_email: "",
    college_name: "",
    branch: "",
    academic_year: "",
    password: "",
    confirm_password: "",
  });
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const passwordChecks = useMemo(
    () => getPasswordChecks(form.password),
    [form.password]
  );
  const allPasswordRulesMet = passwordChecks.every((c) => c.passed);

  const errors = useMemo(() => {
    const next = {};
    if (!form.full_name.trim()) {
      next.full_name = "Full Name is required.";
    } else if (form.full_name.trim().length < 2) {
      next.full_name = "Enter at least 2 characters.";
    }

    if (!form.college_email.trim()) {
      next.college_email = "College Email is required.";
    } else if (!isValidEmailFormat(form.college_email)) {
      next.college_email = "Enter a valid email address format.";
    } else if (!isValidCollegeEmail(form.college_email)) {
      next.college_email =
        "Use an academic email ending in .ac.in or .edu (subject to backend verification).";
    }

    if (!form.college_name.trim()) {
      next.college_name = "College Name is required.";
    }

    if (!form.branch.trim()) {
      next.branch = "Branch is required.";
    }

    if (!form.academic_year) {
      next.academic_year = "Academic Year is required.";
    }

    const pwdErr = validatePassword(form.password);
    if (pwdErr) next.password = pwdErr;

    if (!form.confirm_password) {
      next.confirm_password = "Confirm Password is required.";
    } else if (form.confirm_password !== form.password) {
      next.confirm_password = "Passwords do not match.";
    }

    return next;
  }, [form]);

  const isFormValid = Object.keys(errors).length === 0;

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setTouched((prev) => ({ ...prev, [key]: true }));
    if (apiError) setApiError("");
  };

  const markTouched = (key) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
  };

  const touchAll = () => {
    setTouched({
      full_name: true,
      college_email: true,
      college_name: true,
      branch: true,
      academic_year: true,
      password: true,
      confirm_password: true,
    });
  };

  const buildPayload = () => ({
    full_name: form.full_name.trim(),
    college_email: form.college_email.trim().toLowerCase(),
    college_name: form.college_name.trim(),
    branch_year: `${form.branch.trim()} · ${form.academic_year}`,
    branch: form.branch.trim(),
    academic_year: form.academic_year,
    password: form.password,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    touchAll();
    setApiError("");
    if (!isFormValid) return;

    const payload = buildPayload();
    setSubmitting(true);
    try {
      await api.auth.register(payload);
      if (isPreviewModeEnabled()) {
        setPendingRegistration({ ...payload, otpSentLive: true });
        router.push(`/verify-otp?email=${encodeURIComponent(payload.college_email)}`);
      } else {
        router.push("/login?registered=1");
      }
    } catch (err) {
      setApiError(err.message);
      setPendingRegistration({ ...payload, otpSentLive: false });
    } finally {
      setSubmitting(false);
    }
  };

  const handleContinuePreviewOtp = () => {
    touchAll();
    if (!isFormValid) return;
    const { password, ...safePayload } = buildPayload();
    void password;
    setPendingRegistration({ ...safePayload, otpSentLive: false });
    router.push(`/verify-otp?email=${encodeURIComponent(safePayload.college_email)}`);
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Create your student account
      </h1>
      <p className="mt-1.5 text-sm text-ink-secondary">
        All fields marked with <span className="font-semibold text-brick-600">*</span> are required.
        College email verification is completed by the backend.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        {/* Full Name */}
        <div>
          <label htmlFor="reg-name" className="label">
            Full Name
            <RequiredMark />
          </label>
          <input
            id="reg-name"
            name="full_name"
            type="text"
            autoComplete="name"
            required
            className={`input ${
              touched.full_name && errors.full_name
                ? "border-brick-600 focus:border-brick-600 focus:ring-brick-100"
                : ""
            }`}
            value={form.full_name}
            onChange={(e) => update("full_name", e.target.value)}
            onBlur={() => markTouched("full_name")}
          />
          {touched.full_name && errors.full_name && (
            <p className="mt-1 text-xs text-brick-600">{errors.full_name}</p>
          )}
        </div>

        {/* College Email */}
        <div>
          <label htmlFor="reg-email" className="label">
            College Email
            <RequiredMark />
          </label>
          <input
            id="reg-email"
            name="college_email"
            type="email"
            autoComplete="email"
            required
            className={`input ${
              touched.college_email && errors.college_email
                ? "border-brick-600 focus:border-brick-600 focus:ring-brick-100"
                : ""
            }`}
            value={form.college_email}
            onChange={(e) => update("college_email", e.target.value)}
            onBlur={() => markTouched("college_email")}
          />
          {touched.college_email && errors.college_email && (
            <p className="mt-1 text-xs text-brick-600">{errors.college_email}</p>
          )}
        </div>

        {/* College Name */}
        <div>
          <label htmlFor="reg-college" className="label">
            College Name
            <RequiredMark />
          </label>
          <input
            id="reg-college"
            name="college_name"
            type="text"
            autoComplete="organization"
            required
            className={`input ${
              touched.college_name && errors.college_name
                ? "border-brick-600 focus:border-brick-600 focus:ring-brick-100"
                : ""
            }`}
            value={form.college_name}
            onChange={(e) => update("college_name", e.target.value)}
            onBlur={() => markTouched("college_name")}
          />
          {touched.college_name && errors.college_name && (
            <p className="mt-1 text-xs text-brick-600">{errors.college_name}</p>
          )}
        </div>

        {/* Branch & Academic Year */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-branch" className="label">
              Branch
              <RequiredMark />
            </label>
            <input
              id="reg-branch"
              name="branch"
              type="text"
              required
              className={`input ${
                touched.branch && errors.branch
                  ? "border-brick-600 focus:border-brick-600 focus:ring-brick-100"
                  : ""
              }`}
              value={form.branch}
              onChange={(e) => update("branch", e.target.value)}
              onBlur={() => markTouched("branch")}
            />
            {touched.branch && errors.branch && (
              <p className="mt-1 text-xs text-brick-600">{errors.branch}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-year" className="label">
              Academic Year
              <RequiredMark />
            </label>
            <select
              id="reg-year"
              name="academic_year"
              required
              className={`input ${
                touched.academic_year && errors.academic_year
                  ? "border-brick-600 focus:border-brick-600 focus:ring-brick-100"
                  : ""
              }`}
              value={form.academic_year}
              onChange={(e) => update("academic_year", e.target.value)}
              onBlur={() => markTouched("academic_year")}
            >
              <option value=""></option>
              {ACADEMIC_YEARS.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            {touched.academic_year && errors.academic_year && (
              <p className="mt-1 text-xs text-brick-600">{errors.academic_year}</p>
            )}
          </div>
        </div>

        {/* Password */}
        <div>
          <label htmlFor="reg-password" className="label">
            Password
            <RequiredMark />
          </label>
          <div className="relative">
            <input
              id="reg-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              className={`input pr-10 ${
                touched.password && !allPasswordRulesMet
                  ? "border-brick-600 focus:border-brick-600 focus:ring-brick-100"
                  : ""
              }`}
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
              onBlur={() => markTouched("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Live Password Requirements Checklist */}
          <ul
            className="mt-2.5 grid gap-1.5 rounded-xl border border-line bg-white px-3.5 py-3 text-xs sm:grid-cols-2"
            aria-label="Password requirements"
          >
            {passwordChecks.map((rule) => (
              <li
                key={rule.id}
                className={`flex items-center gap-2 transition-colors ${
                  rule.passed ? "font-medium text-forest-700" : "text-ink-muted"
                }`}
              >
                {rule.passed ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-forest-600" />
                ) : (
                  <Circle className="h-3.5 w-3.5 shrink-0 text-line-strong" />
                )}
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
          {touched.password && errors.password && !form.password && (
            <p className="mt-1 text-xs text-brick-600">{errors.password}</p>
          )}
        </div>

        {/* Confirm Password */}
        <div>
          <label htmlFor="reg-confirm" className="label">
            Confirm Password
            <RequiredMark />
          </label>
          <div className="relative">
            <input
              id="reg-confirm"
              name="confirm_password"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              className={`input pr-10 ${
                touched.confirm_password && errors.confirm_password
                  ? "border-brick-600 focus:border-brick-600 focus:ring-brick-100"
                  : ""
              }`}
              value={form.confirm_password}
              onChange={(e) => update("confirm_password", e.target.value)}
              onBlur={() => markTouched("confirm_password")}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {touched.confirm_password && errors.confirm_password && (
            <p className="mt-1 text-xs text-brick-600">{errors.confirm_password}</p>
          )}
        </div>

        {apiError && (
          <div className="rounded-xl border border-brick-100 bg-brick-50 px-3.5 py-3 text-xs text-brick-700 space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{apiError}</span>
            </div>
            {isPreviewModeEnabled() && isFormValid && (
              <button
                type="button"
                onClick={handleContinuePreviewOtp}
                className="inline-flex items-center gap-1.5 font-semibold text-forest-700 underline underline-offset-2"
              >
                Continue to OTP UI preview
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={!isFormValid || submitting}
          className="btn-primary w-full py-2.5"
        >
          <MailCheck className="h-4 w-4" />
          {submitting ? "Sending OTP…" : "Send OTP"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-secondary">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-forest-600 hover:text-forest-700">
          Log in
        </Link>
      </p>
    </div>
  );
}
