// The child sidebar exists only inside an open store or storefront. Top-level pages have the main menu alone.
import type { ComponentType } from "react";
import { CogSixTooth, Envelope, PencilSquare, Window } from "@medusajs/icons";
type Item = { href: string; label: string; on: (p: string) => boolean; icon?: ComponentType<{ className?: string }> };
export type Nav = { title: string; back: { href: string; label: string }; groups: { label?: string; items: Item[] }[] };

const is = (href: string, exact = false) => (p: string) => (exact ? p === href : p === href || p.startsWith(href + "/"));

export function childNav(path: string): Nav | null {
  let m: RegExpMatchArray | null;
  m = path.match(/^\/storefronts\/([^/]+)(\/.*)?$/);
  if (m && m[1] !== "new") {
    const b = `/storefronts/${m[1]}`;
    return {
      title: "Storefront", back: { href: "/storefronts", label: "All storefronts" },
      groups: [{ items: [
        { href: b, label: "Overview", on: is(b, true), icon: Window }, { href: `${b}/design`, label: "Design", on: is(`${b}/design`), icon: PencilSquare },
        { href: `${b}/inbox`, label: "Inbox", on: is(`${b}/inbox`), icon: Envelope }, { href: `${b}/settings`, label: "Settings", on: is(`${b}/settings`), icon: CogSixTooth },
      ] }],
    };
  }
  return null;
}
