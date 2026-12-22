"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, ShoppingBag, XCircle } from "lucide-react";
import { buttonVariants } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { apiFetch } from "@/lib/api";
import type { Order, Paginated } from "@/lib/types";
import { RoleGate } from "@/components/dashboard/RoleGate";
import { DashboardSkeleton, EmptyState, ErrorState, PageHeader, StatCard } from "@/components/dashboard/shared";
import { OrderRow } from "@/components/orders/OrderRow";

interface CustomerStats {
  totalOrders: number;
  pendingOrders: number;
  acceptedOrders: number;
  rejectedOrders: number;
  cancelledOrders: number;
}

export default function CustomerOverviewPage() {
  return (
    <RoleGate allowed={["customer"]}>
      {() => <CustomerOverview />}
    </RoleGate>
  );
}

function CustomerOverview() {
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [recent, setRecent] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, ordersData] = await Promise.all([
        apiFetch<CustomerStats>("/api/dashboard/stats"),
        apiFetch<Paginated<Order>>("/api/orders/my?limit=5&page=1"),
      ]);
      setStats(statsData);
      setRecent(ordersData.items);
    } catch {
      setError("Dashboard data could not be loaded.");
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
        title="Customer Overview"
        description="Your PizzaHub ordering activity at a glance."
        action={
          <Link href="/menu" className={cn(buttonVariants())}>
            Order more pizza <ArrowRight className="ml-1 size-4" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Orders" value={stats.totalOrders} icon={ShoppingBag} />
        <StatCard title="Pending Orders" value={stats.pendingOrders} icon={Clock} hint="Waiting for the restaurant" />
        <StatCard title="Accepted Orders" value={stats.acceptedOrders} icon={CheckCircle2} hint="Confirmed by restaurants" />
        <StatCard title="Rejected / Cancelled" value={stats.rejectedOrders + stats.cancelledOrders} icon={XCircle} hint={`${stats.rejectedOrders} rejected · ${stats.cancelledOrders} cancelled`} />
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent Orders</h2>
          <Link href="/dashboard/customer/orders" className="text-sm font-medium text-primary hover:underline">
            View all orders
          </Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="When you order from a restaurant, it will appear here."
            action={<Link href="/menu" className={cn(buttonVariants())}>Browse Menu</Link>}
          />
        ) : (
          <div className="space-y-3">
            {recent.map((order) => (
              <OrderRow key={order.id} order={order} href={`/dashboard/customer/orders/${order.id}`} counterparty="vendor" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
