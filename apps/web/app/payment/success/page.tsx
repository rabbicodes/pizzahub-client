"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Pizza } from "lucide-react";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { cn } from "@workspace/ui/lib/utils";
import { useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import type { ApiUser } from "@/lib/types";

type Status = "checking" | "activated" | "pending";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "";
  const { data: session, isPending } = useSession();
  const [status, setStatus] = useState<Status>("checking");
  const [attemptKey, setAttemptKey] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const poll = useCallback(async (attempt: number) => {
    try {
      const me = await apiFetch<ApiUser>("/api/users/me");
      if (me.subscriptionPlan === "premium") {
        setStatus("activated");
        return;
      }
    } catch {
      // Session may still be settling; keep polling within attempts.
    }
    if (attempt >= 12) {
      setStatus("pending");
      return;
    }
    timerRef.current = setTimeout(() => poll(attempt + 1), 2500);
  }, []);

  useEffect(() => {
    if (isPending || !session) return;
    setStatus("checking");
    poll(0);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPending, session, poll, attemptKey]);

  if (isPending) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center text-muted-foreground">
        <Loader2 className="mx-auto size-8 animate-spin" /> Verifying your payment...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <Card className="text-center">
          <CardHeader><CardTitle>Please sign in</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">Sign in to see your Premium activation status.</p>
            <Link href="/signin" className={cn(buttonVariants())}>Sign In</Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <Card className="text-center">
        <CardHeader className="items-center">
          {status === "activated" ? (
            <span className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg">
              <CheckCircle2 className="size-9" />
            </span>
          ) : (
            <span className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white shadow-lg">
              <Pizza className="size-8" />
            </span>
          )}
          <CardTitle className="mt-2 text-2xl">
            {status === "activated" ? "Premium Activated!" : status === "checking" ? "Verifying Payment..." : "Payment Processing"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === "checking" && (
            <>
              <Loader2 className="mx-auto size-6 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                We are confirming your payment with Stripe. This usually takes a few seconds — please keep this page open.
              </p>
            </>
          )}
          {status === "activated" && (
            <>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Your restaurant now has Premium: unlimited menu items, a Premium badge and featured homepage placement.
                You can start adding items right away — no need to log out.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/dashboard/vendor/menu-items/new" className={cn(buttonVariants())}>Add a Menu Item</Link>
                <Link href="/dashboard/vendor" className={cn(buttonVariants({ variant: "outline" }))}>Vendor Dashboard</Link>
              </div>
            </>
          )}
          {status === "pending" && (
            <>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Your payment is still being confirmed by our server webhook. Premium will activate automatically once Stripe confirms it —
                nothing else is required from you. You can check again, or refresh your Subscription page shortly.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => setAttemptKey((k) => k + 1)}>Check again</Button>
                <Link href="/dashboard/vendor/subscription" className={cn(buttonVariants({ variant: "outline" }))}>View Subscription</Link>
              </div>
            </>
          )}
          {sessionId && (
            <p className="break-all font-mono text-xs text-muted-foreground">Stripe session: {sessionId}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-lg px-4 py-20 text-center text-muted-foreground"><Loader2 className="mx-auto size-8 animate-spin" /></div>}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
