"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  Bell,
  CalendarClock,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCircle,
  Users,
  Video,
  X,
} from "lucide-react";
import BrandLogo from "@/components/layout/BrandLogo";
import Avatar from "@/components/ui/Avatar";
import Toast from "@/components/ui/Toast";
import { usePlatform } from "@/context/PlatformContext";
import useAuth from "@/hooks/useAuth";

const WORKER_NAV = [
  { label: "Dashboard", href: "/management/dashboard", icon: LayoutDashboard, perm: null },
  { label: "Assigned Students", href: "/management/students", icon: Users, perm: "VIEW_STUDENTS" },
  { label: "Assigned Barters", href: "/management/barters", icon: ArrowLeftRight, perm: "MANAGE_BARTERS" },
  { label: "Availability & Schedules", href: "/management/schedules", icon: CalendarClock, perm: "VIEW_AVAILABILITY" },
  { label: "Meeting Links", href: "/management/meetings", icon: Video, perm: "PUBLISH_MEETING_LINKS" },
  { label: "Certificates", href: "/management/certificates", icon: Award, perm: "REVIEW_CERTIFICATES" },
  { label: "Complaints", href: "/management/complaints", icon: AlertTriangle, perm: "HANDLE_COMPLAINTS" },
  { label: "Notifications", href: "/management/notifications", icon: Bell, perm: null },
  { label: "My Profile", href: "/management/profile", icon: UserCircle, perm: null },
];

export default function WorkerShell({ children, title, subtitle, actions }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { authReady, workerUser, workerToken, logoutWorker } = usePlatform();
  const { toast, dismissToast } = useAuth();

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-ink-secondary">
        Loading Worker Management Portal…
      </div>
    );
  }

  if (!workerUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-4">
        <div className="card w-full max-w-md p-8 text-center">
          <div className="mb-4 flex justify-center">
            <BrandLogo href="/" />
          </div>
          <h1 className="text-xl font-bold text-ink">Worker Sign-In Required</h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Sign in with your unique Worker ID to access assigned tasks and sessions.
          </p>
          <div className="mt-6 flex justify-center gap-2.5">
            <Link href="/management/login" className="btn-primary">
              Go to Worker Login
            </Link>
            <Link href="/" className="btn-secondary">
              Public Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const perms = workerUser.permissions || [];
  const visibleNav = WORKER_NAV.filter((item) => !item.perm || perms.includes(item.perm));

  const sidebar = (
    <div className="flex h-full flex-col border-r border-line bg-white">
      <div className="flex h-16 items-center justify-between border-b border-line px-5">
        <div>
          <BrandLogo href="/management/dashboard" size="sm" />
          <p className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-forest-700">
            Worker Portal
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-ink-muted hover:bg-paper-subtle lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto thin-scrollbar px-3 py-3">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                active
                  ? "bg-forest-50 text-forest-700"
                  : "text-ink-secondary hover:bg-paper-subtle hover:text-ink"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? "text-forest-600" : "text-ink-muted"}`} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line p-3 space-y-2">
        <div className="flex items-center gap-2.5 rounded-lg bg-paper-subtle/70 px-3 py-2">
          <Avatar name={workerUser.full_name} src={workerUser.avatar_url} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">{workerUser.full_name}</p>
            <p className="font-mono text-[10px] text-ink-muted">{workerUser.worker_id}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            logoutWorker();
            router.push("/management/login");
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-brick-50 hover:text-brick-600"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {sidebar}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-ink/35" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {workerToken ? (
          <div className="border-b border-forest-200 bg-forest-50 px-4 py-1.5 text-center text-[11px] font-medium text-forest-800">
            Live Backend Connected — authenticated via Spring Boot JWT &amp; RBAC.
          </div>
        ) : (
          <div className="border-b border-ochre-200 bg-ochre-50 px-4 py-1.5 text-center text-[11px] font-medium text-ochre-700">
            Development Preview Mode — Permissions shown below are enforced on the frontend.
          </div>
        )}

        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-line bg-paper/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-line bg-white p-2 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              {title && <h1 className="truncate text-lg font-bold text-ink sm:text-xl">{title}</h1>}
              {subtitle && <p className="hidden truncate text-xs text-ink-secondary sm:block">{subtitle}</p>}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
