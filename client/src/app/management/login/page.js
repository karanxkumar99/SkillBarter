"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Briefcase, Eye, EyeOff, Lock } from "lucide-react";
import BrandLogo from "@/components/layout/BrandLogo";
import { usePlatform } from "@/context/PlatformContext";
import { isPreviewModeEnabled } from "@/services/api";

export default function WorkerLoginPage() {
  const showDevHint =
    process.env.NODE_ENV !== "production" && isPreviewModeEnabled();
  const router = useRouter();
  const { loginWorker } = usePlatform();

  const [workerId, setWorkerId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!workerId.trim() || !password) {
      setError("Enter both your unique Worker ID and password.");
      return;
    }

    setLoading(true);
    const res = await loginWorker(workerId, password);
    setLoading(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.push("/management/dashboard");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-3 flex justify-center">
            <BrandLogo href="/" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-forest-200 bg-forest-50 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-forest-700">
            <Briefcase className="h-3.5 w-3.5" />
            Worker Management Portal
          </span>
        </div>

        <div className="card p-7">
          <h1 className="font-display text-2xl font-bold text-ink">Worker Sign In</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Access your assigned sessions, meeting links, and support tasks.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="worker-id" className="label">
                Unique Worker ID <span className="text-brick-600">*</span>
              </label>
              <input
                id="worker-id"
                type="text"
                autoComplete="username"
                className="input font-mono"
                value={workerId}
                onChange={(e) => setWorkerId(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="worker-pwd" className="label">
                Password <span className="text-brick-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="worker-pwd"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="input pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-brick-100 bg-brick-50 px-3 py-2 text-xs font-medium text-brick-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              <Lock className="h-4 w-4" />
              {loading ? "Signing in…" : "Sign in to Worker Portal"}
            </button>
          </form>

          {showDevHint && (
            <div className="mt-5 rounded-lg border border-ochre-200 bg-ochre-50 p-3 text-xs text-ochre-700">
              <p className="font-semibold">Local Preview Mode Active</p>
              <p className="mt-1">
                Sign in with your seeded local Worker ID (e.g.{" "}
                <strong className="font-mono">WRK-101</strong>) and the{" "}
                <code className="font-mono">DEV_WORKER_PASSWORD</code> configured in your local
                environment.
              </p>
            </div>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-ink-muted">
          Super Admin?{" "}
          <Link href="/admin/login" className="font-semibold text-forest-700 hover:underline">
            Admin Login
          </Link>{" "}
          ·{" "}
          <Link href="/login" className="font-semibold text-ink-secondary hover:underline">
            Student Login
          </Link>
        </p>
      </div>
    </div>
  );
}
