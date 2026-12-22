"use client";
import { useCallback, useEffect, useState } from "react";

// The only thing this app knows about the backend: where it is. All work happens there.
export const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000";
const TOKEN = "sf_token";

export const getToken = () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN));
export const setToken = (t: string | null) => (t ? localStorage.setItem(TOKEN, t) : localStorage.removeItem(TOKEN));

export class ApiError extends Error { constructor(m: string, public status: number) { super(m); } }

export async function api<T = any>(path: string, o: { method?: string; json?: unknown; token?: string | null; store?: string } = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch(API + path, {
      method: o.method ?? (o.json !== undefined ? "POST" : "GET"),
      headers: {
        ...(o.json !== undefined && { "content-type": "application/json" }),
        ...((o.token ?? getToken()) && { authorization: `Bearer ${o.token ?? getToken()}` }),
        ...(o.store && { "x-store": o.store }),
      },
      body: o.json !== undefined ? JSON.stringify(o.json) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && path.startsWith("/platform/") && !path.startsWith("/platform/auth")) {
    setToken(null);
    if (typeof window !== "undefined") window.location.href = "/login";
  }
  if (!r.ok) throw new ApiError(d.friendly ? d.message : "Something went wrong. Please try again.", r.status);
  return d as T;
}

export function useApi<T = any>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (!path) return;
    try { setData(await api<T>(path)); setError(""); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, [path]);
  useEffect(() => { load(); }, [load]);
  return { data, error, loading, reload: load };
}

export type Account = { id: string; email: string; name: string; is_staff: boolean };
export type StoreRow = { id: string; slug: string; name: string; status: string; created_at: string; role: string; storefront_count: number };
export type StorefrontRow = { id: string; slug: string; name: string; status: string; created_at: string; updated_at: string; sales_channel_id: string | null; store: { slug: string; name: string } | null; spec?: any; theme?: any; tagline?: string };
export const day = (s: string) => new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
