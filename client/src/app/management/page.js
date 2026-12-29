"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePlatform } from "@/context/PlatformContext";

export default function ManagementIndexRedirect() {
  const router = useRouter();
  const { authReady, workerUser } = usePlatform();

  useEffect(() => {
    if (!authReady) return;
    router.replace(workerUser ? "/management/dashboard" : "/management/login");
  }, [authReady, workerUser, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-ink-secondary">
      Redirecting to Worker Management Portal…
    </div>
  );
}
