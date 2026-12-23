"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { loadStore, shopper, type OrderView, type Shopper, type Store } from "@/lib/medusa";
import { money } from "./format";

type Ctx = { store: Store; me: Shopper; refresh: () => void };
const Acct = createContext<Ctx | null>(null);

// Everything under /account: shows the login form until the shopper is signed in.
export function AccountArea({ slug, children }: { slug: string; children: React.ReactNode }) {
  const [store, setStore] = useState<Store | null>(null);
  const [me, setMe] = useState<Shopper | null | undefined>(undefined);
  const refresh = () => { loadStore(slug).then(async (s) => { setStore(s); setMe(s.store ? await shopper.me(s) : null); }).catch(() => setMe(null)); };
  useEffect(refresh, [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  if (me === undefined) return <div className="sf-wrap"><div className="empty" style={{ margin: "48px 0" }}>Loading…</div></div>;
  if (!me || !store) return <div className="sf-wrap" style={{ padding: "56px 24px" }}>{store && !store.store ? <div className="empty">Accounts are available once this storefront is connected to a store.</div> : <AuthPanel slug={slug} onDone={refresh} />}</div>;
  const base = `/s/${slug}/account`;
  return (
    <Acct.Provider value={{ store, me, refresh }}>
      <div className="sf-wrap">
        <div className="page-head"><h1>Hello{me.name ? `, ${me.name.split(" ")[0]}` : ""}</h1><p className="muted">{me.email}</p></div>
        <div className="acct">
          <nav><Link href={base}>Orders</Link><Link href={`${base}/profile`}>Profile and address</Link><button className="sf-btn ghost" onClick={() => { shopper.logout(store); setMe(null); }}>Log out</button></nav>
          <div>{children}</div>
        </div>
      </div>
    </Acct.Provider>
  );
}
const useAcct = () => useContext(Acct)!;

export function AuthPanel({ slug, onDone }: { slug: string; onDone: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const s = await loadStore(slug);
      if (mode === "login") await shopper.login(s, f.email, f.password); else await shopper.register(s, f.name, f.email, f.password);
      onDone(); window.dispatchEvent(new Event("cart-updated"));
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="form auth-box" onSubmit={go}>
      <h1>{mode === "login" ? "Log in" : "Create your account"}</h1>
      <p className="muted">{mode === "login" ? "See your orders and check out faster." : "Track orders and save your delivery details."}</p>
      {mode === "register" && <input placeholder="Full name" value={f.name} onChange={set("name")} autoComplete="name" />}
      <input type="email" required placeholder="Email" value={f.email} onChange={set("email")} autoComplete="email" />
      <input type="password" required minLength={8} placeholder="Password (8+ characters)" value={f.password} onChange={set("password")} autoComplete={mode === "login" ? "current-password" : "new-password"} />
      {err && <p className="note err">{err}</p>}
      <button className="sf-btn" disabled={busy}>{busy ? "One moment…" : mode === "login" ? "Log in" : "Create account"}</button>
      <button type="button" className="link" onClick={() => { setMode(mode === "login" ? "register" : "login"); setErr(""); }}>
        {mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
      </button>
    </form>
  );
}

const statusOf = (o: OrderView) => o.status === "canceled" ? "Canceled" : o.fulfillment_status === "shipped" || o.fulfillment_status === "delivered" ? "Shipped" : o.fulfillment_status === "fulfilled" ? "Packed" : "Processing";

export function OrdersList({ slug }: { slug: string }) {
  const { store } = useAcct();
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  useEffect(() => { shopper.orders(store).then(setOrders).catch(() => setOrders([])); }, [store]);
  if (!orders) return <div className="empty">Loading…</div>;
  if (!orders.length) return <div className="empty">You have not placed any orders yet.</div>;
  return (
    <div className="orders">
      {orders.map((o) => (
        <Link key={o.id} href={`/s/${slug}/account/orders/${o.id}`} className="order-row">
          <span><b>Order #{o.display_id}</b><small>{new Date(o.created_at).toLocaleDateString("en-US", { dateStyle: "medium" })}</small></span>
          <span className="pill">{statusOf(o)}</span><span>{money(o.total, o.currency_code)}</span>
        </Link>
      ))}
    </div>
  );
}

export function OrderDetail({ slug, id }: { slug: string; id: string }) {
  const { store } = useAcct();
  const [o, setO] = useState<OrderView | null | undefined>(undefined);
  useEffect(() => { shopper.order(store, id).then(setO); }, [store, id]);
  if (o === undefined) return <div className="empty">Loading…</div>;
  if (!o) return <div className="empty">We couldn't find that order.</div>;
  return (
    <div>
      <p><Link href={`/s/${slug}/account`} className="link">← All orders</Link></p>
      <h2 style={{ margin: "12px 0 4px" }}>Order #{o.display_id}</h2>
      <p className="muted">{new Date(o.created_at).toLocaleDateString("en-US", { dateStyle: "long" })} · <b>{statusOf(o)}</b></p>
      <div style={{ margin: "20px 0" }}>
        {o.items.map((i) => (
          <div className="line" key={i.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {i.thumbnail ? <img src={i.thumbnail} alt="" /> : <div />}
            <div><div className="t">{i.title}</div>{i.variant && i.variant !== "Default" && <div className="v">{i.variant}</div>}<div className="v">Qty {i.quantity}</div></div>
            <div>{money(i.unit * i.quantity, o.currency_code)}</div>
          </div>
        ))}
      </div>
      <div className="summary" style={{ position: "static", maxWidth: 420 }}>
        <div className="row"><span>Subtotal</span><span>{money(o.subtotal, o.currency_code)}</span></div>
        {o.discount_total > 0 && <div className="row"><span>Discount</span><span>−{money(o.discount_total, o.currency_code)}</span></div>}
        <div className="row"><span>Shipping</span><span>{money(o.shipping_total, o.currency_code)}</span></div>
        <div className="row total"><span>Total</span><span>{money(o.total, o.currency_code)}</span></div>
      </div>
    </div>
  );
}

type Addr = { first_name?: string; last_name?: string; address_1?: string; city?: string; province?: string; postal_code?: string; country_code?: string; phone?: string };
export function ProfileForm() {
  const { store, me, refresh } = useAcct();
  const [n, setN] = useState(me.name);
  const countries = store.regions.flatMap((r) => r.countries);
  const [a, setA] = useState<Addr>({ country_code: countries[0]?.[0], ...me.address });
  const [state, setState] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault(); setState("");
    try { await shopper.save(store, me, n, a.address_1 ? (a as Record<string, string>) : null); setState("Saved."); refresh(); } catch (e) { setState((e as Error).message); }
  }
  const set = (k: keyof Addr) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setA({ ...a, [k]: e.target.value });
  return (
    <form className="form" onSubmit={save} style={{ maxWidth: 520 }}>
      <input placeholder="Full name" value={n} onChange={(e) => setN(e.target.value)} />
      <h2 style={{ marginTop: 12 }}>Delivery address</h2>
      <div className="two"><input placeholder="First name" value={a.first_name ?? ""} onChange={set("first_name")} /><input placeholder="Last name" value={a.last_name ?? ""} onChange={set("last_name")} /></div>
      <input placeholder="Address" value={a.address_1 ?? ""} onChange={set("address_1")} />
      <div className="two"><input placeholder="City" value={a.city ?? ""} onChange={set("city")} /><input placeholder="State / region" value={a.province ?? ""} onChange={set("province")} /></div>
      <div className="two"><input placeholder="Postal code" value={a.postal_code ?? ""} onChange={set("postal_code")} /><select value={a.country_code} onChange={set("country_code")}>{countries.map(([c, nm]) => <option key={c} value={c}>{nm}</option>)}</select></div>
      <input placeholder="Phone" value={a.phone ?? ""} onChange={set("phone")} />
      {state && <p className={`note${state === "Saved." ? "" : " err"}`}>{state}</p>}
      <button className="sf-btn">Save</button>
    </form>
  );
}
void usePathname;
