"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { dashboardPathForRole } from "@/lib/roles";
import type { ApiUser } from "@/lib/types";
import { DashboardSkeleton } from "@/components/dashboard/shared";

/** Role home redirect (also the Google OAuth callback target). */
export default function DashboardIndexPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (isPending) return;
    if (!session) {
      router.replace("/signin");
      return;
    }
    let cancelled = false;
    apiFetch<ApiUser>("/api/users/me")
      .then((me) => {
        if (!cancelled) router.replace(dashboardPathForRole(me.role));
      })
      .catch(() => {
        if (!cancelled) router.replace("/dashboard/customer");
      });
    return () => {
      cancelled = true;
    };
  }, [isPending, session, router]);

  return (
    <div className="py-10">
      <DashboardSkeleton cards={3} />
    </div>
  );
}
