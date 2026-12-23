// Development defaults are only for a demo on this computer. Anywhere else the server refuses to start with them.
export const isLocal = (url = process.env.PUBLIC_API_URL) => !url || /^https?:\/\/(localhost|127\.0\.0\.1|[a-z0-9-]+\.localhost)(:\d+)?(\/|$)/.test(url);

const NAMES = ["JWT_SECRET", "COOKIE_SECRET", "ACCOUNT_JWT_SECRET"] as const;
export function weakSecrets(env: Record<string, string | undefined>) {
  if (isLocal(env.PUBLIC_API_URL)) return [];
  const bad: string[] = NAMES.filter((n) => (env[n] ?? "").length < 32 || env[n]!.startsWith("change-me"));
  // one leaked secret must not open the others
  if (!bad.length && new Set(NAMES.map((n) => env[n])).size < NAMES.length) return [...NAMES];
  return bad;
}
export function checkSecrets(env = process.env) {
  const bad = weakSecrets(env);
  if (bad.length) throw new Error(`Set ${bad.join(", ")} to different random values of at least 32 characters (for example: openssl rand -hex 32).`);
}

// Who becomes platform staff at signup: the address in PLATFORM_ADMIN_EMAIL, or the first account of a local demo.
export const becomesStaff = (email: string, first: boolean, env: Record<string, string | undefined> = process.env) =>
  env.PLATFORM_ADMIN_EMAIL ? email === env.PLATFORM_ADMIN_EMAIL.trim().toLowerCase() : first && isLocal(env.PUBLIC_API_URL);
