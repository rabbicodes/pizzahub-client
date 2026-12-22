"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Pizza, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { signIn, signUp, useSession } from "@/lib/auth-client";
import { apiFetch, uploadImage } from "@/lib/api";
import { dashboardPathForRole } from "@/lib/roles";
import { labelClass, selectClass } from "@/lib/ui-classes";
import type { ApiUser } from "@/lib/types";

function passwordError(password: string): string | null {
  if (password.length < 6) return "Password must be at least 6 characters";
  if (!/[A-Z]/.test(password)) return "Password must include at least one uppercase letter";
  if (!/[a-z]/.test(password)) return "Password must include at least one lowercase letter";
  return null;
}

export default function SignUpPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"customer" | "vendor">("customer");
  const [businessName, setBusinessName] = useState("");

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (!isPending && session) router.replace("/dashboard");
  }, [isPending, session, router]);

  function handleImageSelect(file: File | undefined) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      toast.error("Please choose a JPG, PNG, WebP or GIF image");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function clearImage() {
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function redirectAfterSignup(chosenRole: string) {
    try {
      const me = await apiFetch<ApiUser>("/api/users/me");
      router.push(dashboardPathForRole(me.role));
    } catch {
      router.push(dashboardPathForRole(chosenRole));
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const pwError = passwordError(password);
    if (pwError) return toast.error(pwError);
    if (password !== confirmPassword) return toast.error("Passwords do not match");
    if (role === "vendor" && !businessName.trim()) return toast.error("Please enter your restaurant / business name");

    setSubmitting(true);
    try {
      let imageUrl: string | undefined;
      if (imageFile) {
        setUploadingImage(true);
        try {
          const uploaded = await uploadImage(imageFile, "profile-image");
          imageUrl = uploaded.url;
        } catch {
          toast.error("Profile image upload failed. You can continue without it or try again.");
          setUploadingImage(false);
          setSubmitting(false);
          return;
        } finally {
          setUploadingImage(false);
        }
      }

      const result = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        image: imageUrl,
        // Additional user fields (server validates role server-side).
        role,
        businessName: role === "vendor" ? businessName.trim() : undefined,
      } as Parameters<typeof signUp.email>[0]);

      if (result.error) {
        toast.error(result.error.message || "Sign up failed. Please try again.");
        return;
      }
      toast.success("Account created successfully. Welcome to PizzaHub!");
      await redirectAfterSignup(role);
    } catch {
      toast.error("Sign up failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    await signIn.social({
      provider: "google",
      callbackURL: `${window.location.origin}/dashboard`,
    });
    setGoogleLoading(false);
  }

  const busy = submitting || uploadingImage;

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-14 sm:px-6">
      <div className="mb-6 flex flex-col items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-orange-500 text-white">
          <Pizza className="size-6" />
        </span>
        <h1 className="mt-4 text-2xl font-bold">Create your account</h1>
        <p className="mt-1 text-sm text-muted-foreground">Join as a customer to order, or as a vendor to sell your pizza.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sign Up</CardTitle>
          <CardDescription>Admin accounts cannot be created here — choose Customer or Vendor.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="name" className={labelClass}>Full Name *</label>
              <Input id="name" required autoComplete="name" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className={labelClass}>Email *</label>
              <Input id="email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="password" className={labelClass}>Password *</label>
                <Input id="password" type="password" required autoComplete="new-password" placeholder="Min. 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="confirm" className={labelClass}>Confirm Password *</label>
                <Input id="confirm" type="password" required autoComplete="new-password" placeholder="Repeat password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">At least 6 characters with one uppercase and one lowercase letter.</p>

            <div className="space-y-1.5">
              <label htmlFor="role" className={labelClass}>Account Role *</label>
              <select id="role" value={role} onChange={(e) => setRole(e.target.value as "customer" | "vendor")} className={selectClass}>
                <option value="customer">Customer</option>
                <option value="vendor">Vendor (Restaurant Owner)</option>
              </select>
            </div>

            {role === "vendor" && (
              <div className="space-y-1.5">
                <label htmlFor="businessName" className={labelClass}>Restaurant / Business Name *</label>
                <Input id="businessName" placeholder="e.g. Tony's Pizza Kitchen" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              </div>
            )}

            <div className="space-y-1.5">
              <span className={labelClass}>Profile Image (optional)</span>
              {imagePreview ? (
                <div className="flex items-center gap-3 rounded-lg border p-3">
                  <Image src={imagePreview} alt="Profile preview" width={48} height={48} className="size-12 rounded-full object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{imageFile?.name}</p>
                    <p className="text-xs text-muted-foreground">This image will be used as your profile picture.</p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>Change</Button>
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove image" onClick={clearImage}>
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-5 text-sm text-muted-foreground transition hover:bg-muted"
                >
                  <ImagePlus className="size-4" /> Choose an image (optional, max 5MB)
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => handleImageSelect(e.target.files?.[0])}
              />
            </div>

            <Button type="submit" className="w-full" disabled={busy}>
              {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
              {uploadingImage ? "Uploading image..." : submitting ? "Creating account..." : "Create Account"}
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
            Already have an account?{" "}
            <Link href="/signin" className="font-medium text-primary hover:underline">Sign In</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
