"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { checkout as checkoutApi, loadStore, shopper, stripeForm, type Pay, type Store } from "@/lib/medusa";
import { cartKey } from "./Header";
import { money } from "./format";
import { DiscountBox, Summary, useCart } from "./CartPage";

type Option = { id: string; name: string; amount: number; description: string };
const WAYS: Record<Pay, { title: string; text: string }> = {
  stripe: { title: "Card", text: "Your card details go straight to Stripe." },
  razorpay: { title: "Razorpay", text: "Cards, UPI, netbanking and wallets. You'll pay in a secure window." },
  later: { title: "Pay later", text: "Nothing to pay now. The store will arrange payment with you." },
};

export type Prefill = { email: string; first_name: string; last_name: string; address_1: string; city: string; province: string; postal_code: string; country_code: string; phone: string };

export default function Checkout({ slug }: { slug: string }) {
  const [prefill0] = useState<Prefill>({ email: "", first_name: "", last_name: "", address_1: "", city: "", province: "", postal_code: "", country_code: "", phone: "" });
  const router = useRouter();
  const { cart, setCart } = useCart(slug);
  const [store, setStore] = useState<Store | null>(null);
  const [step, setStep] = useState<"info" | "shipping" | "payment">("info");
  const [form, setForm] = useState<Prefill>(prefill0);
  const [options, setOptions] = useState<Option[]>([]);
  const [opt, setOpt] = useState("");
  const [ways, setWays] = useState<Pay[]>([]);
  const [pay, setPay] = useState<Pay | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const [payCard, setPayCard] = useState<((back: string) => Promise<void>) | null>(null);
  const cartRegion = cart?.region_id;
  const countries = (store?.regions.find((r) => r.id === cartRegion) ?? store?.regions[0])?.countries ?? [];
  const country = countries.some(([c]) => c === form.country_code) ? form.country_code : countries[0]?.[0] ?? "";

  useEffect(() => {
    loadStore(slug).then(async (st) => {
      setStore(st);
      const me = await shopper.me(st);
      if (!me) return;
      const [first, ...rest] = me.name.split(" "), a = me.address;
      setForm((f) => ({ ...f, email: me.email, first_name: a?.first_name ?? first ?? "", last_name: a?.last_name ?? rest.join(" "), address_1: a?.address_1 ?? "", city: a?.city ?? "", province: a?.province ?? "", postal_code: a?.postal_code ?? "", country_code: a?.country_code ?? "", phone: a?.phone ?? "" }));
    }).catch(() => {});
  }, [slug]);
  // another region means other prices, countries and ways to ship
  useEffect(() => { setStep("info"); }, [cartRegion]);

  async function run<T>(fn: () => Promise<T>): Promise<T | null> {
    setErr(""); setBusy(true);
    try { return await fn(); } catch (e) { setErr((e as Error).message); return null; } finally { setBusy(false); }
  }
  async function toShipping(e: React.FormEvent) {
    e.preventDefault();
    const { email, ...address } = form;
    const opts = await run(async () => checkoutApi.address(await loadStore(slug), cart!.id, email, { ...address, country_code: country }));
    if (!opts) return;
    if (!opts.length) return setErr("We can't ship to this address yet.");
    setOptions(opts); setOpt(opts[0].id); setStep("shipping");
  }
  async function toPayment() {
    const res = await run(async () => {
      const st = await loadStore(slug);
      return { cart: await checkoutApi.ship(st, cart!.id, opt), ways: await checkoutApi.methods(st, cart!.region_id) };
    });
    if (!res) return;
    if (!res.ways.length) return setErr("This store can't take orders yet. Please contact them.");
    setCart(res.cart); setWays(res.ways); setPay(res.ways[0]); setStep("payment");
  }
  // the card form belongs to one payment, so it is made again whenever the shopper comes back to it
  useEffect(() => {
    if (step !== "payment" || pay !== "stripe" || !cart) return;
    let live = true;
    setPayCard(null); setErr("");
    (async () => {
      const { data } = await checkoutApi.start(await loadStore(slug), cart.id, "stripe");
      if (!live || !card.current) return;
      const confirm = await stripeForm(data, card.current);
      if (live) setPayCard(() => confirm);
    })().catch((e) => { if (live) setErr((e as Error).message); });
    return () => { live = false; };
  }, [step, pay, cart?.id, slug]); // eslint-disable-line react-hooks/exhaustive-deps

  async function finish(id: string) {
    const d = await checkoutApi.finish(await loadStore(slug), id);
    setPlaced(true);
    localStorage.removeItem(cartKey(slug));
    window.dispatchEvent(new Event("cart-updated"));
    router.push(`/s/${slug}/checkout/success?n=${d.number}&e=${encodeURIComponent(d.email)}`);
  }
  const place = () => run(async () => {
    const st = await loadStore(slug);
    if (pay === "stripe") await payCard!(window.location.href.split("?")[0]);
    else if (pay === "razorpay") await checkoutApi.razorpay(st, cart!.id, form.email);
    else await checkoutApi.start(st, cart!.id, "later");
    await finish(cart!.id);
  });
  // some banks send the shopper away to confirm; they come back here with the payment done or refused
  const returned = useRef(false);
  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get("redirect_status");
    if (!status || !cart || returned.current) return;
    returned.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    if (status === "failed") setErr("The payment didn't go through. You have not been charged. Please try again.");
    else run(() => finish(cart.id));
  }, [cart]); // eslint-disable-line react-hooks/exhaustive-deps

  if (cart === undefined || placed) return <div className="empty" style={{ margin: "48px 0" }}>Loading…</div>;
  if (!cart) return <div className="done"><h1>Your cart is empty</h1><p>Add something before checking out.</p><Link href={`/s/${slug}/products`} className="sf-btn">Shop now</Link></div>;

  const shipPrice = step === "shipping" ? options.find((o) => o.id === opt)?.amount ?? null : null;
  const f = (k: keyof Prefill) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value }) });
  return (
    <div className="cart-page">
      <div>
        <h1>Checkout</h1>
        <ol className="crumb-steps"><li className={step === "info" ? "on" : "done"}>Details</li><li className={step === "shipping" ? "on" : step === "payment" ? "done" : ""}>Shipping</li><li className={step === "payment" ? "on" : ""}>Payment</li></ol>
        {step === "info" ? (
          <form className="form" onSubmit={toShipping}>
            <h2>Contact</h2>
            <input placeholder="Email" type="email" required {...f("email")} autoComplete="email" />
            <h2 style={{ marginTop: 12 }}>Delivery address</h2>
            <div className="two"><input placeholder="First name" required {...f("first_name")} autoComplete="given-name" /><input placeholder="Last name" required {...f("last_name")} autoComplete="family-name" /></div>
            <input placeholder="Address" required {...f("address_1")} autoComplete="street-address" />
            <div className="two"><input placeholder="City" required {...f("city")} /><input placeholder="State / region" {...f("province")} /></div>
            <div className="two"><input placeholder="Postal code" required {...f("postal_code")} /><select aria-label="Country" {...f("country_code")} value={country}>{countries.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></div>
            <input placeholder="Phone (optional)" {...f("phone")} autoComplete="tel" />
            {err && <p className="note err">{err}</p>}
            <button className="sf-btn" disabled={busy}>{busy ? "Checking…" : "Continue to shipping"}</button>
          </form>
        ) : step === "shipping" ? (
          <div className="form">
            <h2>Shipping method</h2>
            {options.map((o) => (
              <label className="ship" key={o.id}><input type="radio" name="ship" checked={opt === o.id} onChange={() => setOpt(o.id)} /><span><b>{o.name}</b><br /><small>{o.description}</small></span><span>{money(o.amount, cart.currency)}</span></label>
            ))}
            {err && <p className="note err" role="alert">{err}</p>}
            <button className="sf-btn" disabled={busy} onClick={toPayment}>{busy ? "Checking…" : "Continue to payment"}</button>
            <button className="sf-btn ghost" disabled={busy} onClick={() => setStep("info")}>Back</button>
          </div>
        ) : (
          <div className="form">
            <h2>Payment</h2>
            {ways.map((w) => (
              <label className="ship" key={w}><input type="radio" name="pay" checked={pay === w} disabled={busy} onChange={() => setPay(w)} /><span><b>{WAYS[w].title}</b><br /><small>{WAYS[w].text}</small></span></label>
            ))}
            {pay === "stripe" && <div className="card-form" ref={card} />}
            {err && <p className="note err" role="alert">{err}</p>}
            <button className="sf-btn" disabled={busy || (pay === "stripe" && !payCard)} onClick={place}>{busy ? "Placing order…" : `${pay === "later" ? "Place order" : "Pay"} · ${money(cart.total, cart.currency)}`}</button>
            <button className="sf-btn ghost" disabled={busy} onClick={() => { setErr(""); setStep("shipping"); }}>Back</button>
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
        <Summary cart={cart} shipping={shipPrice} settled={step === "payment"} />
      </aside>
    </div>
  );
}
