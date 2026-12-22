import { MedusaError } from "@medusajs/framework/utils";
import { currentTenant } from "../tenancy/context";
import { getConfig } from "../platform/providers";

// Shared by the three routing providers: which store is asking, and what that store has connected.
export async function storeConfig(kind: string, what: string) {
  const t = currentTenant();
  if (!t) throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "No store selected.");
  return { slug: t.slug, cfg: await getConfig(t.slug, kind), what };
}
export const notSetUp = (what: string) => new MedusaError(MedusaError.Types.NOT_ALLOWED, `${what} isn't set up for this store yet.`);

// Forward each named method to the instance built for the current store.
export function forward(cls: { prototype: any }, names: string[], inner: (self: any) => Promise<any>) {
  for (const n of names) cls.prototype[n] = async function (this: any, ...a: unknown[]) { return (await inner(this))[n](...a); };
}

// The email library keeps its key in a global, so one send at a time.
let tail: Promise<unknown> = Promise.resolve();
export const oneAtATime = <T>(fn: () => Promise<T>): Promise<T> => { const r = tail.then(fn, fn); tail = r.catch(() => {}); return r; };
