import { ArrowLeftRight, Coins, ShieldCheck, Star } from "lucide-react";

const VARIANT_CLASSES = {
  offer: "bg-forest-50 text-forest-700 border-forest-200",
  need: "bg-terra-50 text-terra-600 border-terra-200",
  direct: "bg-forest-50 text-forest-700 border-forest-200",
  credit: "bg-slateTeal-50 text-slateTeal-700 border-slateTeal-200",
  pending: "bg-ochre-50 text-ochre-700 border-ochre-200",
  accepted: "bg-forest-50 text-forest-700 border-forest-200",
  completed: "bg-forest-50 text-forest-600 border-forest-200",
  rejected: "bg-brick-50 text-brick-600 border-brick-100",
  neutral: "bg-paper-subtle text-ink-secondary border-line",
  trust: "bg-ochre-50 text-ochre-700 border-ochre-200",
};

export default function Badge({ children, variant = "neutral", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function SkillTypeBadge({ type }) {
  const isOffer = type === "OFFER";
  return (
    <Badge variant={isOffer ? "offer" : "need"}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${isOffer ? "bg-forest-500" : "bg-terra-500"}`}
      />
      {isOffer ? "OFFER" : "NEED"}
    </Badge>
  );
}

export function MatchTypeBadge({ mode }) {
  const isDirect = mode === "DIRECT_SWAP";
  return (
    <Badge variant={isDirect ? "direct" : "credit"}>
      {isDirect ? (
        <>
          <ArrowLeftRight className="h-3 w-3" />
          Direct Swap
        </>
      ) : (
        <>
          <Coins className="h-3 w-3" />
          Credit-Based
        </>
      )}
    </Badge>
  );
}

export function StatusBadge({ status }) {
  const map = {
    PENDING: { label: "Pending", variant: "pending" },
    ACCEPTED: { label: "Accepted", variant: "accepted" },
    COMPLETED: { label: "Completed", variant: "completed" },
    REJECTED: { label: "Rejected", variant: "rejected" },
  };
  const cfg = map[status] || { label: status, variant: "neutral" };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function TrustScoreBadge({ score }) {
  const num = Number(score ?? 5).toFixed(2);
  return (
    <Badge variant="trust" className="font-mono tabular-nums">
      <Star className="h-3 w-3 fill-ochre-600 text-ochre-600" />
      {num}
    </Badge>
  );
}

export function VerifiedBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-forest-50 px-2 py-0.5 text-[11px] font-medium text-forest-700"
      title="Verified college email"
    >
      <ShieldCheck className="h-3 w-3 text-forest-600" />
      Verified
    </span>
  );
}
