"use client";
import { use, useEffect, useState } from "react";
import { API, api } from "@/lib/api";
import type { ComponentType } from "react";

// Medusa's Admin, as part of this app: every screen and route of the Admin, for the open store, signed in as you.
// The Admin code lives in /admin (a copy of Medusa's dashboard) and is told which store and backend it belongs to before it loads.
export default function StoreApp({ params }: { params: Promise<{ slug: string; path?: string[] }> }) {
  const { slug } = use(params);
  const [App, setApp] = useState<ComponentType | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const g = globalThis as Record<string, unknown>;
    if (g.__STORE__ && g.__STORE__ !== slug) { window.location.reload(); return; } // another store: start the Admin fresh
    let live = true;
    api<{ token: string }>(`/platform/stores/${slug}/session`, { method: "POST" })
      .then(async (d) => {
        sessionStorage.setItem("sf_admin_token", d.token);
        Object.assign(g, { __STORE__: slug, __BASE__: `/stores/${slug}`, __BACKEND_URL__: API, __STOREFRONT_URL__: undefined, __AUTH_TYPE__: "jwt", __JWT_TOKEN_STORAGE_KEY__: "sf_admin_token", __MAX_UPLOAD_FILE_SIZE__: undefined });
        const m = await import("@/admin/app");
        if (live) setApp(() => m.default as ComponentType);
      })
      .catch((e) => setErr(e.message || "Can't open this store."));
    return () => { live = false; };
  }, [slug]);

  if (err) return <div className="p-6 text-ui-fg-error">{err}</div>;
  return App ? <App /> : <div className="flex h-full items-center justify-center text-ui-fg-muted">Loading…</div>;
}
