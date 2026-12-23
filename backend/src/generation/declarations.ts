// CSS that merchants and the AI may write: single properties with plain values.
export type Decls = Record<string, string>;
export function safeValue(v: unknown): string | null {
  const s = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : "";
  if (!s || s.length > 600 || /[;{}<>\\@]|\/\*|expression\s*\(|javascript:/i.test(s)) return null;
  // pictures: quoted https addresses, or our own uploads on a developer machine
  const rest = s.replace(/url\("(https:\/\/[^"()\s]+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/public\/media\/[a-z0-9_-]+)"\)/gi, "");
  return /url\s*\(|image-set|src\s*\(/i.test(rest) ? null : s;
}
export function decls(raw: unknown): Decls | undefined {
  if (!raw || typeof raw !== "object") return;
  const out: Decls = {};
  for (const [k, v] of Object.entries(raw).slice(0, 60)) {
    const value = safeValue(v);
    if (/^-{0,2}[a-z][a-z0-9-]{1,40}$/.test(k) && k !== "behavior" && value) out[k] = value;
  }
  return Object.keys(out).length ? out : undefined;
}
