"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@workspace/ui/components/badge";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { cn } from "@workspace/ui/lib/utils";
import { apiDelete, apiFetch, apiPatch } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import type { MenuItem, Paginated } from "@/lib/types";
import { RoleGate } from "@/components/dashboard/RoleGate";
import { DashboardSkeleton, EmptyState, ErrorState, ItemStatusBadge, PageHeader } from "@/components/dashboard/shared";

const STATUS_FILTERS = [
  { label: "All", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "Inactive", value: "inactive" },
] as const;

export default function VendorMenuItemsPage() {
  return (
    <RoleGate allowed={["vendor"]}>
      {() => <VendorMenuItems />}
    </RoleGate>
  );
}

function VendorMenuItems() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (status) params.set("status", status);
      if (search.trim()) params.set("search", search.trim());
      const data = await apiFetch<Paginated<MenuItem>>(`/api/vendor/menu-items?${params.toString()}`);
      setItems(data.items);
      setTotalPages(data.totalPages);
    } catch {
      setError("Your menu items could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  async function handleAvailability(item: MenuItem) {
    setBusyId(item.id);
    try {
      const isActive = item.status !== "approved";
      await apiPatch(`/api/vendor/menu-items/${item.id}/availability`, { isActive });
      toast.success(isActive ? "Menu item activated" : "Menu item deactivated");
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update availability");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: MenuItem) {
    setBusyId(item.id);
    try {
      await apiDelete(`/api/vendor/menu-items/${item.id}`);
      toast.success("Menu item deleted");
      setConfirmDeleteId(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete this item");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Menu Items"
        description="Manage your pizzas and sides. New or edited items need admin approval before they are public."
        action={
          <Link href="/dashboard/vendor/menu-items/new" className={cn(buttonVariants())}>
            <Plus className="mr-1 size-4" /> Add Menu Item
          </Link>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <Button key={f.value} size="sm" variant={status === f.value ? "default" : "outline"} onClick={() => { setStatus(f.value); setPage(1); }}>
              {f.label}
            </Button>
          ))}
        </div>
        <Input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search your items..."
          className="sm:max-w-64"
          aria-label="Search your menu items"
        />
      </div>

      {loading ? (
        <DashboardSkeleton cards={2} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No menu items found"
          description="Add your first pizza or side to start receiving orders."
          action={<Link href="/dashboard/vendor/menu-items/new" className={cn(buttonVariants())}>Add Menu Item</Link>}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b last:border-0 hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted">
                          {item.images?.[0] ? (
                            <Image src={item.images[0]} alt="" fill sizes="48px" className="object-cover" />
                          ) : (
                            <span className="flex h-full items-center justify-center text-[10px] text-muted-foreground">No image</span>
                          )}
                        </span>
                        <span className="font-medium">{item.itemName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{item.category}</td>
                    <td className="px-4 py-3 font-medium">{formatPrice(item.price)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.location}</td>
                    <td className="px-4 py-3"><ItemStatusBadge status={item.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {(item.status === "approved" || item.status === "inactive") && (
                          <Button size="sm" variant="outline" disabled={busyId === item.id} onClick={() => handleAvailability(item)}>
                            {item.status === "approved" ? "Deactivate" : "Activate"}
                          </Button>
                        )}
                        <Link href={`/dashboard/vendor/menu-items/${item.id}/edit`} className={cn(buttonVariants({ size: "sm", variant: "secondary" }))}>
                          <Pencil className="size-3.5" /> Edit
                        </Link>
                        {confirmDeleteId === item.id ? (
                          <>
                            <Button size="sm" variant="destructive" disabled={busyId === item.id} onClick={() => handleDelete(item)}>Confirm delete</Button>
                            <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteId(null)}>Keep</Button>
                          </>
                        ) : (
                          <Button size="sm" variant="ghost" disabled={busyId === item.id} onClick={() => setConfirmDeleteId(item.id)} aria-label={`Delete ${item.itemName}`}>
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-muted-foreground">
            Editing an approved or rejected item sends it back to <Badge variant="warning" className="mx-0.5">Pending</Badge> for admin re-approval.
          </p>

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
