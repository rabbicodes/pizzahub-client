"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Croissant,
  CupSoda,
  Flame,
  Leaf,
  Pizza,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  Wallet,
} from "lucide-react";
import { buttonVariants } from "@workspace/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { cn } from "@workspace/ui/lib/utils";
import { apiFetch } from "@/lib/api";
import type { MenuItem, Paginated } from "@/lib/types";
import { MenuItemCard } from "@/components/menu/MenuItemCard";

const CATEGORY_META: { name: string; icon: typeof Pizza; blurb: string }[] = [
  { name: "Classic Pizzas", icon: Pizza, blurb: "Timeless margherita & pepperoni" },
  { name: "Vegetarian Pizzas", icon: Leaf, blurb: "Fresh veggies, garden flavors" },
  { name: "Meat Lovers", icon: Flame, blurb: "Loaded with savory meats" },
  { name: "Specialty / Gourmet Pizzas", icon: Sparkles, blurb: "Chef-crafted signatures" },
  { name: "Sides & Appetizers", icon: Croissant, blurb: "Garlic breads, wings & more" },
  { name: "Beverages & Desserts", icon: CupSoda, blurb: "Drinks and sweet endings" },
];

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" },
  transition: { duration: 0.45 },
} as const;

export default function HomePage() {
  const [featured, setFeatured] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Paginated<MenuItem>>("/api/menu-items?featured=true&limit=6&page=1", { auth: false })
      .then((data) => {
        if (!cancelled) setFeatured(data.items);
      })
      .catch(() => {
        if (!cancelled) setError("Featured items could not be loaded right now.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-red-700 via-red-600 to-orange-500 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="text-sm font-semibold uppercase tracking-widest text-orange-100">PizzaHub Delivery</p>
            <h1 className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">
              Hot &amp; Fresh Pizza Delivered to Your Door
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-red-50 sm:text-lg">
              Discover local pizza restaurants, browse their menus, and order your favorites in minutes —
              from classic margherita to gourmet specialties.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/menu" className={cn(buttonVariants({ size: "lg" }), "bg-white text-red-700 shadow hover:bg-red-50")}>
                Explore Pizza Menu <ArrowRight className="ml-1 size-4" />
              </Link>
              <Link href="#featured" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "border-white/70 bg-transparent text-white hover:bg-white/10 hover:text-white")}>
                Order Now
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-red-50">
              <span className="flex items-center gap-1.5"><Truck className="size-4" /> Fast local delivery</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="size-4" /> Approved restaurants only</span>
              <span className="flex items-center gap-1.5"><Clock className="size-4" /> Track your order status</span>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55 }}
            className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-2xl"
          >
            <Image
              src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80"
              alt="Fresh pizza"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </motion.div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <motion.div {...fadeUp} className="text-center">
          <h2 className="text-3xl font-bold">Pizza Categories</h2>
          <p className="mt-2 text-muted-foreground">Whatever you are craving, there is a category for it.</p>
        </motion.div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_META.map((cat, index) => {
            const Icon = cat.icon;
            return (
              <motion.div key={cat.name} {...fadeUp} transition={{ duration: 0.4, delay: index * 0.05 }}>
                <Link
                  href={`/menu?category=${encodeURIComponent(cat.name)}`}
                  className="flex items-center gap-4 rounded-xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white">
                    <Icon className="size-6" />
                  </span>
                  <span>
                    <span className="block font-semibold">{cat.name}</span>
                    <span className="block text-sm text-muted-foreground">{cat.blurb}</span>
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Featured */}
      <section id="featured" className="scroll-mt-20 bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <motion.div {...fadeUp} className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold">Featured Menu Items</h2>
              <p className="mt-2 text-muted-foreground">Hand-picked favorites from Premium restaurants on PizzaHub.</p>
            </div>
            <Link href="/menu" className={cn(buttonVariants({ variant: "outline" }))}>
              Browse all items <ArrowRight className="ml-1 size-4" />
            </Link>
          </motion.div>

          {loading ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-xl border bg-card">
                  <Skeleton className="aspect-[4/3] w-full rounded-none" />
                  <div className="space-y-2 p-4">
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <p className="mt-8 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
          ) : featured.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed bg-card px-6 py-14 text-center">
              <Pizza className="mx-auto size-10 text-muted-foreground" />
              <h3 className="mt-3 font-semibold">No featured items yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">Restaurants are adding their menus. Check back soon or browse everything available.</p>
              <Link href="/menu" className={cn(buttonVariants(), "mt-4")}>Browse Menu</Link>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((item, index) => (
                <motion.div key={item.id} {...fadeUp} transition={{ duration: 0.4, delay: index * 0.05 }} className="h-full">
                  <MenuItemCard item={item} />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Why Choose */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <motion.div {...fadeUp} className="text-center">
          <h2 className="text-3xl font-bold">Why Choose PizzaHub?</h2>
          <p className="mt-2 text-muted-foreground">Built for pizza lovers and the restaurants that serve them.</p>
        </motion.div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Truck, title: "Fast, Local Delivery", text: "Order from restaurants near you and choose your delivery date and address at checkout." },
            { icon: ShieldCheck, title: "Approved Menus Only", text: "Every published item is reviewed by our team, so what you see is ready to order." },
            { icon: Clock, title: "Live Order Status", text: "Track your order from pending to accepted or rejected, right in your dashboard." },
            { icon: Wallet, title: "Simple Ordering", text: "No complicated checkout. Pick an item, add your details, and the restaurant confirms." },
          ].map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div key={feature.title} {...fadeUp} transition={{ duration: 0.4, delay: index * 0.05 }}>
                <Card className="h-full">
                  <CardHeader>
                    <span className="mb-2 flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white">
                      <Icon className="size-5" />
                    </span>
                    <CardTitle>{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">{feature.text}</p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <motion.div {...fadeUp} className="text-center">
            <h2 className="text-3xl font-bold">How PizzaHub Works</h2>
            <p className="mt-2 text-muted-foreground">Three simple steps from craving to doorbell.</p>
          </motion.div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              { icon: Search, step: "1", title: "Browse & Discover", text: "Search by name, filter by category or location, and compare prices across local restaurants." },
              { icon: ShoppingBag, step: "2", title: "Place Your Order", text: "Open an item, choose your delivery date and address, and send your order to the restaurant." },
              { icon: Truck, step: "3", title: "Restaurant Confirms", text: "The restaurant accepts your order and you can follow its status anytime in your dashboard." },
            ].map((step, index) => {
              const Icon = step.icon;
              return (
                <motion.div key={step.title} {...fadeUp} transition={{ duration: 0.4, delay: index * 0.07 }}>
                  <Card className="h-full text-center">
                    <CardHeader className="flex flex-col items-center">
                      <span className="relative flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white">
                        <Icon className="size-6" />
                        <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-background text-xs font-bold text-primary shadow">{step.step}</span>
                      </span>
                      <CardTitle className="mt-2">{step.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
          <motion.div {...fadeUp} className="mt-10 text-center">
            <Link href="/menu" className={cn(buttonVariants({ size: "lg" }))}>
              Start Ordering <ArrowRight className="ml-1 size-4" />
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
