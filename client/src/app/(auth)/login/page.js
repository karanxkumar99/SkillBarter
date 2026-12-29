"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Eye, EyeOff, Sparkles } from "lucide-react";
import api, { isApiConfigured, isPreviewModeEnabled } from "@/services/api";
import { isValidEmailFormat } from "@/utils/validators";
import useAuth from "@/hooks/useAuth";

export default function LoginPage() {
  const router = useRouter();
  const { startLiveSession, startPreviewSession, showToast } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fieldErrors = useMemo(() => {
    const next = {};
    if (!email.trim()) {
      next.email = "College Email is required.";
    } else if (!isValidEmailFormat(email)) {
      next.email = "Enter a valid email address.";
    }
    if (!password) {
      next.password = "Password is required.";
    }
    return next;
  }, [email, password]);

  const isFormValid = Object.keys(fieldErrors).length === 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setError("");

    if (!isFormValid) return;

    setSubmitting(true);
    try {
      const response = await api.auth.login({
        college_email: email.trim().toLowerCase(),
        password,
        remember_me: rememberMe,
      });
      if (response?.token && response?.user) {
        startLiveSession(response.token, response.user);
        showToast("Welcome back!");
        router.push("/dashboard");
      } else {
        setError("Unexpected login response from the server.");
      }
    } catch (err) {
      setError(
        err.message ||
          "Could not sign in. Confirm the backend API is running, or launch Preview Mode below."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    router.push("/forgot-password");
  };

  const handleLaunchPreview = () => {
    startPreviewSession();
    router.push("/dashboard");
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Welcome back
      </h1>
      <p className="mt-1.5 text-sm text-ink-secondary">
        Sign in with your verified college email. Fields marked with{" "}
        <span className="font-semibold text-brick-600">*</span> are required.
      </p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="label">
            College Email
            <span className="ml-0.5 text-brick-600" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="login-email"
            name="college_email"
            type="email"
            autoComplete="email"
            required
            className={`input ${
              touched.email && fieldErrors.email
                ? "border-brick-600 focus:border-brick-600 focus:ring-brick-100"
                : ""
            }`}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setTouched((p) => ({ ...p, email: true }));
            }}
            onBlur={() => setTouched((p) => ({ ...p, email: true }))}
          />
          {touched.email && fieldErrors.email && (
            <p className="mt-1 text-xs text-brick-600">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="text-xs font-semibold uppercase tracking-wide text-ink-secondary"
            >
              Password
              <span className="ml-0.5 text-brick-600" aria-hidden="true">
                *
              </span>
            </label>
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-xs font-medium text-forest-600 hover:text-forest-700"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              className={`input pr-10 ${
                touched.password && fieldErrors.password
                  ? "border-brick-600 focus:border-brick-600 focus:ring-brick-100"
                  : ""
              }`}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setTouched((p) => ({ ...p, password: true }));
              }}
              onBlur={() => setTouched((p) => ({ ...p, password: true }))}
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
          {touched.password && fieldErrors.password && (
            <p className="mt-1 text-xs text-brick-600">{fieldErrors.password}</p>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-secondary">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-line-strong text-forest-600 focus:ring-forest-500"
          />
          Remember me on this device
        </label>

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-brick-100 bg-brick-50 px-3.5 py-2.5 text-xs font-medium text-brick-600">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!isFormValid || submitting}
          className="btn-primary w-full py-2.5"
        >
          {submitting ? "Signing in…" : "Log in"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {isPreviewModeEnabled() && (
        <div className="mt-5 rounded-xl border border-line bg-white p-4">
          <p className="text-xs font-semibold text-ink">
            {isApiConfigured() ? "Explore without backend" : "Backend API not connected"}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Inspect the complete student dashboard using clearly labelled sample data.
          </p>
          <button
            type="button"
            onClick={handleLaunchPreview}
            className="btn-secondary mt-3 w-full py-2 text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-forest-600" />
            Open Interactive Preview
          </button>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-ink-secondary">
        New to SkillBarter?{" "}
        <Link href="/register" className="font-semibold text-forest-600 hover:text-forest-700">
          Create an account
        </Link>
      </p>
    </div>
  );
}
