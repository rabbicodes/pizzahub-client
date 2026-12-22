"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, SearchX } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { apiFetch } from "@/lib/api";
import { MENU_CATEGORIES } from "@/lib/format";
import { labelClass, selectClass } from "@/lib/ui-classes";
import type { MenuItem, Paginated } from "@/lib/types";
import { MenuItemCard } from "@/components/menu/MenuItemCard";

const PAGE_SIZE = 12;

function BrowseMenuContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "";

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [location, setLocation] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<MenuItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
      sort,
    });
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (location.trim()) params.set("location", location.trim());
    return params.toString();
  }, [page, sort, search, category, location]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiFetch<Paginated<MenuItem>>(`/api/menu-items?${query}`, { auth: false })
      .then((data) => {
        if (cancelled) return;
        setItems(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      })
      .catch(() => {
        if (!cancelled) setError("Menu items could not be loaded. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setCategory("");
    setLocation("");
    setSort("newest");
    setPage(1);
  }

  const hasActiveFilters = Boolean(search || category || location || sort !== "newest");

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">Browse Menu</h1>
        <p className="mt-2 text-muted-foreground">
          {total} approved item{total === 1 ? "" : "s"} from restaurants near you.
        </p>
      </div>

      <div className="mt-8 grid gap-4 rounded-xl border bg-card p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="search" className={labelClass}>Search by name</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="e.g. Margherita"
              className="pl-9"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="category" className={labelClass}>Category</label>
          <select
            id="category"
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className={selectClass}
          >
            <option value="">All categories</option>
            {MENU_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="location" className={labelClass}>Location</label>
          <Input
            id="location"
            value={location}
            onChange={(e) => { setLocation(e.target.value); setPage(1); }}
            placeholder="City or area"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="sort" className={labelClass}>Sort by</label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => { setSort(e.target.value); setPage(1); }}
            className={selectClass}
          >
            <option value="newest">Newest first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: PAGE_SIZE > 8 ? 8 : PAGE_SIZE }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-xl border bg-card">
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-9 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 rounded-xl border border-destructive/40 bg-destructive/10 px-5 py-6 text-center">
          <p className="text-sm font-medium text-destructive">{error}</p>
          <Button variant="outline" className="mt-3" onClick={() => window.location.reload()}>Try again</Button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed bg-card px-6 py-16 text-center">
          <SearchX className="mx-auto size-10 text-muted-foreground" />
          <h2 className="mt-3 font-semibold">No menu items found</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {hasActiveFilters
              ? "Nothing matches your current search and filters. Try different keywords or clear the filters."
              : "There are no approved menu items yet. Please check back soon."}
          </p>
          {hasActiveFilters && (
            <Button variant="outline" className="mt-4" onClick={clearFilters}>Clear filters</Button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <MenuItemCard key={item.id} item={item} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="size-4" /> Previous
              </Button>
              <span className="px-2 text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight className="size-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function BrowseMenuPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-16"><Skeleton className="h-64 w-full" /></div>}>
      <BrowseMenuContent />
    </Suspense>
  );
}
