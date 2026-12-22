// Puts every Admin, Store and auth request inside its store's context at the very top of the HTTP server,
// before Medusa's own middlewares run (they already query the database, e.g. to check the publishable key).
import http from "node:http";
import jwt from "jsonwebtoken";
import { keepTenantOnEvents, runWithTenant, SLUG_RE } from "./context";
import { storeActive } from "./registry";
import { applyCors } from "../platform/cors";

const MEDUSA_ROUTES = /^\/(admin|store|auth|hooks)(\/|$)/;
const fail = (res: http.ServerResponse, status: number, message: string) => {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ message }));
};

const emit = http.Server.prototype.emit;
http.Server.prototype.emit = function (this: http.Server, ev: string, ...args: unknown[]) {
  if (ev !== "request") return emit.call(this, ev, ...args);
  const [req, res] = args as [http.IncomingMessage, http.ServerResponse];
  if (applyCors(req, res)) return true;
  if (req.method === "OPTIONS" || !MEDUSA_ROUTES.test((req.url || "").split("?")[0])) return emit.call(this, ev, ...args);

  // payment webhooks come from the provider, not a browser: the store is in the address (?store=)
  const slug = String(req.headers["x-store"] || new URL(req.url || "/", "http://x").searchParams.get("store") || "");
  if (!SLUG_RE.test(slug)) { fail(res, 404, "Store not found"); return true; }
  const bearer = String(req.headers.authorization || "").replace(/^Bearer /i, "");
  const claim = bearer ? (jwt.decode(bearer) as { store?: string } | null)?.store : undefined;
  if (claim && claim !== slug) { fail(res, 401, "Unauthorized"); return true; } // a store's token only works for that store

  storeActive(slug).then(
    (ok) => {
      if (!ok) return fail(res, 404, "Store not found");
      runWithTenant(slug, () => { keepTenantOnEvents(req); emit.call(this, ev, ...args); });
    },
    () => fail(res, 503, "Please try again in a moment."),
  );
  return true;
} as typeof http.Server.prototype.emit;
