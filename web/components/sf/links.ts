import type { Collection } from "@/lib/medusa";

// Spec links: "/products", "/pages/about", "collection:<name>", or a full URL.
export function resolveHref(base: string, href: string, collections: Collection[]) {
  if (/^(https?:|mailto:|tel:|#)/.test(href)) return href;
  if (href.startsWith("collection:")) {
    const name = href.slice(11).trim().toLowerCase();
    const c = collections.find((x) => x.title.toLowerCase() === name);
    return c ? `${base}/collections/${c.handle}` : `${base}/collections`;
  }
  return base + (href.startsWith("/") ? href : `/${href}`);
}
