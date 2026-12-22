"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { apiFetch, apiPatch } from "@/lib/api";
import type { Order, Paginated } from "@/lib/types";
import { RoleGate } from "@/components/dashboard/RoleGate";
import { DashboardSkeleton, EmptyState, ErrorState, PageHeader } from "@/components/dashboard/shared";
import { OrderRow } from "@/components/orders/OrderRow";

const STATUS_FILTERS = [
  { label: "All", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Accepted", value: "accepted" },
  { label: "Rejected", value: "rejected" },
  { label: "Cancelled", value: "cancelled" },
] as const;

export default function MyOrdersPage() {
  return (
    <RoleGate allowed={["customer"]}>
      {() => <MyOrders />}
    </RoleGate>
  );
}

function MyOrders() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (status) params.set("status", status);
      const data = await apiFetch<Paginated<Order>>(`/api/orders/my?${params.toString()}`);
      setOrders(data.items);
      setTotalPages(data.totalPages);
    } catch {
      setError("Your orders could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  async function handleCancel(orderId: string) {
    setCancellingId(orderId);
    try {
      await apiPatch(`/api/orders/${orderId}/cancel`);
      toast.success("Order cancelled successfully");
      setConfirmCancelId(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not cancel this order");
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My Orders" description="Orders you have placed, with live status from each restaurant." />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter orders by status">
        {STATUS_FILTERS.map((f) => (
          <Button
            key={f.value}
            size="sm"
            variant={status === f.value ? "default" : "outline"}
            onClick={() => { setStatus(f.value); setPage(1); }}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <DashboardSkeleton cards={2} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders found"
          description={status ? "No orders with this status yet." : "You have not placed any orders yet."}
        />
      ) : (
        <>
          <div className="space-y-3">
            {orders.map((order) => (
              <OrderRow
                key={order.id}
                order={order}
                counterparty="vendor"
                actions={
                  order.status === "pending" ? (
                    confirmCancelId === order.id ? (
                      <span className="flex items-center gap-2">
                        <Button size="sm" variant="destructive" disabled={cancellingId === order.id} onClick={() => handleCancel(order.id)}>
                          {cancellingId === order.id ? "Cancelling..." : "Confirm cancel"}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmCancelId(null)}>Keep</Button>
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Button size="sm" variant="outline" onClick={(e) => { e.preventDefault(); setConfirmCancelId(order.id); }}>
                          Cancel order
                        </Button>
                        <a href={`/dashboard/customer/orders/${order.id}`} className={cn("text-sm font-medium text-primary hover:underline")}>
                          Details
                        </a>
                      </span>
                    )
                  ) : (
                    <a href={`/dashboard/customer/orders/${order.id}`} className="text-sm font-medium text-primary hover:underline">
                      Details
                    </a>
                  )
                }
              />
            ))}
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
