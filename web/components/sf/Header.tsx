"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { TreeNode } from "@/lib/spec";
import { Tree } from "./Tree";
import { cart as cartApi, loadStoreOrNull, shopperToken, type Collection } from "@/lib/medusa";

export const cartKey = (slug: string) => `cart:${slug}`;

type Props = {
  slug: string; name: string; variant: string; brand: { logo: string; logoHeight: number; showName: boolean };
  nav: { label: string; href: string }[]; collections: Collection[]; tree?: TreeNode[];
};

export function Logo({ name, brand }: Pick<Props, "name" | "brand">) {
  return (
    <>
      {brand.logo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={brand.logo} alt={name} style={{ height: brand.logoHeight }} />}
      {(!brand.logo || brand.showName) && <span>{name}</span>}
    </>
  );
}

export default function Header({ slug, name, variant, brand, nav, collections, tree }: Props) {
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
  const close = () => setOpen(false);
  const burger = <button className="hd-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><span /><span /><span /></button>;
  const logo = <Link href={base} className="hd-logo" data-p="logo" onClick={close}><Logo name={name} brand={brand} /></Link>;
  const search = <form className="hd-search" action={`${base}/search`}><input name="q" placeholder="Search products" aria-label="Search products" /></form>;
  const account = <Link href={`${base}/account`} className="hd-account">{shopper ? "Account" : "Log in"}</Link>;
  const cart = <Link href={`${base}/cart`} className="hd-cart">Cart {count > 0 && <span className="hd-count">{count}</span>}</Link>;
  const menu = (
    <nav className="hd-menu" data-p="menu">
      {nav.map((n, i) => <Link key={i} href={n.href} onClick={close}>{n.label}</Link>)}
      {variant === "mega" && collections.length > 0 && (
        <div className="hd-mega">
          <button type="button">Collections ▾</button>
          <div className="hd-panel">{collections.map((c) => <Link key={c.id} href={`${base}/collections/${c.handle}`} onClick={close}>{c.title}</Link>)}</div>
        </div>
      )}
    </nav>
  );
  return (
    <header className="hd" data-c="header" data-v={tree ? "mine" : variant} data-open={open}>
      {tree ? <div className="hd-mine"><Tree nodes={tree} part={{ bag: {}, blocks: { burger: () => burger, logo: () => logo, menu: () => menu, search: () => search, account: () => account, cart: () => cart } }} /></div> : (
        <div className="hd-in">
          {burger}{logo}{search}{menu}
          <div className="hd-tools" data-p="tools">
            <Link href={`${base}/search`} aria-label="Search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg></Link>
            {account}{cart}
          </div>
        </div>
      )}
      {open && <button className="hd-scrim" aria-label="Close menu" onClick={close} />}
    </header>
  );
}
