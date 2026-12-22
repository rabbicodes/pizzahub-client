import Link from "next/link";
import { AtSign, Camera, Mail, MapPin, Phone, Pizza, Play } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t bg-muted/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Link href="/" className="flex items-center gap-2 text-lg font-bold">
            <span className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-red-600 to-orange-500 text-white">
              <Pizza className="size-5" />
            </span>
            Pizza<span className="text-primary">Hub</span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Hot &amp; fresh pizza from local restaurants, delivered to your door.
            Discover menus, order in minutes, and track every delivery.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook" className="flex size-9 items-center justify-center rounded-full border bg-background text-sm font-bold transition hover:bg-muted">
              f
            </a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram" className="flex size-9 items-center justify-center rounded-full border bg-background transition hover:bg-muted">
              <Camera className="size-4" />
            </a>
            <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X" className="flex size-9 items-center justify-center rounded-full border bg-background text-sm font-black transition hover:bg-muted">
              X
            </a>
            <a href="https://youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube" className="flex size-9 items-center justify-center rounded-full border bg-background transition hover:bg-muted">
              <Play className="size-4" />
            </a>
            <a href="https://threads.net" target="_blank" rel="noreferrer" aria-label="Threads" className="flex size-9 items-center justify-center rounded-full border bg-background transition hover:bg-muted">
              <AtSign className="size-4" />
            </a>
          </div>
        </div>

        <nav aria-label="Explore">
          <h3 className="text-sm font-semibold">Explore</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><Link href="/" className="hover:text-foreground">Home</Link></li>
            <li><Link href="/menu" className="hover:text-foreground">Browse Menu</Link></li>
            <li><Link href="/menu?category=Classic%20Pizzas" className="hover:text-foreground">Classic Pizzas</Link></li>
            <li><Link href="/menu?category=Meat%20Lovers" className="hover:text-foreground">Meat Lovers</Link></li>
          </ul>
        </nav>

        <nav aria-label="Account">
          <h3 className="text-sm font-semibold">Account</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><Link href="/signin" className="hover:text-foreground">Sign In</Link></li>
            <li><Link href="/signup" className="hover:text-foreground">Sign Up</Link></li>
            <li><Link href="/dashboard/customer" className="hover:text-foreground">Customer Dashboard</Link></li>
            <li><Link href="/dashboard/vendor" className="hover:text-foreground">Vendor Dashboard</Link></li>
          </ul>
        </nav>

        <div>
          <h3 className="text-sm font-semibold">Contact</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2"><MapPin className="size-4 shrink-0" /> 123 Pizza Avenue, Food City</li>
            <li className="flex items-center gap-2"><Phone className="size-4 shrink-0" /> +880 1000-000000</li>
            <li className="flex items-center gap-2"><Mail className="size-4 shrink-0" /> hello@pizzahub.example</li>
          </ul>
        </div>
      </div>
      <div className="border-t py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} PizzaHub. All rights reserved.
      </div>
    </footer>
  );
}
