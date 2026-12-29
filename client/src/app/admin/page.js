"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePlatform } from "@/context/PlatformContext";

export default function AdminIndexRedirect() {
  const router = useRouter();
  const { authReady, adminUser } = usePlatform();

  useEffect(() => {
    if (!authReady) return;
    router.replace(adminUser ? "/admin/dashboard" : "/admin/login");
  }, [authReady, adminUser, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-ink-secondary">
      Redirecting to Admin Console…
    </div>
  );
}
