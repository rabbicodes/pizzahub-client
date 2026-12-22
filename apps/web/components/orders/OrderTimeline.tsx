import { Ban, Check, Clock, X } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { formatDateTime } from "@/lib/format";
import type { Order } from "@/lib/types";

type StepState = "done" | "current" | "upcoming" | "rejected" | "cancelled";

interface Step {
  label: string;
  description: string;
  state: StepState;
  time?: string;
}

export function OrderTimeline({ order }: { order: Order }) {
  const steps: Step[] = [
    {
      label: "Order placed",
      description: "Your order was sent to the restaurant.",
      state: "done",
      time: order.createdAt,
    },
  ];

  if (order.status === "pending") {
    steps.push({
      label: "Waiting for restaurant",
      description: "The restaurant has not responded yet.",
      state: "current",
    });
    steps.push({ label: "Accepted", description: "The restaurant confirms your order.", state: "upcoming" });
  } else if (order.status === "accepted") {
    steps.push({
      label: "Accepted",
      description: "The restaurant accepted your order.",
      state: "done",
      time: order.updatedAt,
    });
  } else if (order.status === "rejected") {
    steps.push({
      label: "Rejected",
      description: "The restaurant could not accept this order.",
      state: "rejected",
      time: order.updatedAt,
    });
  } else if (order.status === "cancelled") {
    steps.push({
      label: "Cancelled",
      description: "This order was cancelled by the customer.",
      state: "cancelled",
      time: order.updatedAt,
    });
  }

  return (
    <ol className="space-y-0">
      {steps.map((step, index) => (
        <li key={step.label} className="relative flex gap-4 pb-6 last:pb-0">
          {index < steps.length - 1 && (
            <span
              className={cn(
                "absolute left-[15px] top-9 h-[calc(100%-2rem)] w-0.5",
                step.state === "done" || step.state === "current" ? "bg-primary" : "bg-border",
              )}
            />
          )}
          <span
            className={cn(
              "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2",
              step.state === "done" && "border-primary bg-primary text-primary-foreground",
              step.state === "current" && "border-primary bg-primary/10 text-primary",
              step.state === "upcoming" && "border-border bg-muted text-muted-foreground",
              step.state === "rejected" && "border-destructive bg-destructive text-white",
              step.state === "cancelled" && "border-muted-foreground bg-muted text-muted-foreground",
            )}
          >
            {step.state === "done" ? (
              <Check className="size-4" />
            ) : step.state === "rejected" ? (
              <X className="size-4" />
            ) : step.state === "cancelled" ? (
              <Ban className="size-4" />
            ) : (
              <Clock className={cn("size-4", step.state === "current" && "animate-pulse")} />
            )}
          </span>
          <div>
            <p className="text-sm font-semibold">{step.label}</p>
            <p className="text-sm text-muted-foreground">{step.description}</p>
            {step.time && <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(step.time)}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
