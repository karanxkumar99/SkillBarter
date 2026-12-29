"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail, RotateCw } from "lucide-react";
import api, { isPreviewModeEnabled } from "@/services/api";
import { validateOtp } from "@/utils/validators";
import useAuth from "@/hooks/useAuth";

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { pendingRegistration, startLiveSession, startPreviewSession, showToast } = useAuth();

  const email =
    searchParams.get("email") ||
    pendingRegistration?.college_email ||
    "name@college.ac.in";

  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState(45);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const otpCode = digits.join("");

  const handleChange = (index, value) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    // Handle paste of multiple digits
    if (clean.length > 1) {
      const next = [...digits];
      clean.slice(0, 6).split("").forEach((ch, idx) => {
        if (idx < 6) next[idx] = ch;
      });
      setDigits(next);
      const focusIdx = Math.min(clean.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!validateOtp(otpCode)) {
      setError("Please enter all 6 digits of the verification code.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.auth.verifyOtp({
        college_email: email,
        otp: otpCode,
      });
      if (response?.token && response?.user) {
        startLiveSession(response.token, response.user);
        setSuccess("Email verified! 2 free Skill Credits have been added.");
        showToast("Account verified — welcome aboard!");
        setTimeout(() => router.push("/dashboard"), 900);
      } else {
        setError("Verification succeeded, but no session token was returned.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setSuccess("");
    try {
      await api.auth.resendOtp({ college_email: email });
      setCountdown(60);
      setSuccess("A fresh 6-digit OTP has been sent to your college email.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePreviewComplete = () => {
    startPreviewSession({
      full_name: pendingRegistration?.full_name || "Aarav Sharma",
      college_email: email,
      college_name: pendingRegistration?.college_name || "IIT Delhi",
      branch_year: pendingRegistration?.branch_year || "B.Tech CSE · 3rd Year",
      is_verified: true,
      skill_credits: 2,
    });
    showToast("Preview session started with 2 free starting Skill Credits.");
    router.push("/dashboard");
  };

  return (
    <div>
      <Link
        href="/register"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to registration
      </Link>

      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-forest-200 bg-forest-50 text-forest-600">
        <Mail className="h-5 w-5" />
      </div>

      <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Verify your college email
      </h1>
      <p className="mt-1.5 text-sm text-ink-secondary">
        Enter the 6-digit OTP sent to{" "}
        <span className="font-medium text-ink">{email}</span>.
      </p>

      {pendingRegistration?.otpSentLive === false && (
        <div className="mt-4 rounded-xl border border-ochre-200 bg-ochre-50 px-3.5 py-2.5 text-xs text-ochre-700">
          Preview Notice: No live email was sent because the backend server is unavailable.
        </div>
      )}

      <form onSubmit={handleVerify} className="mt-7 space-y-5">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              aria-label={`OTP digit ${index + 1}`}
              className="h-12 sm:h-14 w-full max-w-[54px] rounded-xl border border-line-strong bg-white text-center font-mono text-xl font-semibold text-ink transition-colors focus:border-forest-500 focus:outline-none focus:ring-2 focus:ring-forest-500/20"
            />
          ))}
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-brick-100 bg-brick-50 px-3.5 py-2.5 text-xs font-medium text-brick-600">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2.5 rounded-xl border border-forest-200 bg-forest-50 px-3.5 py-2.5 text-xs font-medium text-forest-700">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
          {submitting ? "Verifying…" : "Verify OTP"}
        </button>
      </form>

      <div className="mt-5 flex items-center justify-between text-xs text-ink-secondary">
        <span>Didn&apos;t receive the code?</span>
        {countdown > 0 ? (
          <span className="font-mono font-medium text-ink-muted tabular-nums">
            Resend in 00:{String(countdown).padStart(2, "0")}
          </span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            className="inline-flex items-center gap-1 font-semibold text-forest-600 hover:text-forest-700"
          >
            <RotateCw className="h-3.5 w-3.5" />
            Resend OTP
          </button>
        )}
      </div>

      {isPreviewModeEnabled() && (
        <div className="mt-6 rounded-xl border border-line bg-white p-4">
          <p className="text-xs font-semibold text-ink">
            Preview Dashboard Without Live OTP
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Skips backend verification and opens a local preview account with 2 starting credits.
          </p>
          <button
            type="button"
            onClick={handlePreviewComplete}
            className="btn-secondary mt-3 w-full py-2 text-xs"
          >
            Enter Preview Workspace (2 Credits)
          </button>
        </div>
      )}
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-ink-secondary">
          Loading verification form…
        </div>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
