
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { apiFetch, uploadImage } from "@/lib/api";
import { roleLabel } from "@/lib/roles";
import { labelClass } from "@/lib/ui-classes";
import type { ApiUser } from "@/lib/types";
import { useDashboardUser } from "@/components/dashboard/user-context";
import { PageHeader } from "@/components/dashboard/shared";
import { useRouter } from "next/navigation";

export default function ProfileSettingsPage() {
  const router = useRouter();
  const { user } = useDashboardUser();

  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageDirty, setImageDirty] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setBusinessName(user.businessName || "");
      setImageUrl(user.image);
    }
  }, [user]);

  if (!user) return null;

  const isVendor = user.role === "vendor";
  const isPremium = user.subscriptionPlan === "premium";

  function handleImageSelect(file: File | undefined) {
    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
        file.type
      )
    ) {
      toast.error("Please choose a JPG, PNG, WebP or GIF image");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB");
      return;
    }

    setImagePreview(URL.createObjectURL(file));
    setImageDirty(true);

    void persistImage(file);
  }

  async function persistImage(file: File) {
    setUploading(true);

    try {
      const uploaded = await uploadImage(file, "profile-image");

      setImageUrl(uploaded.url);

      toast.success(
        "Profile image uploaded. Save to apply it everywhere."
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Image upload failed"
      );

      setImagePreview(null);
      setImageDirty(false);
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();

    if (!name.trim()) {
      return toast.error("Name cannot be empty");
    }

    setSaving(true);

    try {
      const payload: {
        name: string;
        image?: string | null;
        businessName?: string | null;
      } = {
        name: name.trim(),
      };

      if (imageDirty) {
        payload.image = imageUrl;
      }

      if (isVendor) {
        payload.businessName = businessName.trim() || null;
      }

      const updated = await apiFetch<ApiUser>(
        "/api/users/me/profile",
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );

      setName(updated.name);
      setBusinessName(updated.businessName || "");
      setImageUrl(updated.image);
      setImagePreview(null);
      setImageDirty(false);

      // Notify other components about user update
      window.dispatchEvent(new Event("pizzahub:user-updated"));

      toast.success("Profile updated successfully");

      // Refresh the page automatically after successful update
      window.location.reload();

    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not update your profile"
      );
    } finally {
      setSaving(false);
    }
  }

  const avatarSrc = imagePreview || imageUrl;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile Settings"
        description="Update your name, business name and profile image. Role and subscription cannot be changed here."
      />

      <Card>
        <CardHeader>
          <CardTitle>Account Information</CardTitle>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSave} className="space-y-6">
            <div className="flex flex-wrap items-center gap-4">
              <span className="relative">
                {avatarSrc ? (
                  <Image
                    src={avatarSrc}
                    alt=""
                    width={80}
                    height={80}
                    className="size-20 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-2xl font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Change profile image"
                  className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full border bg-background shadow hover:bg-muted"
                >
                  {uploading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Camera className="size-4" />
                  )}
                </button>
              </span>

              <div>
                <p className="font-semibold">{user.name}</p>
                <p className="text-sm text-muted-foreground">
                  {user.email}
                </p>

                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge variant="secondary">
                    {roleLabel(user.role)}
                  </Badge>

                  {isVendor &&
                    (isPremium ? (
                      <Badge variant="premium">Premium</Badge>
                    ) : (
                      <Badge variant="outline">Free Plan</Badge>
                    ))}
                </div>

                <p className="mt-1 text-xs text-muted-foreground">
                  {uploading
                    ? "Uploading image..."
                    : "Click the camera to upload a new profile image (max 5MB)."}
                </p>
              </div>

              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) =>
                  handleImageSelect(e.target.files?.[0])
                }
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="profileName" className={labelClass}>
                  Full Name
                </label>

                <Input
                  id="profileName"
                  value={name}
                  maxLength={80}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profileEmail" className={labelClass}>
                  Email
                </label>

                <Input
                  id="profileEmail"
                  value={user.email}
                  disabled
                  aria-readonly
                />

                <p className="text-xs text-muted-foreground">
                  Email is managed by your sign-in method and cannot be
                  changed here.
                </p>
              </div>

              {isVendor && (
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="businessName" className={labelClass}>
                    Restaurant / Business Name
                  </label>

                  <Input
                    id="businessName"
                    value={businessName}
                    maxLength={120}
                    onChange={(e) =>
                      setBusinessName(e.target.value)
                    }
                    placeholder="Your restaurant name"
                  />
                </div>
              )}
            </div>

            <Button type="submit" disabled={saving || uploading}>
              {saving && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}

              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
