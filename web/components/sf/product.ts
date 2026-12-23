import type { Product } from "@/lib/medusa";
import { money } from "./format";

export const priceOf = (p: Product) => `${p.variants.length > 1 ? "From " : ""}${money(p.price, p.currency)}`;
export const isNew = (p: Product) => !p.soldOut && Date.now() - Date.parse(p.created) < 30 * 864e5;
// a product as layouts made on request see it
export const productBag = (p: Product, words: Record<string, string>, href?: string) => ({
  id: p.id, title: p.title, price: priceOf(p), description: p.description, image: p.thumbnail, image2: p.images[1], collection: p.collection?.title, badge: p.soldOut ? words.soldOut : isNew(p) ? words.newBadge : "", href,
});
