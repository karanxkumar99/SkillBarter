"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Gift,
  Sparkles,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import StatCard from "@/components/dashboard/StatCard";
import { formatRelativeDate } from "@/utils/validators";
import useAuth from "@/hooks/useAuth";

export default function CreditsWalletPage() {
  const { user, transactions } = useAuth();

  const stats = useMemo(() => {
    const earned = transactions
      .filter((t) => t.type === "EARNED" || t.type === "STARTING")
      .reduce((acc, t) => acc + Math.max(0, t.amount), 0);
    const spent = transactions
      .filter((t) => t.type === "SPENT")
      .reduce((acc, t) => acc + Math.abs(t.amount), 0);
    return { earned, spent };
  }, [transactions]);

  const txMeta = {
    EARNED: {
      label: "Credits Earned",
      icon: ArrowDownLeft,
      badge: "bg-forest-50 text-forest-700 border-forest-200",
      amountClass: "text-forest-700",
    },
    SPENT: {
      label: "Credits Spent",
      icon: ArrowUpRight,
      badge: "bg-terra-50 text-terra-700 border-terra-200",
      amountClass: "text-terra-600",
    },
    STARTING: {
      label: "Starting Credits",
      icon: Gift,
      badge: "bg-slateTeal-50 text-slateTeal-700 border-slateTeal-200",
      amountClass: "text-slateTeal-700",
    },
  };

  return (
    <AppShell
      title="Credits Wallet"
      subtitle="Track your Skill Credits balance and completed peer exchanges."
      actions={
        <Link href="/explore" className="btn-primary py-2 text-xs sm:text-sm">
          Spend or Earn Credits
        </Link>
      }
    >
      {/* Wallet Hero + KPI row */}
      <section className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Available Credits"
          value={user?.skill_credits ?? 0}
          hint="Ready for Credit-Based barters"
          icon={Coins}
          tone="teal"
        />
        <StatCard
          label="Total Credits Earned"
          value={`+${stats.earned}`}
          hint="Includes 2 free starting credits"
          icon={ArrowDownLeft}
          tone="forest"
        />
        <StatCard
          label="Total Credits Spent"
          value={`-${stats.spent}`}
          hint="Invested in learning new skills"
          icon={ArrowUpRight}
          tone="terra"
        />
      </section>

      {/* Initial 2 free credits banner */}
      <section className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-forest-200 bg-forest-50/70 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-600 text-white">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-ink">
              2 Free Starting Credits Unlocked
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary sm:text-sm">
              Every student whose official college email passes OTP verification
              receives 2 Skill Credits automatically (<code className="font-mono text-xs">skill_credits DEFAULT 2</code>).
            </p>
          </div>
        </div>
        <span className="rounded-full border border-forest-300 bg-white px-3 py-1 font-mono text-xs font-semibold text-forest-700 shrink-0">
          Verified Bonus Active
        </span>
      </section>

      {/* Credit Rules */}
      <section className="card mt-6 p-6">
        <h3 className="text-base font-semibold text-ink">How Skill Credits Work</h3>
        <ul className="mt-3 grid gap-3 text-xs text-ink-secondary sm:grid-cols-3 sm:text-sm">
          <li className="rounded-lg border border-line bg-paper/60 p-3.5">
            <strong className="block text-ink">2 Starting Credits</strong>
            Awarded once after your college email OTP is verified on the backend.
          </li>
          <li className="rounded-lg border border-line bg-paper/60 p-3.5">
            <strong className="block text-ink">Earn by Teaching</strong>
            Complete credit-based teaching sessions to earn credits when no direct swap exists.
          </li>
          <li className="rounded-lg border border-line bg-paper/60 p-3.5">
            <strong className="block text-ink">Backend-Controlled Ledger</strong>
            Actual balances update only through verified backend transactions — never randomly on the client.
          </li>
        </ul>
      </section>

      {/* Transaction History */}
      <section className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div>
            <h3 className="text-base font-semibold text-ink">
              Transaction History
            </h3>
            <p className="text-xs text-ink-secondary">
              Credits earned from mentoring, spent on sessions, and verification bonus.
            </p>
          </div>
          <span className="font-mono text-xs text-ink-muted">
            {transactions.length} entries
          </span>
        </div>

        <div className="divide-y divide-line">
          {transactions.map((tx) => {
            const meta = txMeta[tx.type] || txMeta.EARNED;
            const Icon = meta.icon;
            return (
              <div
                key={tx.id}
                className="flex flex-col gap-3 px-6 py-4 transition-colors hover:bg-paper/60 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.badge}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-ink">{tx.title}</p>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {tx.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:flex-col sm:items-end shrink-0 pl-12 sm:pl-0">
                  <span
                    className={`font-mono text-base font-bold tabular-nums ${meta.amountClass}`}
                  >
                    {tx.amount > 0 ? `+${tx.amount}` : tx.amount} credit
                    {Math.abs(tx.amount) === 1 ? "" : "s"}
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    {formatRelativeDate(tx.created_at)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
