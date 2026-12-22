
"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Crown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { cn } from "@workspace/ui/lib/utils";
import { apiFetch, apiPost } from "@/lib/api";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { ApiUser, Paginated, Transaction } from "@/lib/types";
import { RoleGate } from "@/components/dashboard/RoleGate";
import { PageHeader } from "@/components/dashboard/shared";

const FREE_FEATURES = [
  "Basic vendor dashboard",
  "Up to 3 active (pending + approved) menu items",
  "Customer order management",
];
const PREMIUM_FEATURES = [
  "Unlimited active menu items",
  "Premium vendor badge everywhere",
  "Featured placement on the homepage",
  "All Free features",
  "One-time payment — lifetime Premium",
];

export default function VendorSubscriptionPage() {
  return (
    <RoleGate allowed={["vendor"]}>
      {(user) => <SubscriptionContent user={user} />}
    </RoleGate>
  );
}

function SubscriptionContent({ user }: { user: ApiUser }) {
  const isPremium = user.subscriptionPlan === "premium";
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingTx, setLoadingTx] = useState(true);
  const [upgrading, setUpgrading] = useState(false);

  const loadTransactions = useCallback(async () => {
    setLoadingTx(true);
    try {
      const data = await apiFetch<Paginated<Transaction>>("/api/stripe/transactions?limit=20&page=1");
      setTransactions(data.items);
    } catch {
      setTransactions([]);
    } finally {
      setLoadingTx(false);
    }
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  async function handleUpgrade() {
    setUpgrading(true);
    try {
      const result = await apiPost<{ checkoutUrl: string; sessionId: string }>("/api/stripe/create-checkout-session", {});
      if (!result.checkoutUrl) throw new Error("Checkout could not be started. Please try again.");
      window.location.href = result.checkoutUrl;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start checkout");
      setUpgrading(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Subscription"
        description="Premium unlocks unlimited menu items and featured placement for your restaurant."
        action={isPremium ? <Badge variant="premium"><Crown className="size-3.5" /> Premium Active</Badge> : <Badge variant="outline">Free Plan</Badge>}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className={cn(!isPremium && "border-primary/50 shadow-md")}>
          <CardHeader>
            <CardTitle>Free Plan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-3xl font-bold">$0 <span className="text-sm font-normal text-muted-foreground">forever</span></p>
            <ul className="space-y-2 text-sm">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" /> {f}</li>
              ))}
            </ul>
            {!isPremium ? (
              <Badge variant="secondary">Your current plan</Badge>
            ) : (
              <Badge variant="outline">Previous plan</Badge>
            )}
          </CardContent>
        </Card>

        <Card className={cn("relative overflow-hidden", isPremium ? "border-orange-400 bg-gradient-to-br from-red-50 to-orange-50 shadow-md dark:from-red-950/30 dark:to-orange-950/30" : "border-orange-300")}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Crown className="size-5 text-primary" /> Premium Plan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-3xl font-bold">One-time payment <span className="text-sm font-normal text-muted-foreground">via Stripe Checkout</span></p>
            <ul className="space-y-2 text-sm">
              {PREMIUM_FEATURES.map((f) => (
                <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" /> {f}</li>
              ))}
            </ul>
            {isPremium ? (
              <p className="rounded-lg bg-emerald-600/10 px-3 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                Premium is active on your account. No further payment is needed.
              </p>
            ) : (
              <Button onClick={handleUpgrade} disabled={upgrading} className="w-full sm:w-auto">
                {upgrading && <Loader2 className="mr-2 size-4 animate-spin" />}
                {upgrading ? "Redirecting to Stripe..." : "Upgrade to Premium"}
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      <section>
        <h2 className="mb-4 text-lg font-semibold">Payment History</h2>
        {loadingTx ? (
          <p className="text-sm text-muted-foreground">Loading payment history...</p>
        ) : transactions.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-card px-5 py-8 text-center text-sm text-muted-foreground">
            No Premium payments yet. Completed Stripe payments will be listed here.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Stripe Session</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} className="border-b last:border-0 hover:bg-muted/40">
                    <td className="px-4 py-3">{formatDateTime(tx.createdAt)}</td>
                    <td className="px-4 py-3 capitalize">{tx.plan}</td>
                    <td className="px-4 py-3 font-medium">{formatPrice(tx.amount)} {tx.currency.toUpperCase()}</td>
                    <td className="px-4 py-3">
                      <Badge variant={tx.status === "paid" ? "success" : tx.status === "refunded" ? "destructive" : "secondary"}>
                        {tx.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{tx.stripeSessionId ? `${tx.stripeSessionId.slice(0, 18)}…` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
