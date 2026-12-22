import Link from "next/link";
import Image from "next/image";
import { CalendarDays, MapPin, Store, UserRound } from "lucide-react";
import { formatDate, formatPrice } from "@/lib/format";
import type { Order } from "@/lib/types";
import { OrderStatusBadge } from "@/components/dashboard/shared";

export function OrderRow({
  order,
  href,
  counterparty,
  actions,
}: {
  order: Order;
  href?: string;
  counterparty: "vendor" | "customer";
  actions?: React.ReactNode;
}) {
  const image = order.item?.images?.[0];
  const party = counterparty === "vendor" ? order.vendor : order.customer;
  const partyName = party?.businessName || party?.name || (counterparty === "vendor" ? "Restaurant" : "Customer");

  const body = (
    <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm transition hover:shadow-md sm:flex-row sm:items-center">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
        {image ? (
          <Image src={image} alt="" fill sizes="80px" className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No image</div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">{order.item?.itemName || "Menu item"}</h3>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          {counterparty === "vendor" ? <Store className="size-4 shrink-0" /> : <UserRound className="size-4 shrink-0" />}
          <span className="truncate">{partyName}{party?.email && counterparty === "customer" ? ` · ${party.email}` : ""}</span>
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDays className="size-4 shrink-0" /> Delivery {formatDate(order.deliveryDate)}
          <span className="mx-1">·</span>
          <MapPin className="size-4 shrink-0" /> <span className="truncate">{order.deliveryAddress}</span>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">Ordered {formatDate(order.createdAt)}</p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="text-lg font-bold text-primary">{order.item ? formatPrice(order.item.price) : "—"}</span>
        {actions}
      </div>
    </div>
  );

  if (!href) return body;
  return (
    <Link href={href} className="block">
      {body}
    </Link>
  );
}
