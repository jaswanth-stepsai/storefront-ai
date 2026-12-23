import { loadCollections, loadStoreOrNull } from "@/lib/ctx";
import { productLinks } from "@/lib/medusa";

// A route file only because Next's sitemap.ts is not told which storefront it is for.
const xml = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = slug.includes("~") ? null : await loadStoreOrNull(slug);
  if (!store) return new Response("Not found", { status: 404 });
  const [collections, products] = await Promise.all([loadCollections(slug), productLinks(store)]);
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const base = `${req.headers.get("x-forwarded-proto") ?? "http"}://${host}/s/${slug}`;
  const urls: [string, string?][] = [
    [""], ["/products"], ["/collections"], ...store.spec.pages.map((p): [string] => [`/pages/${p.slug}`]),
    ...collections.map((c): [string] => [`/collections/${c.handle}`]), ...products.map((p): [string, string] => [`/p/${p.handle}`, p.updated_at]),
  ];
  // shortcut: one file holds at most 50,000 addresses, split it when a store has more
  const body = urls.slice(0, 50_000).map(([path, at]) => `<url><loc>${xml(base + path)}</loc>${at ? `<lastmod>${at}</lastmod>` : ""}</url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`, { headers: { "content-type": "application/xml" } });
}
