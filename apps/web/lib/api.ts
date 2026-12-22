import { authClient } from "./auth-client";

// Centralized client for the Express backend. For protected calls it fetches
// a fresh JWT via the Better Auth JWT client plugin (authClient.token())
// and sends `Authorization: Bearer <JWT>`. Tokens are never persisted to
// localStorage; the Better Auth session cookie stays with Next.js only.

export function getApiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_SERVER_URL ||
    "http://localhost:5000"
  ).replace(/\/$/, "");
}

export class ApiRequestError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function getAccessToken(): Promise<string | null> {
  try {
    // authClient.token() is provided by the jwtClient() plugin.
    const result: { data?: { token?: string } | null } = await authClient.token();
    return result?.data?.token || null;
  } catch {
    return null;
  }
}

type ApiOptions = RequestInit & { auth?: boolean };

export async function apiFetch<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const { auth = true, headers, ...init } = options;
  const finalHeaders = new Headers(headers);
  if (!finalHeaders.has("Content-Type") && init.body && typeof init.body === "string") {
    finalHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = await getAccessToken();
    if (token) finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, { ...init, headers: finalHeaders });
  let payload: { success?: boolean; message?: string; data?: T } | null = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiRequestError(
      response.status,
      payload?.message || `Request failed with status ${response.status}`,
    );
  }
  return (payload?.data ?? payload) as T;
}

export function apiGet<T>(path: string, auth = true) {
  return apiFetch<T>(path, { method: "GET", auth });
}

export function apiPost<T>(path: string, body?: unknown, auth = true) {
  return apiFetch<T>(path, {
    method: "POST",
    auth,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiPatch<T>(path: string, body?: unknown, auth = true) {
  return apiFetch<T>(path, {
    method: "PATCH",
    auth,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiDelete<T>(path: string, auth = true) {
  return apiFetch<T>(path, { method: "DELETE", auth });
}

export interface UploadResult {
  url: string;
  displayUrl: string;
  thumbUrl: string | null;
}

// Uploads go through Express (ImgBB key stays server-side), never direct.
export async function uploadImage(file: File, kind: "menu-image" | "profile-image"): Promise<UploadResult> {
  const formData = new FormData();
  formData.append("image", file);
  const headers = new Headers();
  if (kind === "menu-image") {
    const token = await getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(`${getApiBaseUrl()}/api/uploads/${kind}`, {
    method: "POST",
    headers,
    body: formData,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiRequestError(response.status, payload?.message || "Image upload failed");
  }
  return payload.data as UploadResult;
}
