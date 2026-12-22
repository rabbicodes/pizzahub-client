"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { buttonVariants } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { useDashboardUser } from "./user-context";
import { dashboardPathForRole } from "@/lib/roles";
import type { ApiUser, Role } from "@/lib/types";
import { DashboardSkeleton } from "./shared";

export function RoleGate({
  allowed,
  children,
}: {
  allowed: Role[];
  children: (user: ApiUser) => React.ReactNode;
}) {
  const { user, loading } = useDashboardUser();
  const router = useRouter();

  const isAllowed = Boolean(user && allowed.includes(user.role));

  useEffect(() => {
    if (!loading && user && !allowed.includes(user.role)) {
      router.replace(dashboardPathForRole(user.role));
    }
  }, [loading, user, allowed, router]);

  if (loading || !user) return <DashboardSkeleton />;
  if (!isAllowed) {
    return (
      <div className="rounded-xl border border-dashed bg-card px-6 py-16 text-center">
        <ShieldAlert className="mx-auto size-10 text-muted-foreground" />
        <h2 className="mt-3 font-semibold">Access restricted</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          This area is for {allowed.join(" / ")} accounts only. Redirecting you to your own dashboard...
        </p>
        <Link href={dashboardPathForRole(user.role)} className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>
          Go to my dashboard
        </Link>
      </div>
    );
  }
  return <>{children(user)}</>;
}
