"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  Clock,
  Crown,
  ReceiptText,
  ShoppingBag,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { RoleGate } from "@/components/dashboard/RoleGate";
import { DashboardSkeleton, ErrorState, PageHeader, StatCard } from "@/components/dashboard/shared";

interface AdminStats {
  totalUsers: number;
  totalVendors: number;
  totalCustomers: number;
  premiumVendors: number;
  totalMenuItems: number;
  pendingMenuItems: number;
  approvedMenuItems: number;
  totalOrders: number;
  pendingOrders: number;
  acceptedOrders: number;
  totalTransactions: number;
  transactionRevenue: number;
  ordersLast7Days: { date: string; count: number }[];
}

export default function AdminOverviewPage() {
  return (
    <RoleGate allowed={["admin"]}>
      {() => <AdminOverview />}
    </RoleGate>
  );
}

function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await apiFetch<AdminStats>("/api/dashboard/stats"));
    } catch {
      setError("Admin statistics could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  if (loading) return <DashboardSkeleton cards={4} />;
  if (error || !stats) return <ErrorState message={error || "No data available"} onRetry={() => setReloadKey((k) => k + 1)} />;

  const chartData = stats.ordersLast7Days.map((d) => ({
    ...d,
    label: d.date.slice(5),
  }));

  const totalsData = [
    { name: "Customers", value: stats.totalCustomers },
    { name: "Vendors", value: stats.totalVendors },
    { name: "Menu items", value: stats.totalMenuItems },
    { name: "Orders", value: stats.totalOrders },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title="Admin Overview" description="Platform-wide users, menu, orders and Premium revenue." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Registered Users" value={stats.totalUsers} icon={Users} hint={`${stats.totalVendors} vendors · ${stats.totalCustomers} customers`} />
        <StatCard title="Premium Vendors" value={stats.premiumVendors} icon={Crown} hint="On the Premium plan" />
        <StatCard title="Total Menu Items" value={stats.totalMenuItems} icon={UtensilsCrossed} hint={`${stats.approvedMenuItems} approved`} />
        <StatCard title="Pending Approvals" value={stats.pendingMenuItems} icon={Clock} hint="Items waiting for review" />
        <StatCard title="Total Orders" value={stats.totalOrders} icon={ShoppingBag} hint={`${stats.pendingOrders} pending · ${stats.acceptedOrders} accepted`} />
        <StatCard title="Transactions" value={stats.totalTransactions} icon={ReceiptText} hint="Premium payments recorded" />
        <StatCard title="Premium Revenue" value={formatPrice(stats.transactionRevenue)} icon={Wallet} hint="From paid transactions" />
        <StatCard title="Awaiting Review" value={stats.pendingMenuItems} icon={Clock} hint={
          stats.pendingMenuItems > 0 ? "Action needed in Manage Menu Items" : "Queue is clear"
        } />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Orders — Last 7 Days</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" name="Orders" stroke="#dc2626" fill="#f97316" fillOpacity={0.35} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Platform Totals</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={totalsData} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} className="fill-muted-foreground" interval={0} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} className="fill-muted-foreground" />
                  <Tooltip />
                  <Bar dataKey="value" name="Count" fill="#dc2626" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { href: "/dashboard/admin/users", label: "Manage Users", text: "Search users, filter by role or plan, block and unblock accounts." },
          { href: "/dashboard/admin/menu-items", label: "Manage Menu Items", text: "Approve, reject, deactivate or delete submitted items." },
          { href: "/dashboard/admin/transactions", label: "Transactions", text: "Review Premium payment records from Stripe-verified webhooks." },
        ].map((link) => (
          <Link key={link.href} href={link.href} className="group rounded-xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="flex items-center justify-between font-semibold">
              {link.label} <ArrowRight className="size-4 text-primary transition group-hover:translate-x-0.5" />
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{link.text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
