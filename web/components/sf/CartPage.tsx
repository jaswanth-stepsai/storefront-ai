"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { cart as cartApi, loadStore, type CartView } from "@/lib/medusa";
import { cartKey } from "./Header";
import { money } from "./format";

export function Summary({ cart, shipping, settled, note }: { cart: CartView; shipping?: number | null; settled?: boolean; note?: string }) {
  // once shipping is chosen the backend knows the exact total, tax included
  const ship = settled ? cart.shipping : shipping ?? null;
  const total = settled ? cart.total : cart.subtotal - cart.discount + (ship ?? 0);
  return (
    <>
      <div className="row"><span>Subtotal</span><span>{money(cart.subtotal, cart.currency)}</span></div>
      {cart.discount > 0 && <div className="row disc"><span>Discount {cart.codes.length ? `(${cart.codes.join(", ")})` : ""}</span><span>−{money(cart.discount, cart.currency)}</span></div>}
      <div className="row"><span>Shipping</span><span>{ship != null ? (ship === 0 ? "Free" : money(ship, cart.currency)) : "Calculated at checkout"}</span></div>
      {settled && cart.tax > 0 && <div className="row"><span>Tax</span><span>{money(cart.tax, cart.currency)}</span></div>}
      <div className="row total"><span>Total</span><span>{money(total, cart.currency)}</span></div>
      {note && <p className="note">{note}</p>}
    </>
  );
}

export function useCart(slug: string) {
  const [cart, setCart] = useState<CartView | null | undefined>(undefined);
  const load = useCallback(async () => {
    const id = localStorage.getItem(cartKey(slug));
    if (!id) return setCart(null);
    const st = await loadStore(slug).catch(() => null);
    const c = st ? await cartApi.get(st, id).catch(() => null) : null;
    setCart(c && c.items.length ? c : null);
  }, [slug]);
  useEffect(() => { load(); window.addEventListener("cart-updated", load); return () => window.removeEventListener("cart-updated", load); }, [load]);
  return { cart, setCart, load };
}

type Action = { action: "set"; cartId: string; lineId: string; quantity: number } | { action: "code" | "uncode"; cartId: string; code: string };
export async function cartCall(slug: string, a: Action) {
  try {
    const st = await loadStore(slug);
    const cart = a.action === "set" ? await cartApi.set(st, a.cartId, a.lineId, a.quantity) : a.action === "code" ? await cartApi.code(st, a.cartId, a.code) : await cartApi.uncode(st, a.cartId, a.code);
    return { cart } as { cart: CartView; error?: undefined };
  } catch (e) { return { error: (e as Error).message } as { error: string; cart?: undefined }; }
}

export function DiscountBox({ slug, cart, onCart }: { slug: string; cart: CartView; onCart: (c: CartView) => void }) {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function apply(e: React.FormEvent) {
    e.preventDefault(); if (!code.trim()) return;
    setBusy(true); setErr("");
    const r = await cartCall(slug, { action: "code", cartId: cart.id, code });
    setBusy(false);
    if (r.error) return setErr(r.error);
    onCart(r.cart!); setCode("");
  }
  async function remove(c: string) { const r = await cartCall(slug, { action: "uncode", cartId: cart.id, code: c }); if (r.cart) onCart(r.cart); }
  return (
    <div className="disc-box">
      <form className="inline-form" onSubmit={apply}>
        <input placeholder="Discount code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Discount code" />
        <button className="sf-btn ghost" disabled={busy}>Apply</button>
      </form>
      {err && <p className="note err">{err}</p>}
      {cart.codes.map((c) => <p className="note" key={c}>Code <b>{c}</b> applied · <button className="link" onClick={() => remove(c)}>Remove</button></p>)}
    </div>
  );
}

export default function CartPage({ slug }: { slug: string }) {
  const { cart, setCart } = useCart(slug);
  const [err, setErr] = useState("");
  async function qty(lineId: string, quantity: number) {
    const r = await cartCall(slug, { action: "set", cartId: cart!.id, lineId, quantity });
    if (r.error) return setErr(r.error);
    setErr(""); setCart(r.cart!.items.length ? r.cart! : null); window.dispatchEvent(new Event("cart-updated"));
  }
  if (cart === undefined) return <div className="empty" style={{ margin: "48px 0" }}>Loading…</div>;
  if (!cart) return <div className="done"><h1>Your cart is empty</h1><p>Find something you like.</p><Link href={`/s/${slug}/products`} className="sf-btn">Shop now</Link></div>;
  return (
    <div className="cart-page">
      <div>
        <h1>Your cart</h1>
        {cart.items.map((i) => (
          <div className="line" key={i.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {i.thumbnail ? <img src={i.thumbnail} alt="" /> : <div />}
            <div>
              <div className="t">{i.handle ? <Link href={`/s/${slug}/p/${i.handle}`}>{i.title}</Link> : i.title}</div>
              {i.variant && i.variant !== "Default" && <div className="v">{i.variant}</div>}
              <div className="qty"><button aria-label="Fewer" onClick={() => qty(i.id, i.quantity - 1)}>−</button><span>{i.quantity}</span><button aria-label="More" onClick={() => qty(i.id, i.quantity + 1)}>+</button></div>
              <button className="link" style={{ marginLeft: 12 }} onClick={() => qty(i.id, 0)}>Remove</button>
            </div>
            <div>{money(i.unit * i.quantity, cart.currency)}</div>
          </div>
        ))}
        {err && <p className="note err">{err}</p>}
        <p style={{ marginTop: 24 }}><Link href={`/s/${slug}/products`} className="link">← Continue shopping</Link></p>
      </div>
      <aside className="summary">
        <h2>Order summary</h2>
        <DiscountBox slug={slug} cart={cart} onCart={setCart} />
        <Summary cart={cart} />
        <Link href={`/s/${slug}/checkout`} className="sf-btn" style={{ width: "100%", marginTop: 16 }}>Checkout</Link>
      </aside>
    </div>
  );
}
