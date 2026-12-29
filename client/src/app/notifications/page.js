"use client";

import Link from "next/link";
import { Bell, CheckCheck, CheckCircle2 } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import EmptyState from "@/components/ui/EmptyState";
import useAuth from "@/hooks/useAuth";

export default function NotificationsPage() {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAuth();

  return (
    <AppShell
      title="Notifications"
      subtitle={`${unreadNotificationsCount} unread updates across barters, sessions, meetings, and certificates.`}
      actions={
        unreadNotificationsCount > 0 ? (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="btn-secondary py-2 text-xs sm:text-sm"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </button>
        ) : null
      }
    >
      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Updates on barter requests, meeting links, credits, and certificates will appear here."
        />
      ) : (
        <section className="card divide-y divide-line overflow-hidden">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center ${
                item.read ? "bg-white" : "bg-forest-50/45"
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    item.read ? "bg-line-strong" : "bg-terra-500"
                  }`}
                />
                <div className="min-w-0">
                  <Link
                    href={item.href || "/dashboard"}
                    onClick={() => markNotificationRead(item.id)}
                    className="text-sm font-semibold text-ink hover:text-forest-700"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-ink-secondary">{item.body}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">{item.time}</p>
                </div>
              </div>

              {!item.read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(item.id)}
                  className="btn-ghost shrink-0 text-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark read
                </button>
              )}
            </div>
          ))}
        </section>
      )}
    </AppShell>
  );
}
