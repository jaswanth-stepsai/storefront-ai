import { AsyncLocalStorage } from "node:async_hooks";

// The store a piece of work belongs to. Everything Medusa does for a request runs inside this.
export type Tenant = { slug: string };
const als = new AsyncLocalStorage<Tenant>();

export const SLUG_RE = /^[a-z][a-z0-9_]{1,39}$/;
export const schemaOf = (slug: string) => `store_${slug}`;
export const roleOf = (slug: string) => `st_${slug}`;

export const currentTenant = () => als.getStore();
export const runWithTenant = <T>(slug: string, fn: () => T): T => {
  if (!SLUG_RE.test(slug)) throw new Error("bad store slug");
  return als.run({ slug }, fn);
};

// Events from the request stream (body parsing) fire outside our context; run their listeners inside it.
export function keepTenantOnEvents(emitter: NodeJS.EventEmitter) {
  const run = AsyncLocalStorage.snapshot();
  const on = emitter.on.bind(emitter);
  emitter.on = emitter.addListener = ((ev: string, fn: (...a: unknown[]) => void) => {
    const wrapped = function (this: unknown, ...a: unknown[]) { return run(() => fn.apply(this, a)); };
    (wrapped as unknown as { listener: unknown }).listener = fn;
    return on(ev, wrapped);
  }) as never;
}
