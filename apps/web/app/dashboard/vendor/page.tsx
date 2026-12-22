"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Crown, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { Badge } from "@workspace/ui/components/badge";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { cn } from "@workspace/ui/lib/utils";
import { apiFetch } from "@/lib/api";
import type { Order, Paginated } from "@/lib/types";
import { RoleGate } from "@/components/dashboard/RoleGate";
import { DashboardSkeleton, EmptyState, ErrorState, PageHeader, StatCard } from "@/components/dashboard/shared";
import { OrderRow } from "@/components/orders/OrderRow";

interface VendorStats {
  totalMenuItems: number;
  activeMenuItems: number;
  pendingMenuItems: number;
  rejectedMenuItems: number;
  totalOrders: number;
  pendingOrders: number;
  acceptedOrders: number;
  isPremium: boolean;
  subscriptionPlan: string;
}

export default function VendorOverviewPage() {
  return (
    <RoleGate allowed={["vendor"]}>
      {(user) => <VendorOverview isPremium={user.subscriptionPlan === "premium"} />}
    </RoleGate>
  );
}

function VendorOverview({ isPremium }: { isPremium: boolean }) {
  const [stats, setStats] = useState<VendorStats | null>(null);
  const [recent, setRecent] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, ordersData] = await Promise.all([
        apiFetch<VendorStats>("/api/dashboard/stats"),
        apiFetch<Paginated<Order>>("/api/vendor/orders?limit=5&page=1"),
      ]);
      setStats(statsData);
      setRecent(ordersData.items);
    } catch {
      setError("Vendor dashboard data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  if (loading) return <DashboardSkeleton />;
  if (error || !stats) return <ErrorState message={error || "No data available"} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Vendor Overview"
        description="Your menu, orders and subscription at a glance."
        action={
          <Link href="/dashboard/vendor/menu-items/new" className={cn(buttonVariants())}>
            Add Menu Item <ArrowRight className="ml-1 size-4" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Menu Items" value={stats.totalMenuItems} icon={UtensilsCrossed} />
        <StatCard title="Active (Approved)" value={stats.activeMenuItems} icon={CheckCircle2} hint={isPremium ? "Unlimited on Premium" : "Free plan max: 3 active items"} />
        <StatCard title="Pending Approval" value={stats.pendingMenuItems} icon={Clock} hint="Waiting for admin review" />
        <StatCard title="Customer Orders" value={stats.totalOrders} icon={ShoppingBag} hint={`${stats.pendingOrders} pending · ${stats.acceptedOrders} accepted`} />
      </div>

      <Card className={cn(isPremium ? "border-orange-300 bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-950/30 dark:to-orange-950/30" : "")}>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <Crown className="size-5 text-primary" /> Subscription Plan
          </CardTitle>
          {isPremium ? <Badge variant="premium">Premium Active</Badge> : <Badge variant="outline">Free Plan</Badge>}
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-sm text-muted-foreground">
            {isPremium
              ? "You have unlimited menu items, a Premium badge, and featured placement on the homepage."
              : "Free vendors can publish up to 3 active menu items. Upgrade once to Premium for unlimited items, a Premium badge and featured placement."}
          </p>
          {!isPremium && (
            <Link href="/dashboard/vendor/subscription" className={cn(buttonVariants())}>Upgrade to Premium</Link>
          )}
        </CardContent>
      </Card>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent Customer Orders</h2>
          <Link href="/dashboard/vendor/orders" className="text-sm font-medium text-primary hover:underline">View all orders</Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState title="No incoming orders yet" description="Orders customers place for your menu items will appear here." />
        ) : (
          <div className="space-y-3">
            {recent.map((order) => (
              <OrderRow key={order.id} order={order} counterparty="customer" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
