"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Lock,
  Share2,
  ShieldAlert,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import Modal from "@/components/ui/Modal";
import CertificatePreview from "@/components/certificates/CertificatePreview";
import { formatRelativeDate } from "@/utils/validators";
import useAuth from "@/hooks/useAuth";

const STATUS_BADGE = {
  Pending: "border-line-strong bg-paper-subtle text-ink-secondary",
  "In Progress": "border-slateTeal-200 bg-slateTeal-50 text-slateTeal-700",
  "Session Scheduled": "border-slateTeal-200 bg-slateTeal-50 text-slateTeal-700",
  "Awaiting Mentor Approval": "border-ochre-200 bg-ochre-50 text-ochre-700",
  "Verification Pending": "border-ochre-200 bg-ochre-50 text-ochre-700",
  "Verified & Approved": "border-forest-200 bg-forest-50 text-forest-700",
};

export default function CertificatesPage() {
  const { certificates, showToast } = useAuth();
  const [selectedCert, setSelectedCert] = useState(null);

  const earned = useMemo(
    () => certificates.filter((c) => c.status === "Verified & Approved"),
    [certificates]
  );
  const pending = useMemo(
    () => certificates.filter((c) => c.status !== "Verified & Approved"),
    [certificates]
  );

  const getVerifyUrl = (certificateId) => {
    if (typeof window === "undefined") return `/verify-certificate/${certificateId}`;
    return `${window.location.origin}/verify-certificate/${certificateId}`;
  };

  const handleCopyLink = async (certificateId) => {
    const url = getVerifyUrl(certificateId);
    try {
      await navigator.clipboard.writeText(url);
      showToast("Certificate verification link copied.");
    } catch {
      showToast(`Verification URL: ${url}`, "info");
    }
  };

  const handleShareLinkedIn = (certificateId) => {
    const shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
      getVerifyUrl(certificateId)
    )}`;
    window.open(shareUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <AppShell
      title="My Certificates"
      subtitle="Earned and pending skill completion certificates."
    >
      {/* Eligibility Banner */}
      <section className="mb-6 flex items-start gap-3 rounded-xl border border-ochre-200 bg-ochre-50 px-5 py-4 text-xs text-ochre-700 sm:text-sm">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          Certificates are <strong className="font-semibold">never issued</strong>{" "}
          simply when a barter is accepted. Downloads unlock only after session
          completion, mentor approval, and backend verification mark a record{" "}
          <strong className="font-semibold">Verified &amp; Approved</strong>.
        </p>
      </section>

      {/* Summary Strip */}
      <section className="card mb-8 grid divide-y divide-line overflow-hidden sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Verified &amp; Earned
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-forest-700 tabular-nums">
            {earned.length}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">Download unlocked</p>
        </div>
        <div className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Pending / In Progress
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-ochre-700 tabular-nums">
            {pending.length}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">Download locked until verified</p>
        </div>
        <div className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Total History
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-ink tabular-nums">
            {certificates.length}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">All tracked records</p>
        </div>
      </section>

      {/* Certificate Cards */}
      <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {certificates.map((cert) => {
          const isApproved = cert.status === "Verified & Approved";
          return (
            <article
              key={cert.certificate_id}
              className="card flex flex-col justify-between p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      STATUS_BADGE[cert.status] || STATUS_BADGE.Pending
                    }`}
                  >
                    {isApproved ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" />
                    )}
                    {cert.status}
                  </span>
                  <span className="font-mono text-[10px] text-ink-muted">
                    {cert.certificate_id}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-base font-bold text-ink">
                  {cert.skill_name}
                </h3>
                <p className="mt-1 text-xs text-ink-secondary">
                  Mentor: <strong className="text-ink">{cert.mentor_name}</strong> (
                  {cert.mentor_college})
                </p>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {cert.reason}
                </p>
              </div>

              <div className="mt-5 space-y-2 border-t border-line pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCert(cert)}
                    className="btn-secondary flex-1 py-2 text-xs"
                  >
                    <Award className="h-3.5 w-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    disabled={!isApproved}
                    onClick={() => {
                      setSelectedCert(cert);
                      setTimeout(() => window.print(), 250);
                    }}
                    className="btn-primary flex-1 py-2 text-xs"
                    title={
                      isApproved
                        ? "Download verified PDF"
                        : `Locked: ${cert.status}`
                    }
                  >
                    {isApproved ? (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        Download PDF
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        Locked
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => handleCopyLink(cert.certificate_id)}
                    className="inline-flex items-center gap-1 font-medium text-ink-secondary hover:text-ink"
                  >
                    <Copy className="h-3 w-3" />
                    Copy Link
                  </button>
                  <button
                    type="button"
                    disabled={!isApproved}
                    onClick={() => handleShareLinkedIn(cert.certificate_id)}
                    className="inline-flex items-center gap-1 font-medium text-ink-secondary hover:text-ink disabled:opacity-40"
                  >
                    <Share2 className="h-3 w-3" />
                    LinkedIn
                  </button>
                  <Link
                    href={`/verify-certificate/${cert.certificate_id}`}
                    className="inline-flex items-center gap-1 font-medium text-forest-600 hover:text-forest-700"
                  >
                    Verify
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* History Table */}
      <section className="card mt-8 overflow-hidden">
        <div className="border-b border-line px-6 py-4">
          <h2 className="text-base font-semibold text-ink">Certificate History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line bg-paper-subtle/70 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-6 py-3">Certificate ID</th>
                <th className="px-6 py-3">Skill</th>
                <th className="px-6 py-3">Mentor</th>
                <th className="px-6 py-3">Issued</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {certificates.map((cert) => (
                <tr key={cert.certificate_id} className="hover:bg-paper/60">
                  <td className="px-6 py-3.5 font-mono text-xs text-ink">
                    {cert.certificate_id}
                  </td>
                  <td className="px-6 py-3.5 font-medium text-ink">
                    {cert.skill_name}
                  </td>
                  <td className="px-6 py-3.5 text-ink-secondary">
                    {cert.mentor_name}
                  </td>
                  <td className="px-6 py-3.5 text-ink-muted">
                    {cert.completion_date
                      ? formatRelativeDate(cert.completion_date)
                      : "Pending"}
                  </td>
                  <td className="px-6 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        STATUS_BADGE[cert.status] || STATUS_BADGE.Pending
                      }`}
                    >
                      {cert.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(selectedCert)}
        onClose={() => setSelectedCert(null)}
        title="Certificate Preview"
        description={
          selectedCert?.status === "Verified & Approved"
            ? "Approved in preview mode — production PDFs are backend-signed."
            : `Status: ${selectedCert?.status || ""}. Official download unlocks after verification.`
        }
        size="lg"
      >
        <CertificatePreview
          certificate={selectedCert}
          onCopyLink={handleCopyLink}
          onShareLinkedIn={handleShareLinkedIn}
          onDownloadPdf={() => {
            if (selectedCert?.status === "Verified & Approved") {
              window.print();
            } else {
              showToast(
                "Download is disabled until the certificate is Verified & Approved by the backend.",
                "info"
              );
            }
          }}
        />
      </Modal>
    </AppShell>
  );
}
