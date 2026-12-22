"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, Menu as MenuIcon, Pizza, Settings, LayoutDashboard, X } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { Badge } from "@workspace/ui/components/badge";
import { signOut, useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { dashboardPathForRole, roleLabel } from "@/lib/roles";
import type { ApiUser } from "@/lib/types";
import { ThemeToggle } from "./ThemeToggle";

export function Navbar() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [me, setMe] = useState<ApiUser | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const sessionUser = session?.user as
    | { id: string; name: string; email: string; image?: string | null; role?: string; subscriptionPlan?: string }
    | undefined;

  useEffect(() => {
    if (!sessionUser?.id) {
      setMe(null);
      return;
    }
    let cancelled = false;
    apiFetch<ApiUser>("/api/users/me")
      .then((user) => {
        if (!cancelled) setMe(user);
      })
      .catch(() => {
        if (!cancelled) setMe(null);
      });
    return () => {
      cancelled = true;
    };
  }, [sessionUser?.id]);

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const role = me?.role || sessionUser?.role || "customer";
  const displayName = me?.name || sessionUser?.name || "User";
  const displayEmail = me?.email || sessionUser?.email || "";
  const avatar = me?.image || sessionUser?.image || null;
  const isPremiumVendor = role === "vendor" && (me?.subscriptionPlan || sessionUser?.subscriptionPlan) === "premium";
  const dashboardPath = dashboardPathForRole(role);

  async function handleLogout() {
    await signOut();
    setDropdownOpen(false);
    setMobileOpen(false);
    toast.success("Logged out successfully");
    router.push("/");
    router.refresh();
  }

  const navLinkClass =
    "text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <span className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-red-600 to-orange-500 text-white">
            <Pizza className="size-5" />
          </span>
          Pizza<span className="text-primary">Hub</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
          <Link href="/" className={navLinkClass}>Home</Link>
          <Link href="/menu" className={navLinkClass}>Browse Menu</Link>
          {sessionUser && (
            <Link href={dashboardPath} className={navLinkClass}>Dashboard</Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {!isPending && !sessionUser && (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/signin" className={cn(buttonVariants({ variant: "ghost" }))}>
                Sign In
              </Link>
              <Link href="/signup" className={cn(buttonVariants())}>
                Sign Up
              </Link>
            </div>
          )}

          {sessionUser && (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                className="flex items-center gap-2 rounded-full border bg-background py-1 pl-1 pr-2 text-sm font-medium shadow-sm transition hover:bg-muted"
                onClick={() => setDropdownOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={dropdownOpen}
              >
                {avatar ? (
                  <Image src={avatar} alt="" width={28} height={28} className="size-7 rounded-full object-cover" />
                ) : (
                  <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-xs font-bold text-white">
                    {displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-28 truncate lg:block">{displayName}</span>
                <ChevronDown className="size-4 text-muted-foreground" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 z-50 mt-2 w-64 rounded-xl border bg-popover p-2 text-popover-foreground shadow-lg" role="menu">
                  <div className="border-b px-3 py-2">
                    <p className="truncate text-sm font-semibold">{displayName}</p>
                    <p className="truncate text-xs text-muted-foreground">{displayEmail}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Badge variant="secondary">{roleLabel(role)}</Badge>
                      {isPremiumVendor && <Badge variant="premium">Premium Vendor</Badge>}
                    </div>
                  </div>
                  <Link
                    href={dashboardPath}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <LayoutDashboard className="size-4" /> Dashboard
                  </Link>
                  <Link
                    href="/dashboard/profile"
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <Settings className="size-4" /> Profile Settings
                  </Link>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-destructive hover:bg-muted"
                    onClick={handleLogout}
                  >
                    <LogOut className="size-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          )}

          <Button
            variant="outline"
            size="icon"
            className="md:hidden"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X className="size-4" /> : <MenuIcon className="size-4" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t px-4 py-3 md:hidden" aria-label="Mobile">
          <div className="flex flex-col gap-1 text-sm font-medium">
            <Link href="/" className="rounded-md px-3 py-2 hover:bg-muted" onClick={() => setMobileOpen(false)}>Home</Link>
            <Link href="/menu" className="rounded-md px-3 py-2 hover:bg-muted" onClick={() => setMobileOpen(false)}>Browse Menu</Link>
            {sessionUser ? (
              <>
                <Link href={dashboardPath} className="rounded-md px-3 py-2 hover:bg-muted" onClick={() => setMobileOpen(false)}>Dashboard</Link>
                <Link href="/dashboard/profile" className="rounded-md px-3 py-2 hover:bg-muted" onClick={() => setMobileOpen(false)}>Profile Settings</Link>
                <button type="button" className="rounded-md px-3 py-2 text-left text-destructive hover:bg-muted" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/signin" className="rounded-md px-3 py-2 hover:bg-muted" onClick={() => setMobileOpen(false)}>Sign In</Link>
                <Link href="/signup" className="rounded-md px-3 py-2 hover:bg-muted" onClick={() => setMobileOpen(false)}>Sign Up</Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
