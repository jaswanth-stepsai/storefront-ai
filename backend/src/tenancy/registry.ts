import { q1 } from "../platform/db";

const known = new Map<string, number>();
export async function storeActive(slug: string) {
  const hit = known.get(slug);
  if (hit && hit > Date.now()) return true;
  const row = await q1("SELECT 1 FROM stores WHERE slug=$1 AND status='active'", [slug]);
  if (row) known.set(slug, Date.now() + 10_000);
  return !!row;
}
export const forgetStore = (slug: string) => known.delete(slug);
