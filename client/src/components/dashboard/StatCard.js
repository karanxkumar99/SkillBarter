export default function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "forest",
}) {
  const iconTones = {
    forest: "bg-forest-50 text-forest-600 border-forest-100",
    terra: "bg-terra-50 text-terra-600 border-terra-100",
    teal: "bg-slateTeal-50 text-slateTeal-600 border-slateTeal-100",
    ochre: "bg-ochre-50 text-ochre-600 border-ochre-100",
    neutral: "bg-paper-subtle text-ink-secondary border-line",
  };

  return (
    <div className="card p-5 transition-all duration-150 hover:border-line-strong">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {label}
        </p>
        {Icon && (
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
              iconTones[tone] || iconTones.neutral
            }`}
          >
            <Icon className="h-[18px] w-[18px]" />
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-2xl font-bold tracking-tight text-ink tabular-nums sm:text-3xl">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-ink-secondary">{hint}</p>}
    </div>
  );
}
