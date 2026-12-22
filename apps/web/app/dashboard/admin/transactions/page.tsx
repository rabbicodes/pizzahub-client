
"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";

import { apiFetch } from "@/lib/api";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { Paginated, Transaction } from "@/lib/types";

import { RoleGate } from "@/components/dashboard/RoleGate";
import {
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  PageHeader,
} from "@/components/dashboard/shared";

export default function AdminTransactionsPage() {
  return (
    <RoleGate allowed={["admin"]}>
      {() => <AdminTransactions />}
    </RoleGate>
  );
}

function AdminTransactions() {
  const [items, setItems] = useState<Transaction[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await apiFetch<Paginated<Transaction>>(
        `/api/admin/transactions?page=${page}&limit=15`
      );

      setItems(data.items);
      setTotalPages(data.totalPages);
    } catch {
      setError("Transactions could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="Vendor Premium payments verified through Stripe Checkout Session verification. Records are read-only — Premium is never activated manually here."
      />

      {loading ? (
        <DashboardSkeleton cards={2} />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No transactions yet"
          description="When a vendor successfully upgrades to Premium, the verified payment will appear here."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
            <table className="w-full min-w-[840px] text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Vendor</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">
                    Stripe References
                  </th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>

              <tbody>
                {items.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b last:border-0 hover:bg-muted/40"
                  >
                    {/* Vendor */}
                    <td className="px-4 py-3">
                      <span className="block font-medium">
                        {tx.vendor?.name || "Vendor"}
                      </span>

                      <span className="block text-xs text-muted-foreground">
                        {tx.vendorEmail || tx.vendor?.email || "—"}
                      </span>
                    </td>

                    {/* Plan */}
                    <td className="px-4 py-3 capitalize">
                      {tx.plan}
                    </td>

                    {/* Amount */}
                    <td className="px-4 py-3 font-medium">
                      {formatPrice(tx.amount)}{" "}
                      {tx.currency.toUpperCase()}
                    </td>

                    {/* Payment Status */}
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          tx.status === "paid"
                            ? "success"
                            : tx.status === "refunded"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {tx.status}
                      </Badge>
                    </td>

                    {/* Stripe References */}
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      <span className="block">
                        sess:{" "}
                        {tx.stripeSessionId
                          ? `${tx.stripeSessionId.slice(0, 22)}…`
                          : "—"}
                      </span>

                      <span className="block">
                        pi:{" "}
                        {tx.stripePaymentIntentId
                          ? `${tx.stripePaymentIntentId.slice(0, 22)}…`
                          : "—"}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDateTime(tx.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Read-only information */}
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5" />

            Payment records cannot be edited. Premium activation happens
            only after successful Stripe Checkout Session verification
            on the server.
          </p>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() =>
                  setPage((p) => Math.max(1, p - 1))
                }
              >
                <ChevronLeft className="size-4" />
                Previous
              </Button>

              <span className="px-2 text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>

              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() =>
                  setPage((p) => Math.min(totalPages, p + 1))
                }
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
