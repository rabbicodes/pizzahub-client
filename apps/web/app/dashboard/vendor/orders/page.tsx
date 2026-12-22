"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, MapPin, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import { cn } from "@workspace/ui/lib/utils";
import { apiFetch, apiPatch } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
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

export default function VendorOrdersPage() {
  return (
    <RoleGate allowed={["vendor"]}>
      {() => <VendorOrders />}
    </RoleGate>
  );
}

function VendorOrders() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (status) params.set("status", status);
      const data = await apiFetch<Paginated<Order>>(`/api/vendor/orders?${params.toString()}`);
      setOrders(data.items);
      setTotalPages(data.totalPages);
    } catch {
      setError("Incoming orders could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  async function handleDecision(orderId: string, action: "accept" | "reject") {
    setBusyId(orderId);
    try {
      await apiPatch(`/api/vendor/orders/${orderId}/${action}`);
      toast.success(action === "accept" ? "Order accepted successfully" : "Order rejected");
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update this order");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Customer Orders" description="Orders placed for your menu items. Pending orders can be accepted or rejected once." />

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => (
          <Button key={f.value} size="sm" variant={status === f.value ? "default" : "outline"} onClick={() => { setStatus(f.value); setPage(1); }}>
            {f.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <DashboardSkeleton cards={2} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : orders.length === 0 ? (
        <EmptyState title="No customer orders yet" description="When customers order your items, they will show up here." />
      ) : (
        <>
          <div className="space-y-3">
            {orders.map((order) => (
              <div key={order.id} className="space-y-2">
                <OrderRow
                  order={order}
                  counterparty="customer"
                  actions={
                    <span className="flex flex-wrap items-center gap-2">
                      {order.status === "pending" && (
                        <>
                          <Button size="sm" disabled={busyId === order.id} onClick={() => handleDecision(order.id, "accept")}>
                            Accept
                          </Button>
                          <Button size="sm" variant="outline" className="border-destructive/50 text-destructive hover:text-destructive" disabled={busyId === order.id} onClick={() => handleDecision(order.id, "reject")}>
                            Reject
                          </Button>
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setExpandedId((cur) => (cur === order.id ? null : order.id))}
                        aria-expanded={expandedId === order.id}
                      >
                        Details <ChevronDown className={cn("size-4 transition", expandedId === order.id && "rotate-180")} />
                      </Button>
                    </span>
                  }
                />
                {expandedId === order.id && (
                  <Card>
                    <CardContent className="grid gap-3 pt-4 text-sm sm:grid-cols-2">
                      <p className="flex items-start gap-2"><CalendarDays className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> Delivery date: <span className="font-medium">{formatDate(order.deliveryDate)}</span> <span className="text-muted-foreground">(ordered {formatDateTime(order.createdAt)})</span></p>
                      <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> {order.deliveryAddress}</p>
                      <p className="flex items-start gap-2 sm:col-span-2"><MessageSquare className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> {order.message || "No special instructions from the customer."}</p>
                    </CardContent>
                  </Card>
                )}
              </div>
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
