"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cart as cartApi, loadStoreOrNull, shopperToken } from "@/lib/medusa";

export const cartKey = (slug: string) => `cart:${slug}`;

export default function Header({ slug, name, nav }: { slug: string; name: string; nav: { label: string; href: string }[] }) {
  const [shopper, setShopper] = useState(false);
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const load = async () => {
      setShopper(!!shopperToken(slug));
      const id = localStorage.getItem(cartKey(slug));
      if (!id) return setCount(0);
      const st = await loadStoreOrNull(slug);
      const c = st ? await cartApi.get(st, id).catch(() => null) : null;
      setCount(c ? c.items.reduce((n, i) => n + i.quantity, 0) : 0);
    };
    load();
    window.addEventListener("cart-updated", load);
    return () => window.removeEventListener("cart-updated", load);
  }, [slug]);
  const base = `/s/${slug}`;
  return (
    <header className="sf-header">
      <div className="sf-wrap">
        <button className="sf-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><span /><span /><span /></button>
        <Link href={base} className="sf-logo" onClick={() => setOpen(false)}>{name}</Link>
        <nav className={`sf-nav${open ? " open" : ""}`}>
          {nav.map((n, i) => <Link key={i} href={n.href} onClick={() => setOpen(false)}>{n.label}</Link>)}
        </nav>
        <div className="sf-tools">
          <Link href={`${base}/search`} aria-label="Search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg></Link>
          <Link href={`${base}/account`} className="sf-account">{shopper ? "Account" : "Log in"}</Link>
          <Link href={`${base}/cart`} className="sf-cart-link">Cart {count > 0 && <span className="sf-count">{count}</span>}</Link>
        </div>
      </div>
    </header>
  );
}
