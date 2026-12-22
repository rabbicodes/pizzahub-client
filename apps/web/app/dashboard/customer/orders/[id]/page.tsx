"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, CalendarDays, MapPin, MessageSquare, Store } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { cn } from "@workspace/ui/lib/utils";
import { apiFetch, apiPatch } from "@/lib/api";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import type { Order } from "@/lib/types";
import { RoleGate } from "@/components/dashboard/RoleGate";
import { DashboardSkeleton, ErrorState, OrderStatusBadge, PageHeader } from "@/components/dashboard/shared";
import { OrderTimeline } from "@/components/orders/OrderTimeline";

export default function CustomerOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RoleGate allowed={["customer"]}>
      {() => <OrderDetail id={id} />}
    </RoleGate>
  );
}

function OrderDetail({ id }: { id: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Order>(`/api/orders/${id}`);
      setOrder(data);
    } catch {
      setError("This order could not be found or you do not have access to it.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  async function handleCancel() {
    if (!order) return;
    setCancelling(true);
    try {
      await apiPatch(`/api/orders/${order.id}/cancel`);
      toast.success("Order cancelled successfully");
      setConfirmingCancel(false);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not cancel this order");
    } finally {
      setCancelling(false);
    }
  }

  if (loading) return <DashboardSkeleton cards={2} />;
  if (error || !order) {
    return (
      <div className="space-y-4">
        <BackLink />
        <ErrorState message={error || "Order not found"} onRetry={() => setReloadKey((k) => k + 1)} />
      </div>
    );
  }

  const image = order.item?.images?.[0];
  const canCancel = order.status === "pending";

  return (
    <div className="space-y-6">
      <BackLink />
      <PageHeader
        title={order.item?.itemName || "Order Details"}
        description={`Placed ${formatDateTime(order.createdAt)}`}
        action={<OrderStatusBadge status={order.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row">
              <div className="relative size-28 shrink-0 overflow-hidden rounded-lg bg-muted">
                {image ? (
                  <Image src={image} alt="" fill sizes="112px" className="object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No image</div>
                )}
              </div>
              <div className="space-y-1.5 text-sm">
                <p className="text-lg font-semibold">{order.item?.itemName || "Menu item"}</p>
                {order.item && <p className="text-muted-foreground">{order.item.category} · {order.item.location}</p>}
                <p className="flex items-center gap-1.5"><Store className="size-4" /> {order.vendor?.businessName || order.vendor?.name || "Restaurant"}</p>
                <p className="font-semibold text-primary">{order.item ? formatPrice(order.item.price) : "—"}</p>
                {order.item && (
                  <Link href={`/menu/${order.item.id}`} className="inline-block text-primary hover:underline">View menu item</Link>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Delivery Details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="flex items-center gap-2"><CalendarDays className="size-4 text-muted-foreground" /> Delivery date: <span className="font-medium">{formatDate(order.deliveryDate)}</span></p>
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> <span>{order.deliveryAddress}</span></p>
              <p className="flex items-start gap-2"><MessageSquare className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> <span>{order.message || "No special instructions."}</span></p>
            </CardContent>
          </Card>

          {canCancel && (
            <Card>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
                <p className="text-sm text-muted-foreground">Changed your mind? You can cancel this order while it is still pending.</p>
                {confirmingCancel ? (
                  <span className="flex gap-2">
                    <Button variant="destructive" size="sm" disabled={cancelling} onClick={handleCancel}>
                      {cancelling ? "Cancelling..." : "Yes, cancel order"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setConfirmingCancel(false)}>Keep order</Button>
                  </span>
                ) : (
                  <Button variant="destructive" size="sm" onClick={() => setConfirmingCancel(true)}>Cancel order</Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <Card className="h-fit lg:col-span-2">
          <CardHeader><CardTitle>Order Status</CardTitle></CardHeader>
          <CardContent>
            <OrderTimeline order={order} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/dashboard/customer/orders" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2")}>
      <ArrowLeft className="mr-1 size-4" /> Back to My Orders
    </Link>
  );
}
