"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import BrandLogo from "@/components/layout/BrandLogo";
import api, { isApiConfigured } from "@/services/api";
import { MOCK_CERTIFICATES } from "@/services/mockData";
import { formatRelativeDate } from "@/utils/validators";

export default function VerifyCertificatePage() {
  const params = useParams();
  const certificateId = params?.certificateId;

  const [state, setState] = useState({
    loading: true,
    status: "checking", // "verified" | "preview" | "not_found" | "error"
    certificate: null,
    message: "",
  });

  useEffect(() => {
    let active = true;
    async function check() {
      if (!certificateId) return;

      if (isApiConfigured()) {
        try {
          const data = await api.certificates.verify(certificateId);
          if (!active) return;
          if (data?.verified && data?.certificate) {
            setState({
              loading: false,
              status: "verified",
              certificate: data.certificate,
              message: "Officially verified by the Student Skill-Barter backend.",
            });
          } else {
            setState({
              loading: false,
              status: "not_found",
              certificate: null,
              message: "No verified certificate matched this ID.",
            });
          }
          return;
        } catch (err) {
          if (!active) return;
          setState({
            loading: false,
            status: "error",
            certificate: null,
            message: err.message,
          });
          return;
        }
      }

      // No backend connected: look up preview record honestly without claiming verification
      const previewMatch = MOCK_CERTIFICATES.find(
        (c) => c.certificate_id === certificateId
      );
      if (previewMatch) {
        setState({
          loading: false,
          status: "preview",
          certificate: previewMatch,
          message:
            "Backend verification API is not connected. Showing unverified local preview metadata only.",
        });
      } else {
        setState({
          loading: false,
          status: "not_found",
          certificate: null,
          message:
            "No local preview record matched this Certificate ID, and the backend verification API is not connected.",
        });
      }
    }
    check();
    return () => {
      active = false;
    };
  }, [certificateId]);

  return (
    <div className="min-h-screen bg-paper px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center justify-between">
          <BrandLogo href="/" />
          <Link
            href="/certificates"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            My Certificates
          </Link>
        </div>

        <main className="card p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
            <Award className="h-4 w-4 text-forest-600" />
            Public Certificate Verification
          </div>
          <h1 className="mt-2 font-mono text-lg font-bold text-ink sm:text-xl">
            {certificateId}
          </h1>

          {state.loading ? (
            <div className="mt-6 flex items-center gap-3 text-sm text-ink-secondary">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-forest-200 border-t-forest-600" />
              Checking certificate status…
            </div>
          ) : (
            <>
              <div
                className={`mt-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
                  state.status === "verified"
                    ? "border-forest-200 bg-forest-50 text-forest-800"
                    : state.status === "preview"
                      ? "border-ochre-200 bg-ochre-50 text-ochre-700"
                      : "border-brick-100 bg-brick-50 text-brick-700"
                }`}
              >
                {state.status === "verified" ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                ) : state.status === "preview" ? (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
                )}
                <div>
                  <p className="font-semibold">
                    {state.status === "verified"
                      ? "Verified Certificate"
                      : state.status === "preview"
                        ? "Unverified Preview Record"
                        : "Verification Unavailable / Not Found"}
                  </p>
                  <p className="mt-0.5 text-xs">{state.message}</p>
                </div>
              </div>

              {state.certificate && (
                <dl className="mt-6 grid gap-4 border-t border-line pt-6 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Student Name
                    </dt>
                    <dd className="mt-1 font-medium text-ink">
                      {state.certificate.student_name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      College Name
                    </dt>
                    <dd className="mt-1 font-medium text-ink">
                      {state.certificate.college_name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Skill Exchanged
                    </dt>
                    <dd className="mt-1 font-medium text-forest-700">
                      {state.certificate.skill_name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Mentor Name
                    </dt>
                    <dd className="mt-1 font-medium text-ink">
                      {state.certificate.mentor_name} ({state.certificate.mentor_college})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Completion Date
                    </dt>
                    <dd className="mt-1 text-ink-secondary">
                      {state.certificate.completion_date
                        ? formatRelativeDate(state.certificate.completion_date)
                        : "Pending completion"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Sessions Completed
                    </dt>
                    <dd className="mt-1 text-ink-secondary">
                      {state.certificate.total_sessions}
                    </dd>
                  </div>
                </dl>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
