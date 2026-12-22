"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Check, ChevronLeft, ChevronRight, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { apiDelete, apiFetch, apiPatch } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import type { MenuItem, Paginated } from "@/lib/types";
import { RoleGate } from "@/components/dashboard/RoleGate";
import { DashboardSkeleton, EmptyState, ErrorState, ItemStatusBadge, PageHeader } from "@/components/dashboard/shared";

const STATUS_FILTERS = [
  { label: "Pending Review", value: "pending" },
  { label: "All", value: "" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "Inactive", value: "inactive" },
] as const;

export default function AdminMenuItemsPage() {
  return (
    <RoleGate allowed={["admin"]}>
      {() => <AdminMenuItems />}
    </RoleGate>
  );
}

function AdminMenuItems() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("pending");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (status) params.set("status", status);
      if (search) params.set("search", search);
      const data = await apiFetch<Paginated<MenuItem>>(`/api/admin/menu-items?${params.toString()}`);
      setItems(data.items);
      setTotalPages(data.totalPages);
    } catch {
      setError("Menu items could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  async function handleStatus(item: MenuItem, nextStatus: "approved" | "rejected" | "inactive") {
    setBusyId(item.id);
    try {
      await apiPatch(`/api/admin/menu-items/${item.id}/status`, { status: nextStatus });
      toast.success(`"${item.itemName}" ${nextStatus} successfully`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update this item");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: MenuItem) {
    setBusyId(item.id);
    try {
      await apiDelete(`/api/admin/menu-items/${item.id}`);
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
      <PageHeader title="Manage Menu Items" description="Review pending submissions and moderate published items. Only approved items are public." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <Button key={f.value} size="sm" variant={status === f.value ? "default" : "outline"} onClick={() => { setStatus(f.value); setPage(1); }}>
              {f.label}
            </Button>
          ))}
        </div>
        <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search items..." className="sm:max-w-64" aria-label="Search menu items" />
      </div>

      {loading ? (
        <DashboardSkeleton cards={2} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No items in this view"
          description={status === "pending" ? "There are no items waiting for review right now." : "No menu items match this filter."}
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((item) => {
              const vendorName = item.vendor?.businessName || item.vendor?.name || "Unknown vendor";
              const expanded = expandedId === item.id;
              return (
                <article key={item.id} className="rounded-xl border bg-card p-4 shadow-sm">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {item.images?.[0] ? (
                        <Image src={item.images[0]} alt="" fill sizes="96px" className="object-cover" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-xs text-muted-foreground">No image</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{item.itemName}</h3>
                        <ItemStatusBadge status={item.status} />
                        <Badge variant="secondary">{item.category}</Badge>
                        {item.vendor?.subscriptionPlan === "premium" && <Badge variant="premium">Premium Vendor</Badge>}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {vendorName} · {item.location} · <span className="font-medium text-foreground">{formatPrice(item.price)}</span> · Submitted {formatDate(item.createdAt)}
                      </p>
                      <p className={expanded ? "mt-2 text-sm leading-relaxed" : "mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground"}>
                        {item.description}
                      </p>
                      <button type="button" className="mt-1 text-sm font-medium text-primary hover:underline" onClick={() => setExpandedId(expanded ? null : item.id)}>
                        {expanded ? "Show less" : "Read full description"}
                      </button>
                      {item.images.length > 1 && (
                        <p className="mt-1 text-xs text-muted-foreground">{item.images.length} images attached</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t pt-3">
                    {item.status === "pending" && (
                      <>
                        <Button size="sm" disabled={busyId === item.id} onClick={() => handleStatus(item, "approved")}>
                          <Check className="size-4" /> Approve
                        </Button>
                        <Button size="sm" variant="outline" className="border-destructive/50 text-destructive hover:text-destructive" disabled={busyId === item.id} onClick={() => handleStatus(item, "rejected")}>
                          <X className="size-4" /> Reject
                        </Button>
                      </>
                    )}
                    {item.status === "approved" && (
                      <Button size="sm" variant="outline" disabled={busyId === item.id} onClick={() => handleStatus(item, "inactive")}>
                        Deactivate
                      </Button>
                    )}
                    {item.status === "inactive" && (
                      <Button size="sm" disabled={busyId === item.id} onClick={() => handleStatus(item, "approved")}>
                        Activate (approve)
                      </Button>
                    )}
                    {item.status === "rejected" && (
                      <Button size="sm" disabled={busyId === item.id} onClick={() => handleStatus(item, "approved")}>
                        Approve anyway
                      </Button>
                    )}
                    {confirmDeleteId === item.id ? (
                      <>
                        <Button size="sm" variant="destructive" disabled={busyId === item.id} onClick={() => handleDelete(item)}>Confirm delete</Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteId(null)}>Keep</Button>
                      </>
                    ) : (
                      <Button size="sm" variant="ghost" disabled={busyId === item.id} onClick={() => setConfirmDeleteId(item.id)}>
                        <Trash2 className="size-4 text-destructive" /> Delete
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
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
