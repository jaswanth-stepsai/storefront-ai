"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { checkout as checkoutApi, loadStore, shopper } from "@/lib/medusa";
import { cartKey } from "./Header";
import { money } from "./format";
import { DiscountBox, Summary, useCart } from "./CartPage";

type Option = { id: string; name: string; amount: number; description: string };
export const COUNTRIES: [string, string][] = [["us", "United States"], ["ca", "Canada"], ["gb", "United Kingdom"], ["de", "Germany"], ["fr", "France"], ["es", "Spain"], ["it", "Italy"], ["nl", "Netherlands"], ["in", "India"], ["au", "Australia"], ["ae", "United Arab Emirates"], ["sg", "Singapore"]];

export type Prefill = { email: string; first_name: string; last_name: string; address_1: string; city: string; province: string; postal_code: string; country_code: string; phone: string };

export default function Checkout({ slug }: { slug: string }) {
  const [prefill0] = useState<Prefill>({ email: "", first_name: "", last_name: "", address_1: "", city: "", province: "", postal_code: "", country_code: "us", phone: "" });
  const router = useRouter();
  const { cart, setCart } = useCart(slug);
  const [step, setStep] = useState<"info" | "shipping">("info");
  const [form, setForm] = useState<Prefill>(prefill0);
  useEffect(() => { loadStore(slug).then((st) => shopper.me(st)).then((me) => { if (!me) return; const [first, ...rest] = me.name.split(" "); setForm((f) => ({ ...f, email: me.email, first_name: me.address?.first_name ?? first ?? "", last_name: me.address?.last_name ?? rest.join(" "), address_1: me.address?.address_1 ?? "", city: me.address?.city ?? "", province: me.address?.province ?? "", postal_code: me.address?.postal_code ?? "", country_code: me.address?.country_code ?? "us", phone: me.address?.phone ?? "" })); }).catch(() => {}); }, [slug]);
  const [options, setOptions] = useState<Option[]>([]);
  const [opt, setOpt] = useState("");
  const [pay, setPay] = useState<"razorpay" | "system">("system");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function run<T>(fn: () => Promise<T>): Promise<T | null> {
    setErr(""); setBusy(true);
    try { return await fn(); } catch (e) { setErr((e as Error).message); return null; } finally { setBusy(false); }
  }
  async function toShipping(e: React.FormEvent) {
    e.preventDefault();
    const { email, ...address } = form;
    const res = await run(async () => {
      const st = await loadStore(slug);
      const [opts, method] = await Promise.all([checkoutApi.address(st, cart!.id, email, address), checkoutApi.method(st)]);
      return { opts, method };
    });
    if (!res) return;
    if (!res.opts.length) return setErr("We can't ship to this address yet.");
    setOptions(res.opts); setOpt(res.opts[0].id); setPay(res.method); setStep("shipping");
  }
  async function place() {
    const d = await run(async () => checkoutApi.place(await loadStore(slug), cart!.id, opt, form.email));
    if (!d) return;
    localStorage.removeItem(cartKey(slug));
    window.dispatchEvent(new Event("cart-updated"));
    router.push(`/s/${slug}/checkout/success?n=${d.number}&e=${encodeURIComponent(form.email)}`);
  }

  if (cart === undefined) return <div className="empty" style={{ margin: "48px 0" }}>Loading…</div>;
  if (!cart) return <div className="done"><h1>Your cart is empty</h1><p>Add something before checking out.</p><Link href={`/s/${slug}/products`} className="sf-btn">Shop now</Link></div>;

  const shipPrice = step === "shipping" ? options.find((o) => o.id === opt)?.amount ?? null : null;
  const f = (k: keyof Prefill) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value }) });
  return (
    <div className="cart-page">
      <div>
        <h1>Checkout</h1>
        <ol className="crumb-steps"><li className={step === "info" ? "on" : "done"}>Details</li><li className={step === "shipping" ? "on" : ""}>Shipping</li><li>Payment</li></ol>
        {step === "info" ? (
          <form className="form" onSubmit={toShipping}>
            <h2>Contact</h2>
            <input placeholder="Email" type="email" required {...f("email")} autoComplete="email" />
            <h2 style={{ marginTop: 12 }}>Delivery address</h2>
            <div className="two"><input placeholder="First name" required {...f("first_name")} autoComplete="given-name" /><input placeholder="Last name" required {...f("last_name")} autoComplete="family-name" /></div>
            <input placeholder="Address" required {...f("address_1")} autoComplete="street-address" />
            <div className="two"><input placeholder="City" required {...f("city")} /><input placeholder="State / region" {...f("province")} /></div>
            <div className="two"><input placeholder="Postal code" required {...f("postal_code")} /><select {...f("country_code")}>{COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></div>
            <input placeholder="Phone (optional)" {...f("phone")} autoComplete="tel" />
            {err && <p className="note err">{err}</p>}
            <button className="sf-btn" disabled={busy}>{busy ? "Checking…" : "Continue to shipping"}</button>
          </form>
        ) : (
          <div className="form">
            <h2>Shipping method</h2>
            {options.map((o) => (
              <label className="ship" key={o.id}><input type="radio" name="ship" checked={opt === o.id} onChange={() => setOpt(o.id)} /><span><b>{o.name}</b><br /><small>{o.description}</small></span><span>{money(o.amount, cart.currency)}</span></label>
            ))}
            <h2 style={{ marginTop: 12 }}>Payment</h2>
            {pay === "razorpay" ? (
              <div className="ship" style={{ cursor: "default" }}><span><b>Razorpay</b><br /><small>Cards, UPI, netbanking and wallets. You'll pay in a secure window.</small></span></div>
            ) : (
              <div className="ship" style={{ cursor: "default" }}><span><b>Pay on delivery (demo)</b><br /><small>This is a demo store. No card is needed to place an order.</small></span></div>
            )}
            {err && <p className="note err">{err}</p>}
            <button className="sf-btn" disabled={busy} onClick={place}>{busy ? (pay === "razorpay" ? "Opening payment…" : "Placing order…") : `${pay === "razorpay" ? "Pay" : "Place order"} · ${money(cart.subtotal - cart.discount + (shipPrice ?? 0), cart.currency)}`}</button>
            <button className="sf-btn ghost" onClick={() => setStep("info")}>Back</button>
          </div>
        )}
      </div>
      <aside className="summary">
        <h2>Order summary</h2>
        {cart.items.map((i) => (
          <div className="mini" key={i.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="mini-img">{i.thumbnail && <img src={i.thumbnail} alt="" />}<em>{i.quantity}</em></span>
            <span>{i.title}{i.variant && i.variant !== "Default" ? <small> · {i.variant}</small> : null}</span>
            <span>{money(i.unit * i.quantity, cart.currency)}</span>
          </div>
        ))}
        {step === "info" && <DiscountBox slug={slug} cart={cart} onCart={setCart} />}
        <Summary cart={cart} shipping={shipPrice} />
      </aside>
    </div>
  );
}
