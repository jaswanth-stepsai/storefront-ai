"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { Text, Toaster } from "@medusajs/ui";
import { ArrowLeft, ArrowRightOnRectangle, BuildingStorefront, House, ShieldCheck, SidebarLeft, User, Window } from "@medusajs/icons";
import { api, getToken, setToken, type Account } from "@/lib/api";
import { childNav } from "./nav";

const Ctx = createContext<Account | null>(null);
export const useAccount = () => useContext(Ctx)!;
const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(" ");

export default function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [account, setAccount] = useState<Account | null>(null);
  const nav = childNav(path);
  // a store opens Medusa's Admin, which brings its own menu (see /admin)
  const inStore = /^\/stores\/(?!new(\/|$))[^/]+/.test(path);
  const design = /^\/storefronts\/[^/]+\/design$/.test(path);
  // Inside a store or storefront the main menu folds to icons; the design page folds the second menu too. Both can be reopened.
  const [rail, setRail] = useState<boolean | null>(null);
  const [child, setChild] = useState<boolean | null>(null);
  useEffect(() => setRail(null), [!!nav || inStore]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setChild(null), [design]);
  const railOpen = rail ?? !(nav || inStore);
  const childOpen = child ?? !design;

  useEffect(() => {
    if (!getToken()) { router.replace("/login"); return; }
    api<{ account: Account }>("/platform/me").then((d) => setAccount(d.account)).catch(() => router.replace("/login"));
  }, [router]);

  if (!account) return <div className="flex h-screen items-center justify-center"><Text className="text-ui-fg-muted">Loading…</Text></div>;

  const items = [
    { href: "/", label: "Home", icon: House, on: path === "/" },
    { href: "/stores", label: "Stores", icon: BuildingStorefront, on: path.startsWith("/stores") },
    { href: "/storefronts", label: "Storefronts", icon: Window, on: path.startsWith("/storefronts") },
    ...(account.is_staff ? [{ href: "/platform", label: "Platform", icon: ShieldCheck, on: path.startsWith("/platform") }] : []),
    { href: "/account", label: "Account", icon: User, on: path.startsWith("/account") },
  ];
  // Medusa's Admin and the design page use the whole width
  const bare = inStore || design;

  return (
    <Ctx.Provider value={account}>
      <div className="flex h-screen overflow-hidden bg-ui-bg-subtle">
        <aside className={cx("flex shrink-0 flex-col border-r border-ui-border-base bg-ui-bg-base transition-[width]", railOpen ? "w-52" : "w-14")}>
          <div className="flex h-14 items-center justify-between px-3">
            {railOpen && <span className="truncate text-sm font-medium">Storefront AI</span>}
            <button aria-label={railOpen ? "Fold menu" : "Open menu"} className="rounded p-1 text-ui-fg-subtle hover:bg-ui-bg-base-hover" onClick={() => setRail(!railOpen)}><SidebarLeft /></button>
          </div>
          <nav className="flex flex-1 flex-col gap-1 px-2">
            {items.map((r) => (
              <Link key={r.href} href={r.href} title={r.label}
                className={cx("flex items-center gap-3 rounded-md px-2 py-2 text-sm", r.on ? "bg-ui-bg-base-pressed font-medium" : "text-ui-fg-subtle hover:bg-ui-bg-base-hover")}>
                <r.icon className="shrink-0" />{railOpen && r.label}
              </Link>
            ))}
          </nav>
          <div className="border-t border-ui-border-base p-2">
            {railOpen && <div className="truncate px-2 pb-1 text-xs text-ui-fg-muted">{account.email}</div>}
            <button title="Sign out" className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-sm text-ui-fg-subtle hover:bg-ui-bg-base-hover"
              onClick={() => { setToken(null); router.replace("/login"); }}>
              <ArrowRightOnRectangle className="shrink-0" />{railOpen && "Sign out"}
            </button>
          </div>
        </aside>

        {nav && (childOpen ? (
          <aside className="hidden w-56 shrink-0 flex-col overflow-y-auto border-r border-ui-border-base bg-ui-bg-base md:flex">
            <div className="flex h-14 items-center justify-between px-3">
              <Link href={nav.back.href} className="flex items-center gap-1.5 text-sm text-ui-fg-subtle hover:text-ui-fg-base"><ArrowLeft />{nav.back.label}</Link>
              <button aria-label="Fold menu" className="rounded p-1 text-ui-fg-subtle hover:bg-ui-bg-base-hover" onClick={() => setChild(false)}><SidebarLeft /></button>
            </div>
            <nav className="flex flex-col gap-0.5 px-2 pb-4">
              {nav.groups.map((g, gi) => (
                <div key={gi} className="mb-2">
                  {g.label && <div className="px-2 pb-1 pt-2 text-xs text-ui-fg-muted">{g.label}</div>}
                  {g.items.map((i) => (
                    <Link key={i.href} href={i.href} className={cx("flex items-center gap-2 rounded-md px-2 py-1.5 text-sm", i.on(path) ? "bg-ui-bg-base-pressed font-medium" : "text-ui-fg-subtle hover:bg-ui-bg-base-hover")}>{i.icon && <i.icon className="shrink-0" />}{i.label}</Link>
                  ))}
                </div>
              ))}
            </nav>
          </aside>
        ) : (
          <aside className="hidden w-14 shrink-0 flex-col items-center gap-1 border-r border-ui-border-base bg-ui-bg-base md:flex">
            <div className="flex h-14 items-center"><button aria-label="Open menu" title="Open menu" className="rounded p-1 text-ui-fg-subtle hover:bg-ui-bg-base-hover" onClick={() => setChild(true)}><SidebarLeft className="rotate-180" /></button></div>
            {nav.groups.flatMap((g) => g.items).filter((i) => i.icon).map((i) => (
              <Link key={i.href} href={i.href} title={i.label} aria-label={i.label}
                className={cx("flex h-9 w-9 items-center justify-center rounded-md", i.on(path) ? "bg-ui-bg-base-pressed text-ui-fg-base" : "text-ui-fg-subtle hover:bg-ui-bg-base-hover")}>{i.icon && <i.icon />}</Link>
            ))}
          </aside>
        ))}

        <main className={cx("min-w-0 flex-1", bare ? "overflow-hidden" : "overflow-y-auto")}>
          {bare ? children : <div className="mx-auto max-w-6xl p-6">{children}</div>}
        </main>
      </div>
      {!inStore && <Toaster />}
    </Ctx.Provider>
  );
}
