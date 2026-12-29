"use client";

import { useMemo } from "react";
import { Copy, Download, Share2 } from "lucide-react";
import BrandLogo from "@/components/layout/BrandLogo";
import { formatRelativeDate } from "@/utils/validators";

/**
 * Deterministic SVG QR-style preview derived from certificate_id.
 * Replaced by a backend-signed verification QR token once the API is connected.
 */
function CertificateQrCode({ value = "SB-PREVIEW" }) {
  const cells = useMemo(() => {
    const size = 9;
    const grid = [];
    let seed = 0;
    for (let i = 0; i < value.length; i += 1) {
      seed = (seed * 31 + value.charCodeAt(i)) >>> 0;
    }
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const isCornerFinder =
          (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
        const bit = isCornerFinder
          ? true
          : ((seed ^ (r * 17 + c * 31 + r * c)) % 3) !== 0;
        if (bit) grid.push({ r, c });
      }
    }
    return grid;
  }, [value]);

  return (
    <svg
      width="68"
      height="68"
      viewBox="0 0 90 90"
      className="rounded-lg border border-line bg-white p-1"
      aria-label={`Verification QR preview for ${value}`}
    >
      {cells.map(({ r, c }) => (
        <rect
          key={`${r}-${c}`}
          x={c * 10 + 1}
          y={r * 10 + 1}
          width="8"
          height="8"
          rx="1.2"
          fill="#1B4332"
        />
      ))}
    </svg>
  );
}

export default function CertificatePreview({
  certificate,
  onCopyLink,
  onShareLinkedIn,
  onDownloadPdf,
}) {
  if (!certificate) return null;

  return (
    <div>
      <div
        id="printable-certificate"
        className="relative overflow-hidden rounded-xl border-2 border-forest-700 bg-paper p-6 sm:p-8"
      >
        <div className="pointer-events-none absolute inset-2.5 rounded-lg border border-forest-200" />
        <div className="relative flex flex-col justify-between gap-6">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <BrandLogo href="" />
            <div className="text-right">
              <span className="inline-block rounded-md border border-ochre-200 bg-ochre-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ochre-700">
                Preview · Backend Verification Pending
              </span>
              <p className="mt-1 font-mono text-[11px] text-ink-muted">
                ID: {certificate.certificate_id}
              </p>
            </div>
          </div>

          {/* Main Body */}
          <div className="py-3 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-terra-600">
              Certificate of Skill Exchange
            </p>
            <p className="mt-3 text-xs text-ink-secondary">
              This documents the peer skill exchange completed by
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {certificate.student_name}
            </h2>
            <p className="mt-1 text-xs font-medium text-ink-secondary">
              {certificate.college_name}
            </p>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-secondary">
              for completing{" "}
              <strong className="text-ink">
                {certificate.total_sessions} structured peer sessions
              </strong>{" "}
              in <strong className="text-forest-700">{certificate.skill_name}</strong>{" "}
              mentored by <strong className="text-ink">{certificate.mentor_name}</strong> (
              {certificate.mentor_college}).
            </p>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-4">
            <div>
              <p className="font-display text-lg font-semibold italic leading-none text-forest-700">
                SkillBarter Campus
              </p>
              <p className="mt-1 border-t border-ink-faint pt-1 text-[10px] uppercase tracking-wider text-ink-muted">
                Digital Signature (Preview)
              </p>
            </div>

            <div className="text-center">
              <p className="text-xs font-semibold text-ink">
                {certificate.completion_date
                  ? formatRelativeDate(certificate.completion_date)
                  : "Pending Completion"}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-ink-muted">
                Completion Date
              </p>
            </div>

            <CertificateQrCode value={certificate.certificate_id} />
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={() => onCopyLink?.(certificate.certificate_id)}
          className="btn-secondary text-xs"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy Certificate Link
        </button>
        <button
          type="button"
          disabled={certificate.status !== "Verified & Approved"}
          onClick={() => onShareLinkedIn?.(certificate.certificate_id)}
          className="btn-secondary text-xs"
        >
          <Share2 className="h-3.5 w-3.5" />
          Share on LinkedIn
        </button>
        <button
          type="button"
          disabled={certificate.status !== "Verified & Approved"}
          onClick={onDownloadPdf}
          className="btn-primary text-xs"
          title={
            certificate.status === "Verified & Approved"
              ? "Download PDF certificate"
              : `Locked until Verified & Approved (current: ${certificate.status})`
          }
        >
          <Download className="h-3.5 w-3.5" />
          {certificate.status === "Verified & Approved"
            ? "Download PDF"
            : "Download Locked"}
        </button>
      </div>
    </div>
  );
}
