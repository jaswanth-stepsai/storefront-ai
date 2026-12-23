import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { accountOf } from "../../../../../platform/auth";
import { storefrontFor } from "../../../../../platform/storefronts";
import { addMedia, dropUnusedMedia, imageType } from "../../../../../platform/media";

// Images for the storefront's own content (logo, banners, gallery). Product images belong to the store.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  const bytes = Buffer.from(String((req.body as { data?: string })?.data ?? ""), "base64");
  const mime = imageType(bytes);
  if (!mime || bytes.length > 2 * 1024 * 1024) return res.status(400).json({ message: "Use a PNG, JPG, WebP or GIF image under 2 MB.", friendly: true });
  const url = await addMedia(f.id, mime, bytes);
  res.json({ url });
  dropUnusedMedia(f.id).catch((e) => console.error("media cleanup failed", e));
}
