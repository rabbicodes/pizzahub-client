import Link from "next/link";
import { Pizza } from "lucide-react";
import { buttonVariants } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center sm:px-6">
      <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white shadow-lg">
        <Pizza className="size-8" />
      </span>
      <h1 className="mt-5 text-4xl font-bold">404</h1>
      <p className="mt-2 text-lg font-semibold">This slice is missing</p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className={cn(buttonVariants())}>Go Home</Link>
        <Link href="/menu" className={cn(buttonVariants({ variant: "outline" }))}>Browse Menu</Link>
      </div>
    </div>
  );
}
