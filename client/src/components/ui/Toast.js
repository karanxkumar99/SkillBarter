"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const config = {
    success: {
      icon: CheckCircle2,
      classes: "border-forest-200 bg-white text-forest-800",
      iconClass: "text-forest-600",
    },
    error: {
      icon: AlertCircle,
      classes: "border-brick-100 bg-white text-brick-700",
      iconClass: "text-brick-600",
    },
    info: {
      icon: Info,
      classes: "border-slateTeal-200 bg-white text-slateTeal-700",
      iconClass: "text-slateTeal-600",
    },
  }[toast.variant] || {
    icon: Info,
    classes: "border-line bg-white text-ink",
    iconClass: "text-ink-secondary",
  };

  const Icon = config.icon;

  return (
    <div className="fixed bottom-5 right-5 z-[60] max-w-sm">
      <div
        role="status"
        className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lifted ${config.classes}`}
      >
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${config.iconClass}`} />
        <p className="text-sm font-medium leading-snug text-ink">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="ml-1 rounded p-0.5 text-ink-muted hover:text-ink"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
