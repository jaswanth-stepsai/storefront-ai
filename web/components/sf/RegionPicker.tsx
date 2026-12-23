"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cart, loadStore, regionCookie, type Region } from "@/lib/medusa";
import { cartKey } from "./Header";

export default function RegionPicker({ slug, regions, value }: { slug: string; regions: Region[]; value: string | null }) {
  const router = useRouter();
  const [err, setErr] = useState("");
  async function choose(id: string) {
    setErr("");
    const cartId = localStorage.getItem(cartKey(slug));
    // the cart moves first: if one of its products isn't sold there, nothing changes
    if (cartId) try { await cart.region(await loadStore(slug), cartId, id); } catch { return setErr("Something in your cart isn't sold there. Remove it and try again."); }
    document.cookie = `${regionCookie(slug)}=${id}; path=/; max-age=31536000; samesite=lax`;
    window.dispatchEvent(new Event("cart-updated"));
    router.refresh();
  }
  return (
    <span className="ft-region">
      <select aria-label="Country or region" value={value ?? ""} onChange={(e) => choose(e.target.value)}>{regions.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.currency.toUpperCase()})</option>)}</select>
      {err && <span className="note err" role="alert">{err}</span>}
    </span>
  );
}
