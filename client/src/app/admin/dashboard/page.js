"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import {
  BarChartCard,
  HorizontalBarList,
  LineAreaChart,
} from "@/components/admin/MiniCharts";
import { usePlatform } from "@/context/PlatformContext";
import { MOCK_ANALYTICS_SERIES } from "@/services/platformData";
import useAuth from "@/hooks/useAuth";

export default function AdminDashboardPage() {
  const { students, workers, complaints, auditLogs, liveStats } = usePlatform();
  const { barters, sessions, certificates, transactions } = useAuth();

  const [range, setRange] = useState("6M");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const stats = useMemo(() => {
    const verified = students.filter((s) => s.is_verified).length;
    const active = students.filter((s) => s.status === "ACTIVE").length;
    const inactive = students.filter((s) => s.status !== "ACTIVE").length;
    const todayReg = students.filter((s) => s.registered_at === "2026-12-28").length;
    const totalSkills = students.reduce(
      (sum, s) => sum + s.offered_skills.length + s.needed_skills.length,
      0
    );
    const meetingsAwaiting = sessions.filter(
      (s) => !s.link_published && s.status !== "Cancelled" && s.status !== "Completed"
    ).length;

    return [
      { label: "Total Students", value: liveStats?.total_students ?? students.length },
      { label: "Verified Students", value: liveStats?.verified_students ?? verified },
      { label: "Active Students", value: liveStats?.active_students ?? active },
      { label: "Inactive / Suspended", value: liveStats?.inactive_students ?? inactive },
      { label: "Registrations Today", value: todayReg },
      { label: "Weekly Registrations", value: liveStats ? liveStats.total_students : 14 },
      { label: "Monthly Registrations", value: liveStats ? liveStats.total_students : 38 },
      { label: "Registered Workers", value: liveStats?.total_workers ?? workers.length },
      { label: "Available Skills", value: liveStats?.total_skills ?? totalSkills },
      { label: "Total Barter Requests", value: liveStats?.total_barters ?? barters.length },
      { label: "Pending Barters", value: liveStats?.pending_barters ?? barters.filter((b) => b.status === "PENDING").length },
      { label: "Active Barters", value: liveStats?.active_barters ?? barters.filter((b) => b.status === "ACCEPTED").length },
      { label: "Completed Barters", value: liveStats?.completed_barters ?? barters.filter((b) => b.status === "COMPLETED").length },
      { label: "Cancelled Barters", value: liveStats?.cancelled_barters ?? barters.filter((b) => b.status === "CANCELLED").length },
      { label: "Upcoming Sessions", value: liveStats?.total_sessions ?? sessions.filter((s) => s.status !== "Completed" && s.status !== "Cancelled").length },
      { label: "Completed Sessions", value: sessions.filter((s) => s.status === "Completed").length },
      { label: "Credits Issued", value: transactions.filter((t) => t.amount > 0).reduce((a, b) => a + b.amount, 0) },
      { label: "Credits Transferred", value: transactions.reduce((a, b) => a + Math.abs(b.amount), 0) },
      { label: "Certificates Issued", value: liveStats?.certificates_issued ?? certificates.filter((c) => c.status === "Verified & Approved").length },
      { label: "Pending Approvals", value: liveStats?.pending_certificates ?? certificates.filter((c) => c.status !== "Verified & Approved").length },
      { label: "Reported Users", value: students.filter((s) => s.status === "SUSPENDED").length },
      { label: "Pending Complaints", value: liveStats?.pending_complaints ?? complaints.filter((c) => c.status !== "RESOLVED").length },
      { label: "Meetings Scheduled", value: liveStats?.total_sessions ?? sessions.length },
      { label: "Awaiting Links", value: liveStats?.meetings_awaiting_links ?? meetingsAwaiting },
    ];
  }, [liveStats, students, workers, barters, sessions, transactions, certificates, complaints]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter(
      (s) =>
        !q ||
        s.full_name.toLowerCase().includes(q) ||
        s.college_email.toLowerCase().includes(q) ||
        s.student_id.toLowerCase().includes(q)
    );
  }, [students, search]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const pagedStudents = filteredStudents.slice((page - 1) * pageSize, page * pageSize);

  const seriesSlice = range === "3M" ? -3 : range === "4M" ? -4 : -6;

  return (
    <AdminShell
      title="Admin Dashboard"
      subtitle={
        liveStats
          ? "Live executive overview powered by Spring Boot + MySQL (skillbarter_db)."
          : "Executive overview (preview dataset until backend connects)."
      }
      actions={
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="input w-auto py-1.5 text-xs"
          aria-label="Date range"
        >
          <option value="3M">Last 3 Months</option>
          <option value="4M">Last 4 Months</option>
          <option value="6M">Last 6 Months</option>
        </select>
      }
    >
      {/* Comprehensive KPI Grid */}
      <section className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="card px-4 py-3.5">
            <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
              {s.label}
            </p>
            <p className="mt-1.5 font-display text-xl font-bold text-ink tabular-nums">
              {s.value}
            </p>
          </div>
        ))}
      </section>

      {/* Interactive Charts */}
      <section className="mt-6 grid gap-5 lg:grid-cols-3">
        <LineAreaChart
          title="Registration Growth"
          subtitle="Sample monthly signups"
          data={MOCK_ANALYTICS_SERIES.registrations.slice(seriesSlice)}
          color="#174D3A"
        />
        <BarChartCard
          title="Barter Activity"
          subtitle="Sample monthly exchanges"
          data={MOCK_ANALYTICS_SERIES.barterActivity.slice(seriesSlice)}
          color="#39745A"
        />
        <HorizontalBarList
          title="Skill Popularity"
          subtitle="Top active categories (sample)"
          data={MOCK_ANALYTICS_SERIES.skillPopularity}
        />
      </section>

      {/* Recent Registrations Table + Activity */}
      <section className="mt-6 grid gap-5 lg:grid-cols-12">
        <div className="card overflow-hidden lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <h2 className="text-sm font-semibold text-ink">Recent Registrations</h2>
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                className="input py-1.5 pl-8 text-xs"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                aria-label="Search recent registrations"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="border-b border-line bg-paper-subtle/70 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="px-5 py-2.5">Student ID</th>
                  <th className="px-5 py-2.5">Name</th>
                  <th className="px-5 py-2.5">College</th>
                  <th className="px-5 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pagedStudents.map((stu) => (
                  <tr key={stu.student_id} className="hover:bg-paper/50">
                    <td className="px-5 py-3 font-mono text-forest-700">{stu.student_id}</td>
                    <td className="px-5 py-3 font-medium text-ink">{stu.full_name}</td>
                    <td className="px-5 py-3 text-ink-secondary">{stu.college_name}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          stu.status === "ACTIVE"
                            ? "bg-forest-50 text-forest-700"
                            : stu.status === "SUSPENDED"
                              ? "bg-brick-50 text-brick-600"
                              : "bg-ochre-50 text-ochre-700"
                        }`}
                      >
                        {stu.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-line px-5 py-3 text-xs text-ink-muted">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        <div className="card p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Recent Platform Activity</h2>
            <Link href="/admin/audit-logs" className="text-xs font-semibold text-forest-600 hover:underline">
              Audit Logs
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {auditLogs.slice(0, 5).map((log) => (
              <li key={log.id} className="py-2.5 first:pt-0 last:pb-0">
                <p className="text-xs font-medium text-ink">{log.action}</p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  {log.actor} · {log.timestamp}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </AdminShell>
  );
}
