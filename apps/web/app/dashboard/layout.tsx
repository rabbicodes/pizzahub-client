
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogOut,
  MenuSquare,
  ReceiptText,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Users,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";

import { signOut, useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { dashboardPathForRole, roleLabel } from "@/lib/roles";
import type { ApiUser, Role } from "@/lib/types";

import { DashboardUserProvider } from "@/components/dashboard/user-context";
import { DashboardSkeleton } from "@/components/dashboard/shared";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  customer: [
    {
      label: "Overview",
      href: "/dashboard/customer",
      icon: LayoutDashboard,
    },
    {
      label: "My Orders",
      href: "/dashboard/customer/orders",
      icon: ShoppingBag,
    },
    {
      label: "Profile Settings",
      href: "/dashboard/profile",
      icon: Settings,
    },
  ],

  vendor: [
    {
      label: "Overview",
      href: "/dashboard/vendor",
      icon: LayoutDashboard,
    },
    {
      label: "My Menu Items",
      href: "/dashboard/vendor/menu-items",
      icon: UtensilsCrossed,
    },
    {
      label: "Add Menu Item",
      href: "/dashboard/vendor/menu-items/new",
      icon: MenuSquare,
    },
    {
      label: "Customer Orders",
      href: "/dashboard/vendor/orders",
      icon: ShoppingBag,
    },
    {
      label: "Subscription",
      href: "/dashboard/vendor/subscription",
      icon: Wallet,
    },
    {
      label: "Profile Settings",
      href: "/dashboard/profile",
      icon: Settings,
    },
  ],

  admin: [
    {
      label: "Overview",
      href: "/dashboard/admin",
      icon: LayoutDashboard,
    },
    {
      label: "Manage Users",
      href: "/dashboard/admin/users",
      icon: Users,
    },
    {
      label: "Manage Menu Items",
      href: "/dashboard/admin/menu-items",
      icon: UtensilsCrossed,
    },
    {
      label: "Transactions",
      href: "/dashboard/admin/transactions",
      icon: ReceiptText,
    },
    {
      label: "Profile Settings",
      href: "/dashboard/profile",
      icon: Settings,
    },
  ],
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const { data: session, isPending } = useSession();

  const [user, setUser] = useState<ApiUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Fetch the latest logged-in user's information.
  const refreshUser = useCallback(async () => {
    const me = await apiFetch<ApiUser>("/api/users/me");

    setUser(me);

    return me;
  }, []);

  // Initial user loading.
  useEffect(() => {
    if (isPending) return;

    if (!session) {
      router.replace("/signin");
      return;
    }

    let cancelled = false;

    async function loadUser() {
      setLoadingUser(true);

      try {
        const me = await apiFetch<ApiUser>("/api/users/me");

        if (!cancelled) {
          setUser(me);
        }
      } catch {
        if (!cancelled) {
          toast.error(
            "Could not load your account. Please sign in again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingUser(false);
        }
      }
    }

    loadUser();

    return () => {
      cancelled = true;
    };
  }, [isPending, session, router]);

  // Listen for profile updates and refresh user information.
  useEffect(() => {
    function onUserUpdated() {
      refreshUser().catch(() => {});
    }

    window.addEventListener(
      "pizzahub:user-updated",
      onUserUpdated
    );

    return () => {
      window.removeEventListener(
        "pizzahub:user-updated",
        onUserUpdated
      );
    };
  }, [refreshUser]);

  async function handleLogout() {
    await signOut();

    toast.success("Logged out successfully");

    router.push("/");
    router.refresh();
  }

  if (isPending || !session) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <DashboardSkeleton />
      </div>
    );
  }

  const navItems = user
    ? NAV_BY_ROLE[user.role] || NAV_BY_ROLE.customer
    : NAV_BY_ROLE.customer;

  const isActive = (href: string) =>
    href === "/dashboard/profile"
      ? pathname === href
      : pathname === href ||
        (href !== "/dashboard/customer" &&
          href !== "/dashboard/vendor" &&
          href !== "/dashboard/admin" &&
          pathname.startsWith(`${href}/`));

  const sidebarContent = (
    <>
      {user && (
        <div className="border-b px-4 py-4">
          <div className="flex items-center gap-3">
            {user.image ? (
              <Image
                src={user.image}
                alt=""
                width={40}
                height={40}
                className="size-10 rounded-full object-cover"
              />
            ) : (
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 font-bold text-white">
                {user.name.charAt(0).toUpperCase()}
              </span>
            )}

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user.name}
              </p>

              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <Badge variant="secondary">
              {roleLabel(user.role)}
            </Badge>

            {user.role === "vendor" &&
              user.subscriptionPlan === "premium" && (
                <Badge variant="premium">Premium</Badge>
              )}

            {user.role === "vendor" &&
              user.subscriptionPlan !== "premium" && (
                <Badge variant="outline">Free Plan</Badge>
              )}
          </div>
        </div>
      )}

      <nav
        className="flex gap-1 p-3 md:flex-col"
        aria-label="Dashboard"
      >
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition",
                isActive(item.href)
                  ? "bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="size-4 shrink-0" />

              <span className="whitespace-nowrap">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="hidden border-t p-3 md:mt-auto md:block">
        <Button
          variant="ghost"
          className="w-full justify-start text-destructive hover:text-destructive"
          onClick={handleLogout}
        >
          <LogOut className="mr-2 size-4" />
          Logout
        </Button>
      </div>
    </>
  );

  return (
    <DashboardUserProvider
      user={user}
      loading={loadingUser}
      refreshUser={refreshUser}
    >
      <div className="mx-auto flex max-w-[1600px] flex-col md:flex-row">
        <aside className="sticky top-16 z-30 flex h-auto shrink-0 flex-col overflow-x-auto border-b bg-card md:sticky md:top-16 md:h-[calc(100vh-4rem)] md:w-64 md:overflow-y-auto md:border-b-0 md:border-r">
          {sidebarContent}
        </aside>

        <div className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {user?.isBlocked ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-5 py-6">
              <p className="flex items-center gap-2 font-semibold text-destructive">
                <ShieldAlert className="size-5" />
                Your account has been blocked
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                Blocked users cannot use protected PizzaHub features.
                Please contact the administrator if you believe this is a mistake.
              </p>
            </div>
          ) : loadingUser || !user ? (
            <DashboardSkeleton />
          ) : (
            children
          )}
        </div>
      </div>
    </DashboardUserProvider>
  );
}
