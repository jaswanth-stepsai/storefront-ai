import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

const esc = (s: string) => s.replace(/[<>&"']/g, "");
// Placeholder product art: a tinted gradient with the product name.
export function GET(req: MedusaRequest, res: MedusaResponse) {
  const h = Math.max(0, Math.min(360, Number(req.query.h) || 200)), t = esc(String(req.query.t || ""));
  res.setHeader("content-type", "image/svg+xml");
  res.setHeader("cache-control", "public, max-age=86400");
  res.send(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h} 70% 82%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360} 60% 62%)"/></linearGradient></defs><rect width="800" height="800" fill="url(#g)"/><circle cx="620" cy="190" r="150" fill="hsl(${h} 80% 92%)" opacity=".55"/><text x="50%" y="52%" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="46" font-weight="700" fill="hsl(${h} 45% 22%)">${t}</text></svg>`);
}
