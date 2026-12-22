"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { BadgeCheck, MapPin, ShoppingBag, Store } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { Badge } from "@workspace/ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { Textarea } from "@workspace/ui/components/textarea";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { cn } from "@workspace/ui/lib/utils";
import { useSession } from "@/lib/auth-client";
import { apiFetch, ApiRequestError } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import { labelClass } from "@/lib/ui-classes";
import type { ApiUser, MenuItem } from "@/lib/types";
import { vendorDisplayName } from "@/components/menu/MenuItemCard";

export default function MenuItemDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const [item, setItem] = useState<MenuItem | null>(null);
  const [me, setMe] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isPending && !session) {
      router.replace(`/signin?callbackUrl=${encodeURIComponent(`/menu/${id}`)}`);
    }
  }, [isPending, session, router, id]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch<MenuItem>(`/api/menu-items/${id}`, { auth: false })
      .then((data) => {
        if (cancelled) return;
        setItem(data);
        setActiveImage(0);
      })
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof ApiRequestError && error.status === 404) setNotFound(true);
        else toast.error("Could not load this menu item");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    apiFetch<ApiUser>("/api/users/me")
      .then((user) => {
        if (!cancelled) setMe(user);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [session]);

  const today = new Date().toISOString().slice(0, 10);
  const isOwnItem = Boolean(me && item && me.id === item.vendorId);
  const canOrder = Boolean(me && me.role === "customer" && !isOwnItem && !me.isBlocked);

  async function handleOrder(event: React.FormEvent) {
    event.preventDefault();
    if (!item) return;
    if (!deliveryDate) return toast.error("Please select a delivery date");
    if (deliveryAddress.trim().length < 5) return toast.error("Please enter your delivery address");
    setSubmitting(true);
    try {
      await apiFetch("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          itemId: item.id,
          deliveryDate,
          deliveryAddress: deliveryAddress.trim(),
          message: message.trim(),
        }),
      });
      toast.success("Order placed successfully. The restaurant will confirm it soon.");
      router.push("/dashboard/customer/orders");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not place your order");
    } finally {
      setSubmitting(false);
    }
  }

  if (isPending || loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <Skeleton className="aspect-[4/3] w-full" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!session) return null;

  if (notFound || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-2xl font-bold">Menu item not found</h1>
        <p className="mt-2 text-muted-foreground">
          This item may have been removed or is not available for ordering.
        </p>
        <Link href="/menu" className={cn(buttonVariants(), "mt-6")}>Browse Menu</Link>
      </div>
    );
  }

  const images = item.images?.length ? item.images : [];
  const isPremiumVendor = item.vendor?.subscriptionPlan === "premium";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border bg-muted">
            {images[activeImage] ? (
              <Image
                src={images[activeImage]}
                alt={item.itemName}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                priority
              />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">No image available</div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3">
              {images.map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={cn(
                    "relative size-20 overflow-hidden rounded-lg border-2 transition",
                    index === activeImage ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
                  )}
                  aria-label={`View image ${index + 1}`}
                >
                  <Image src={src} alt="" fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{item.category}</Badge>
            {isPremiumVendor && <Badge variant="premium">Premium Vendor</Badge>}
          </div>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{item.itemName}</h1>
          <p className="mt-3 text-2xl font-bold text-primary">{formatPrice(item.price)}</p>

          <div className="mt-5 space-y-2 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <Store className="size-4 shrink-0" />
              <span className="font-medium text-foreground">{vendorDisplayName(item)}</span>
              {isPremiumVendor && <BadgeCheck className="size-4 text-primary" />}
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="size-4 shrink-0" /> {item.location}
            </p>
          </div>

          <p className="mt-5 leading-relaxed text-muted-foreground">{item.description}</p>
          <p className="mt-3 text-xs text-muted-foreground">Added {formatDate(item.createdAt)}</p>

          <Card className="mt-7">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="size-5 text-primary" /> Place an Order
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!canOrder ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {isOwnItem
                    ? "This is your own menu item, so it cannot be ordered from your vendor account."
                    : me?.isBlocked
                      ? "Your account is currently blocked, so orders cannot be placed."
                      : me?.role === "admin"
                        ? "Admin accounts cannot place customer orders."
                        : me?.role === "vendor"
                          ? "Only customers can place orders. Switch to a customer account to order this item."
                          : "Please wait while we verify your account, then refresh this page."}
                </p>
              ) : (
                <form onSubmit={handleOrder} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="deliveryDate" className={labelClass}>Delivery Date *</label>
                    <Input
                      id="deliveryDate"
                      type="date"
                      required
                      min={today}
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="deliveryAddress" className={labelClass}>Delivery Address *</label>
                    <Textarea
                      id="deliveryAddress"
                      required
                      rows={3}
                      placeholder="House, road, area, city..."
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="message" className={labelClass}>Message / Special Instructions</label>
                    <Textarea
                      id="message"
                      rows={2}
                      maxLength={500}
                      placeholder="Anything the restaurant should know (optional)"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? "Placing order..." : "Order Now"}
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    No online payment is taken for food orders — the restaurant confirms your order first.
                  </p>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
