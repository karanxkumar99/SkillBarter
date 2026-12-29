"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import api from "@/services/api";
import { isValidEmailFormat } from "@/utils/validators";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const emailError = useMemo(() => {
    if (!email.trim()) return "College Email is required.";
    if (!isValidEmailFormat(email)) return "Enter a valid email address.";
    return "";
  }, [email]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    setError("");
    setSuccess("");
    if (emailError) return;

    setSubmitting(true);
    try {
      await api.auth.forgotPassword({ college_email: email.trim().toLowerCase() });
      setSuccess("If an account exists for this email, a reset link has been sent.");
    } catch (err) {
      setError(
        err.message ||
          "Password reset requires the backend email service to be connected."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Link
        href="/login"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to login
      </Link>

      <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Reset your password
      </h1>
      <p className="mt-1.5 text-sm text-ink-secondary">
        Enter your registered college email address to request a password reset link.
      </p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
        <div>
          <label htmlFor="fp-email" className="label">
            College Email
            <span className="ml-0.5 text-brick-600" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="fp-email"
            name="college_email"
            type="email"
            autoComplete="email"
            required
            className={`input ${
              touched && emailError
                ? "border-brick-600 focus:border-brick-600 focus:ring-brick-100"
                : ""
            }`}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setTouched(true);
            }}
            onBlur={() => setTouched(true)}
          />
          {touched && emailError && (
            <p className="mt-1 text-xs text-brick-600">{emailError}</p>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-lg border border-brick-100 bg-brick-50 px-3.5 py-2.5 text-xs font-medium text-brick-600">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2.5 rounded-lg border border-forest-200 bg-forest-50 px-3.5 py-2.5 text-xs font-medium text-forest-700">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={Boolean(emailError) || submitting}
          className="btn-primary w-full py-2.5"
        >
          <Mail className="h-4 w-4" />
          {submitting ? "Sending…" : "Send Reset Link"}
        </button>
      </form>
    </div>
  );
}
