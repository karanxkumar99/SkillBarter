"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarClock,
  Clock,
  Coins,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  UserCircle,
  Users,
  Video,
  X,
} from "lucide-react";
import BrandLogo from "@/components/layout/BrandLogo";
import JarvisLogo from "@/components/ai/JarvisLogo";
import Avatar from "@/components/ui/Avatar";
import Toast from "@/components/ui/Toast";
import { usePlatform } from "@/context/PlatformContext";
import useAuth from "@/hooks/useAuth";

function JarvisIcon({ className }) {
  return <JarvisLogo variant="icon" className={className} />;
}

const ADMIN_NAV = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Student Management", href: "/admin/students", icon: Users },
  { label: "Worker Management", href: "/admin/workers", icon: Shield },
  { label: "Skill Management", href: "/admin/skills", icon: BookOpen },
  { label: "Barter Management", href: "/admin/barters", icon: ArrowLeftRight },
  { label: "Availability Management", href: "/admin/availability", icon: Clock },
  { label: "Learning Schedule", href: "/admin/schedules", icon: CalendarClock },
  { label: "Session Management", href: "/admin/sessions", icon: Calendar },
  { label: "Meeting Link Management", href: "/admin/meetings", icon: Video },
  { label: "Skill Credit Management", href: "/admin/credits", icon: Coins },
  { label: "Certificate Management", href: "/admin/certificates", icon: Award },
  { label: "Complaint Management", href: "/admin/complaints", icon: AlertTriangle },
  { label: "Notification Management", href: "/admin/notifications", icon: Bell },
  { label: "Analytics & Reports", href: "/admin/analytics", icon: BarChart3 },
  { label: "JARVIS Management", href: "/admin/jarvis", icon: JarvisIcon },
  { label: "Admin Profile", href: "/admin/profile", icon: UserCircle },
  { label: "Admin Settings", href: "/admin/settings", icon: Settings },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: FileText },
];

export default function AdminShell({ children, title, subtitle, actions }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { authReady, adminUser, logoutAdmin, liveStats } = usePlatform();
  const { toast, dismissToast } = useAuth();

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-ink-secondary">
        Loading Super Admin Panel…
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-4">
        <div className="card w-full max-w-md p-8 text-center">
          <div className="mb-4 flex justify-center">
            <BrandLogo href="/" />
          </div>
          <h1 className="text-xl font-bold text-ink">Super Admin Sign-In Required</h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Sign in with your unique Admin ID to access platform management.
          </p>
          <div className="mt-6 flex justify-center gap-2.5">
            <Link href="/admin/login" className="btn-primary">
              Go to Admin Login
            </Link>
            <Link href="/" className="btn-secondary">
              Public Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sidebar = (
    <div className="flex h-full flex-col border-r border-line bg-white">
      <div className="flex h-16 items-center justify-between border-b border-line px-5">
        <div>
          <BrandLogo href="/admin/dashboard" size="sm" />
          <p className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-terra-600">
            Super Admin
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
        {ADMIN_NAV.map((item) => {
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
          <Avatar name={adminUser.full_name} src={adminUser.avatar_url} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">{adminUser.full_name}</p>
            <p className="font-mono text-[10px] text-ink-muted">{adminUser.admin_id}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            logoutAdmin();
            router.push("/admin/login");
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
        {liveStats ? (
          <div className="border-b border-forest-200 bg-forest-50 px-4 py-1.5 text-center text-[11px] font-medium text-forest-800">
            Live Backend Connected — displaying real records from Spring Boot + MySQL (skillbarter_db).
          </div>
        ) : (
          <div className="border-b border-ochre-200 bg-ochre-50 px-4 py-1.5 text-center text-[11px] font-medium text-ochre-700">
            Development Preview Mode — Admin metrics &amp; auth use mock data until connected to Spring Boot + MySQL (skillbarter_db).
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
