import type { Collection } from "@/lib/medusa";
import type { Spec } from "@/lib/spec";

// Spec links: "/products", "/pages/about", "collection:<name>", or a full URL. Null means the page no longer exists.
export function resolveHref(base: string, href: string, collections: Collection[], pages: Spec["pages"]): string | null {
  if (/^(https?:|mailto:|tel:|#)/.test(href)) return href;
  if (href.startsWith("collection:")) {
    const name = href.slice(11).trim().toLowerCase();
    const c = collections.find((x) => x.title.toLowerCase() === name);
    return c ? `${base}/collections/${c.handle}` : `${base}/collections`;
  }
  const path = href.startsWith("/") ? href : `/${href}`;
  const page = path.match(/^\/pages\/([^/?#]+)/);
  if (page && !pages.some((p) => p.slug === page[1])) return null;
  return path === "/" ? base : base + path;
}
