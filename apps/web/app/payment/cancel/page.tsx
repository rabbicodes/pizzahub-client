"use client";

import Link from "next/link";
import { XCircle } from "lucide-react";
import { buttonVariants } from "@workspace/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { cn } from "@workspace/ui/lib/utils";

export default function PaymentCancelPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <Card className="text-center">
        <CardHeader className="items-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground shadow">
            <XCircle className="size-9" />
          </span>
          <CardTitle className="mt-2 text-2xl">Payment Cancelled</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Your Premium upgrade was not completed and no charge was made. You can try again whenever you are ready —
            your account stays on the Free plan meanwhile.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/dashboard/vendor/subscription" className={cn(buttonVariants())}>Back to Subscription</Link>
            <Link href="/dashboard/vendor" className={cn(buttonVariants({ variant: "outline" }))}>Vendor Dashboard</Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
