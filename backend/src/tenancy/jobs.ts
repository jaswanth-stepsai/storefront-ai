import { q } from "../platform/db";
import { runWithTenant } from "./context";

// Scheduled jobs and other background work have no store. This runs the work once per active store, one after another,
// each inside that store's context, so a failing store never stops the others.
export async function forEachStore(work: (slug: string) => Promise<void>, log: (m: string) => void = console.error) {
  for (const { slug } of await q<{ slug: string }>("SELECT slug FROM stores WHERE status='active'")) {
    try { await runWithTenant(slug, () => work(slug)); } catch (e) { log(`[${slug}] job failed: ${(e as Error).message}`); }
  }
}
