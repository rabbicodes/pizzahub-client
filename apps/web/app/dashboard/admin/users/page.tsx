"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Ban, CheckCircle2, ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { apiFetch, apiPatch } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { roleLabel } from "@/lib/roles";
import { labelClass, selectClass } from "@/lib/ui-classes";
import type { ApiUser, Paginated } from "@/lib/types";
import { RoleGate } from "@/components/dashboard/RoleGate";
import { DashboardSkeleton, EmptyState, ErrorState, PageHeader } from "@/components/dashboard/shared";

interface UserDetail {
  user: ApiUser;
  stats: { menuItems: number; ordersAsCustomer: number; ordersAsVendor: number; transactions: number };
}

export default function AdminUsersPage() {
  return (
    <RoleGate allowed={["admin"]}>
      {(currentUser) => <AdminUsers currentUserId={currentUser.id} />}
    </RoleGate>
  );
}

function AdminUsers({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [plan, setPlan] = useState("");
  const [blocked, setBlocked] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (search) params.set("search", search);
      if (role) params.set("role", role);
      if (plan) params.set("subscriptionPlan", plan);
      if (blocked) params.set("isBlocked", blocked);
      const data = await apiFetch<Paginated<ApiUser>>(`/api/admin/users?${params.toString()}`);
      setUsers(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch {
      setError("Users could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [page, search, role, plan, blocked]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  async function handleBlock(user: ApiUser) {
    setBusyId(user.id);
    try {
      const updated = await apiPatch<ApiUser>(`/api/admin/users/${user.id}/block`, { isBlocked: !user.isBlocked });
      toast.success(updated.isBlocked ? "User blocked successfully" : "User unblocked successfully");
      setReloadKey((k) => k + 1);
      if (detail?.user.id === user.id) setDetail((d) => (d ? { ...d, user: updated } : d));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update this user");
    } finally {
      setBusyId(null);
    }
  }

  async function handleView(user: ApiUser) {
    setLoadingDetail(true);
    try {
      const data = await apiFetch<UserDetail>(`/api/admin/users/${user.id}`);
      setDetail(data);
    } catch {
      toast.error("User details could not be loaded");
    } finally {
      setLoadingDetail(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Manage Users" description={`${total} registered user${total === 1 ? "" : "s"} on PizzaHub.`} />

      <div className="grid gap-4 rounded-xl border bg-card p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="userSearch" className={labelClass}>Search name or email</label>
          <Input id="userSearch" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search users..." />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="roleFilter" className={labelClass}>Role</label>
          <select id="roleFilter" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className={selectClass}>
            <option value="">All roles</option>
            <option value="customer">Customer</option>
            <option value="vendor">Vendor</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="planFilter" className={labelClass}>Subscription</label>
          <select id="planFilter" value={plan} onChange={(e) => { setPlan(e.target.value); setPage(1); }} className={selectClass}>
            <option value="">All plans</option>
            <option value="free">Free</option>
            <option value="premium">Premium</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="blockedFilter" className={labelClass}>Status</label>
          <select id="blockedFilter" value={blocked} onChange={(e) => { setBlocked(e.target.value); setPage(1); }} className={selectClass}>
            <option value="">All statuses</option>
            <option value="false">Active</option>
            <option value="true">Blocked</option>
          </select>
        </div>
      </div>

      {detail && (
        <Card className="border-primary/40">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>User Details</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => setDetail(null)}>Close</Button>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-muted-foreground">Name</p>
              <p className="font-medium">{detail.user.name}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Email</p>
              <p className="font-medium">{detail.user.email}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Role / Plan</p>
              <p className="font-medium">{roleLabel(detail.user.role)} · {detail.user.subscriptionPlan}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Registered</p>
              <p className="font-medium">{formatDateTime(detail.user.createdAt)}</p>
            </div>
            {detail.user.role === "vendor" && (
              <>
                <div><p className="text-muted-foreground">Business</p><p className="font-medium">{detail.user.businessName || "—"}</p></div>
                <div><p className="text-muted-foreground">Menu Items</p><p className="font-medium">{detail.stats.menuItems}</p></div>
                <div><p className="text-muted-foreground">Vendor Orders</p><p className="font-medium">{detail.stats.ordersAsVendor}</p></div>
                <div><p className="text-muted-foreground">Transactions</p><p className="font-medium">{detail.stats.transactions}</p></div>
              </>
            )}
            {detail.user.role === "customer" && (
              <div><p className="text-muted-foreground">Orders Placed</p><p className="font-medium">{detail.stats.ordersAsCustomer}</p></div>
            )}
          </CardContent>
        </Card>
      )}

      {loading ? (
        <DashboardSkeleton cards={2} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Try a different search or filter combination." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b last:border-0 hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {user.image ? (
                          <Image src={user.image} alt="" width={36} height={36} className="size-9 rounded-full object-cover" />
                        ) : (
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-xs font-bold text-white">
                            {user.name.charAt(0).toUpperCase()}
                          </span>
                        )}
                        <span>
                          <span className="block font-medium">{user.name}{user.id === currentUserId && <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>}</span>
                          <span className="block text-xs text-muted-foreground">{user.email}</span>
                          {user.businessName && <span className="block text-xs text-muted-foreground">{user.businessName}</span>}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><Badge variant="secondary">{roleLabel(user.role)}</Badge></td>
                    <td className="px-4 py-3">
                      {user.subscriptionPlan === "premium" ? <Badge variant="premium">Premium</Badge> : <Badge variant="outline">Free</Badge>}
                    </td>
                    <td className="px-4 py-3">
                      {user.isBlocked ? <Badge variant="destructive">Blocked</Badge> : <Badge variant="success">Active</Badge>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button size="sm" variant="outline" disabled={loadingDetail} onClick={() => handleView(user)}>
                          <Eye className="size-3.5" /> View
                        </Button>
                        {user.id !== currentUserId && (
                          <Button
                            size="sm"
                            variant={user.isBlocked ? "secondary" : "outline"}
                            className={user.isBlocked ? "" : "border-destructive/50 text-destructive hover:text-destructive"}
                            disabled={busyId === user.id}
                            onClick={() => handleBlock(user)}
                          >
                            {user.isBlocked ? <><CheckCircle2 className="size-3.5" /> Unblock</> : <><Ban className="size-3.5" /> Block</>}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                <ChevronLeft className="size-4" /> Previous
              </Button>
              <span className="px-2 text-sm text-muted-foreground">Page {page} of {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next <ChevronRight className="size-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
