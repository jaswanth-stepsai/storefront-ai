"use client";
import { useState } from "react";
import Link from "next/link";
import { cart as cartApi, loadStore, type Variant } from "@/lib/medusa";
import { cartKey } from "./Header";
import { money } from "./format";

export default function AddToCart({ slug, variants, label = "Add to cart", soldOut = "Sold out" }: { slug: string; variants: Variant[]; label?: string; soldOut?: string }) {
  const first = variants.find((v) => v.inStock) ?? variants[0];
  const [sel, setSel] = useState(first?.id);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const v = variants.find((x) => x.id === sel);

  async function add() {
    if (!v) return;
    setBusy(true); setMsg(null);
    try {
      const st = await loadStore(slug);
      if (!st.store) { setBusy(false); return setMsg({ text: "Connect a store to enable shopping.", err: true }); }
      const c = await cartApi.add(st, localStorage.getItem(cartKey(slug)), v.id, qty);
      localStorage.setItem(cartKey(slug), c.id);
    } catch (e) { setBusy(false); return setMsg({ text: (e as Error).message, err: true }); }
    setBusy(false);
    window.dispatchEvent(new Event("cart-updated"));
    setMsg({ text: "Added to your cart." });
  }

  const max = v?.stock ?? 99;
  return (
    <div>
      {variants.length > 1 && (
        <>
          <div className="opt-label">Choose an option {v && <b>{v.title}</b>}</div>
          <div className="opts">{variants.map((x) => <button key={x.id} className="opt" aria-pressed={x.id === sel} disabled={!x.inStock} onClick={() => { setSel(x.id); setQty(1); }}>{x.title}</button>)}</div>
        </>
      )}
      {v && v.stock != null && v.stock > 0 && v.stock <= 5 && <p className="low">Only {v.stock} left in stock</p>}
      <div className="buy">
        <div className="qty big"><button aria-label="Fewer" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span>{qty}</span><button aria-label="More" onClick={() => setQty(Math.min(max, qty + 1))}>+</button></div>
        <button className="sf-btn" data-c="button" disabled={busy || !v || !v.inStock} onClick={add}>{!v?.inStock && !v?.id.startsWith("sv_") ? soldOut : busy ? "Adding…" : `${label} · ${money((v?.price ?? 0) * qty, v?.currency)}`}</button>
      </div>
      {msg && <p className={`note${msg.err ? " err" : ""}`}>{msg.text}{!msg.err && <> <Link href={`/s/${slug}/cart`} style={{ textDecoration: "underline" }}>View cart</Link></>}</p>}
    </div>
  );
}
