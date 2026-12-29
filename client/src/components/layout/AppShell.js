"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Award,
  Bell,
  BookOpen,
  Coins,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  ShieldCheck,
  UserCircle,
  X,
} from "lucide-react";

import BrandLogo from "./BrandLogo";
import JarvisLogo from "@/components/ai/JarvisLogo";
import Avatar from "@/components/ui/Avatar";
import Toast from "@/components/ui/Toast";
import useAuth from "@/hooks/useAuth";

function JarvisSidebarIcon({ className }) {
  return <JarvisLogo variant="icon" className={className} />;
}

export default function AppShell({ children, title, subtitle, actions }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const {
    user,
    isAuthenticated,
    isLoading,
    isPreviewMode,
    barters,
    unreadNotificationsCount,
    logout,
    toast,
    dismissToast,
  } = useAuth();

  const pendingIncomingCount = barters.filter(
    (b) => b.status === "PENDING" && b.direction === "INCOMING"
  ).length;

  const navItems = [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "My Skills", href: "/skills", icon: BookOpen },
    { label: "Explore Matches", href: "/explore", icon: Compass },
    {
      label: "My Barters",
      href: "/barters",
      icon: ArrowLeftRight,
      badge: pendingIncomingCount > 0 ? pendingIncomingCount : null,
    },
    {
      label: "Messages",
      href: "/messages",
      icon: MessageSquare,
      matchPrefix: "/messages",
    },
    { label: "Credits Wallet", href: "/wallet", icon: Coins },
    { label: "My Certificates", href: "/certificates", icon: Award },
    { label: "JARVIS AI", href: "/ai-assistant", icon: JarvisSidebarIcon },
    { label: "My Profile", href: "/profile", icon: UserCircle },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  const isActive = (item) => {
    if (item.matchPrefix) return pathname?.startsWith(item.matchPrefix);
    return pathname === item.href;
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <div className="flex items-center gap-3 text-sm text-ink-secondary">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-forest-200 border-t-forest-600" />
          Loading workspace…
        </div>
      </div>
    );
  }

  // Soft protected-route gate for unauthenticated visitors
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4">
        <div className="card max-w-md w-full p-8 text-center">
          <div className="mb-4 flex justify-center">
            <BrandLogo href="/" />
          </div>
          <h1 className="text-xl font-bold text-ink">Sign in to your workspace</h1>
          <p className="mt-2 text-sm text-ink-secondary">
            This student workspace requires an active session. Sign in with your
            college email or open the interactive preview.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link href="/login" className="btn-primary">
              Go to Login
            </Link>
            <Link href="/register" className="btn-secondary">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-line">
      <div className="flex h-16 items-center justify-between px-5 border-b border-line">
        <BrandLogo href="/dashboard" size="sm" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-ink-muted hover:bg-paper-subtle lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto thin-scrollbar px-3 py-4 space-y-1" aria-label="Sidebar">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-forest-50 text-forest-700"
                  : "text-ink-secondary hover:bg-paper-subtle hover:text-ink"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active ? "text-forest-600" : "text-ink-muted group-hover:text-ink-secondary"
                  }`}
                />
                {item.label}
              </span>
              {item.badge && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-terra-500 px-1.5 font-mono text-[11px] font-semibold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line p-3 space-y-2">
        <Link
          href="/admin"
          onClick={() => setSidebarOpen(false)}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
            pathname === "/admin"
              ? "bg-forest-50 text-forest-700"
              : "text-ink-muted hover:bg-paper-subtle hover:text-ink"
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          Admin Console
        </Link>
        <div className="flex items-center gap-3 rounded-lg bg-paper-subtle/70 px-3 py-2.5">
          <Avatar name={user?.full_name} src={user?.avatar_url} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{user?.full_name}</p>
            <p className="truncate text-xs text-ink-muted">{user?.college_name}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-brick-50 hover:text-brick-600"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/35 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {isPreviewMode && (
          <div className="border-b border-ochre-200 bg-ochre-50 px-4 py-1.5 text-center text-xs font-medium text-ochre-700">
            Frontend Preview Mode — displaying sample student data locally. Backend API is not yet connected.
          </div>
        )}

        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-line bg-paper/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-line bg-white p-2 text-ink lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              {title && (
                <h1 className="truncate text-lg font-bold text-ink sm:text-xl">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="hidden truncate text-xs text-ink-secondary sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-ink-secondary transition-colors hover:bg-paper-subtle hover:text-ink"
              aria-label={`Notifications (${unreadNotificationsCount} unread)`}
            >
              <Bell className="h-4 w-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-terra-500 px-1 font-mono text-[10px] font-semibold text-white">
                  {unreadNotificationsCount}
                </span>
              )}
            </Link>
            <Link
              href="/wallet"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slateTeal-200 bg-slateTeal-50 px-3 py-1 text-xs font-semibold text-slateTeal-700 transition-colors hover:bg-slateTeal-100/70"
            >
              <Coins className="h-3.5 w-3.5" />
              <span className="font-mono tabular-nums">{user?.skill_credits ?? 0}</span> Credits
            </Link>
            {actions}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
