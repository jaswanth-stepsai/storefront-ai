import type { IncomingMessage, ServerResponse } from "node:http";

// One CORS policy for every route (ours and Medusa's), applied at the HTTP server before any routing, so preflight
// requests never reach authentication or the publishable key check. Tokens travel as bearer headers, so no cookies are involved.
// Set PLATFORM_CORS to a comma-separated list of origins to restrict it.
const ORIGINS = (process.env.PLATFORM_CORS || "*").split(",").map((s) => s.trim());

// Returns true when the request was a preflight and has been answered.
export function applyCors(req: IncomingMessage, res: ServerResponse): boolean {
  const origin = req.headers.origin;
  if (origin && (ORIGINS.includes("*") || ORIGINS.includes(origin))) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Expose-Headers", "x-request-id");
    if (req.method === "OPTIONS") {
      res.setHeader("Access-Control-Allow-Headers", String(req.headers["access-control-request-headers"] || "content-type, authorization, x-store, x-publishable-api-key"));
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
      res.setHeader("Access-Control-Max-Age", "600");
      res.statusCode = 204;
      res.end();
      return true;
    }
  }
  return false;
}
