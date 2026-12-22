"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { Badge } from "@workspace/ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { Textarea } from "@workspace/ui/components/textarea";
import { cn } from "@workspace/ui/lib/utils";
import { apiFetch, apiPatch, apiPost, uploadImage } from "@/lib/api";
import { MENU_CATEGORIES } from "@/lib/format";
import { labelClass, selectClass } from "@/lib/ui-classes";
import type { MenuItem } from "@/lib/types";
import { PageHeader } from "@/components/dashboard/shared";

const MAX_IMAGES = 5;

export function MenuItemForm({ mode, itemId }: { mode: "create" | "edit"; itemId?: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [loadingItem, setLoadingItem] = useState(mode === "edit");
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState<string>(MENU_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");

  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== "edit" || !itemId) return;
    let cancelled = false;
    apiFetch<MenuItem>(`/api/vendor/menu-items/${itemId}`)
      .then((item) => {
        if (cancelled) return;
        setItemName(item.itemName);
        setCategory(item.category);
        setDescription(item.description);
        setPrice(String(item.price));
        setLocation(item.location);
        setExistingImages(item.images || []);
      })
      .catch(() => {
        if (!cancelled) toast.error("Could not load this menu item");
      })
      .finally(() => {
        if (!cancelled) setLoadingItem(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, itemId]);

  function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    const picked = Array.from(files);
    const total = existingImages.length + newFiles.length + picked.length;
    if (total > MAX_IMAGES) {
      toast.error(`Maximum ${MAX_IMAGES} images per item`);
      return;
    }
    for (const file of picked) {
      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
        toast.error("Only JPG, PNG, WebP or GIF images are allowed");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Each image must be smaller than 5MB");
        return;
      }
    }
    setNewFiles((prev) => [...prev, ...picked]);
    setNewPreviews((prev) => [...prev, ...picked.map((f) => URL.createObjectURL(f))]);
  }

  function removeExisting(url: string) {
    setExistingImages((prev) => prev.filter((u) => u !== url));
  }

  function removeNew(index: number) {
    const preview = newPreviews[index];
    if (preview) URL.revokeObjectURL(preview);
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
    setNewPreviews((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    if (!itemName.trim()) return setFormError("Item name is required");
    if (description.trim().length < 10) return setFormError("Description must be at least 10 characters");
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) return setFormError("Enter a valid price");
    if (!location.trim()) return setFormError("Location is required");
    if (existingImages.length + newFiles.length === 0) return setFormError("At least one image is required");

    setSubmitting(true);
    try {
      let uploadedUrls: string[] = [];
      if (newFiles.length > 0) {
        setUploading(true);
        for (const file of newFiles) {
          const uploaded = await uploadImage(file, "menu-image");
          uploadedUrls.push(uploaded.url);
        }
        setUploading(false);
      }

      const payload = {
        itemName: itemName.trim(),
        category,
        description: description.trim(),
        price: numericPrice,
        location: location.trim(),
        images: [...existingImages, ...uploadedUrls],
      };

      if (mode === "create") {
        await apiPost("/api/vendor/menu-items", payload);
        toast.success("Menu item submitted. It will be public after admin approval.");
      } else {
        await apiPatch(`/api/vendor/menu-items/${itemId}`, payload);
        toast.success("Menu item updated. Approved items go back to pending for re-approval.");
      }
      router.push("/dashboard/vendor/menu-items");
    } catch (err) {
      setUploading(false);
      const message = err instanceof Error ? err.message : "Could not save this menu item";
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  }

  if (loadingItem) {
    return <p className="text-sm text-muted-foreground">Loading menu item...</p>;
  }

  const busy = submitting || uploading;

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === "create" ? "Add Menu Item" : "Edit Menu Item"}
        description={
          mode === "create"
            ? "New items start as Pending and become public only after admin approval."
            : "Editing an approved item sends it back to Pending for admin re-approval."
        }
        action={
          <Link href="/dashboard/vendor/menu-items" className={cn(buttonVariants({ variant: "outline" }))}>
            Back to My Menu Items
          </Link>
        }
      />

      {formError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {formError}
          {formError.toLowerCase().includes("premium") && (
            <>
              {" "}
              <Link href="/dashboard/vendor/subscription" className="font-semibold underline">Upgrade to Premium</Link>
            </>
          )}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Item Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="itemName" className={labelClass}>Item Name *</label>
                <Input id="itemName" required maxLength={120} placeholder="e.g. Cheese Blast Pizza" value={itemName} onChange={(e) => setItemName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="category" className={labelClass}>Category *</label>
                <select id="category" value={category} onChange={(e) => setCategory(e.target.value)} className={selectClass}>
                  {MENU_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="price" className={labelClass}>Price ($) *</label>
                <Input id="price" type="number" required min="0.01" step="0.01" placeholder="12.99" value={price} onChange={(e) => setPrice(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="location" className={labelClass}>Location (area / city) *</label>
                <Input id="location" required maxLength={120} placeholder="e.g. Dhanmondi, Dhaka" value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="description" className={labelClass}>Description *</label>
              <Textarea
                id="description"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe ingredients, size, and what makes it special (min. 10 characters)..."
              />
            </div>

            <div className="space-y-2">
              <span className={labelClass}>Item Images * <span className="font-normal text-muted-foreground">(1–5, uploaded via ImgBB)</span></span>

              {(existingImages.length > 0 || newPreviews.length > 0) && (
                <div className="flex flex-wrap gap-3">
                  {existingImages.map((url) => (
                    <span key={url} className="relative size-24 overflow-hidden rounded-lg border">
                      <Image src={url} alt="" fill sizes="96px" className="object-cover" />
                      <button
                        type="button"
                        onClick={() => removeExisting(url)}
                        aria-label="Remove image"
                        className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-background/90 shadow hover:bg-background"
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </button>
                    </span>
                  ))}
                  {newPreviews.map((src, index) => (
                    <span key={src} className="relative size-24 overflow-hidden rounded-lg border">
                      <Image src={src} alt="" fill sizes="96px" className="object-cover" />
                      <Badge variant="secondary" className="absolute left-1 top-1 bg-background/90">New</Badge>
                      <button
                        type="button"
                        onClick={() => removeNew(index)}
                        aria-label="Remove image"
                        className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-background/90 shadow hover:bg-background"
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-6 text-sm text-muted-foreground transition hover:bg-muted"
              >
                <ImagePlus className="size-4" /> Choose images to upload (max 5MB each)
              </button>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </div>

            <Button type="submit" className="w-full sm:w-auto" disabled={busy}>
              {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
              {uploading ? "Uploading images..." : submitting ? "Saving..." : mode === "create" ? "Submit for Approval" : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
