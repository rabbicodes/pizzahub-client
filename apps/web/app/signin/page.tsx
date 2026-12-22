"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Pizza } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { signIn, useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { dashboardPathForRole } from "@/lib/roles";
import { labelClass } from "@/lib/ui-classes";
import type { ApiUser } from "@/lib/types";

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "";
  const { data: session, isPending } = useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (!isPending && session) {
      router.replace(callbackUrl && callbackUrl.startsWith("/") ? callbackUrl : "/dashboard");
    }
  }, [isPending, session, router, callbackUrl]);

  async function redirectAfterLogin(fallbackRole?: string) {
    if (callbackUrl && callbackUrl.startsWith("/")) {
      router.push(callbackUrl);
      return;
    }
    try {
      const me = await apiFetch<ApiUser>("/api/users/me");
      router.push(dashboardPathForRole(me.role));
    } catch {
      router.push(dashboardPathForRole(fallbackRole));
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await signIn.email({ email: email.trim(), password });
      if (result.error) {
        toast.error(result.error.message || "Sign in failed. Please check your credentials.");
        return;
      }
      toast.success("Welcome back to PizzaHub!");
      const role = (result.data?.user as { role?: string } | undefined)?.role;
      await redirectAfterLogin(role);
    } catch {
      toast.error("Sign in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    const targetPath = callbackUrl && callbackUrl.startsWith("/") ? callbackUrl : "/dashboard";
    await signIn.social({
      provider: "google",
      callbackURL: `${window.location.origin}${targetPath}`,
    });
    setGoogleLoading(false);
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-14 sm:px-6">
      <div className="mb-6 flex flex-col items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-orange-500 text-white">
          <Pizza className="size-6" />
        </span>
        <h1 className="mt-4 text-2xl font-bold">Welcome back</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sign in to order pizza or manage your restaurant.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sign In</CardTitle>
          <CardDescription>Use your email and password, or continue with Google.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className={labelClass}>Email</label>
              <Input id="email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="password" className={labelClass}>Password</label>
              <Input id="password" type="password" required autoComplete="current-password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="mr-2 size-4 animate-spin" />}
              {submitting ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> OR <span className="h-px flex-1 bg-border" />
          </div>

          <Button type="button" variant="outline" className="w-full" onClick={handleGoogle} disabled={googleLoading}>
            {googleLoading ? <Loader2 className="mr-2 size-4 animate-spin" /> : (
              <span className="mr-2 flex size-5 items-center justify-center rounded-full border text-xs font-bold">G</span>
            )}
            Continue with Google
          </Button>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            New to PizzaHub?{" "}
            <Link href="/signup" className="font-medium text-primary hover:underline">Create an account</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-20 text-center text-muted-foreground">Loading...</div>}>
      <SignInContent />
    </Suspense>
  );
}
