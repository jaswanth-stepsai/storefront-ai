import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ensurePlatform, pool, q } from "../platform/db";
import { schemaOf } from "./context";
import { ensureNoneRole } from "./clone";
import { enableStrictTenancy } from "./pg-hook";

// Providers Medusa registered in the template at boot (payment, email) are copied into stores made before them.
async function syncProviders() {
  for (const s of await q("SELECT slug FROM stores WHERE status='active'")) {
    const sc = `"${schemaOf(s.slug)}"`;
    await pool.query(`INSERT INTO ${sc}.payment_provider SELECT * FROM public.payment_provider ON CONFLICT DO NOTHING`);
    await pool.query(`INSERT INTO ${sc}.fulfillment_provider SELECT * FROM public.fulfillment_provider ON CONFLICT DO NOTHING`);
    await pool.query(`INSERT INTO ${sc}.notification_provider SELECT * FROM public.notification_provider ON CONFLICT DO NOTHING`);
  }
}

// First request means boot is over: from now on, work without a store in context can read nothing.
let ready: Promise<void> | undefined;
export async function bootDone(_req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  try {
    ready ??= (async () => { await ensurePlatform(); await ensureNoneRole(); await syncProviders(); enableStrictTenancy(); })();
    await ready;
    next();
  } catch (e) { ready = undefined; next(e); }
}
