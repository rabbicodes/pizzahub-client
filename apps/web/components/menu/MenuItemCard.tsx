import Link from "next/link";
import Image from "next/image";
import { MapPin, Store } from "lucide-react";
import { Badge } from "@workspace/ui/components/badge";
import { buttonVariants } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { formatPrice } from "@/lib/format";
import type { MenuItem } from "@/lib/types";

export function vendorDisplayName(item: MenuItem): string {
  return item.vendor?.businessName || item.vendor?.name || "PizzaHub Restaurant";
}

export function MenuItemCard({ item }: { item: MenuItem }) {
  const image = item.images?.[0];
  const isPremium = item.vendor?.subscriptionPlan === "premium";
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        {image ? (
          <Image
            src={image}
            alt={item.itemName}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No image</div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <Badge variant="secondary" className="bg-background/90 shadow-sm">{item.category}</Badge>
          {isPremium && <Badge variant="premium">Premium</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-1 text-base font-semibold">{item.itemName}</h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Store className="size-4 shrink-0" /> <span className="truncate">{vendorDisplayName(item)}</span>
        </p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0" /> <span className="truncate">{item.location}</span>
        </p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-lg font-bold text-primary">{formatPrice(item.price)}</span>
          <Link href={`/menu/${item.id}`} className={cn(buttonVariants({ size: "sm" }))}>
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
