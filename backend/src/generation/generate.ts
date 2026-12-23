import { llmJson, newSession, type Msg } from "./llm";
import { PRESETS, presetById } from "./catalog";
import { DESIGN_GUIDE, PAGES_GUIDE, STYLE_GUIDE, applyPreset, normalizeProducts, normalizeSpec, shuffle, type ProductInput, type Spec } from "./spec";

const RULES = `Rules:
- Reply with ONE JSON object only, no prose outside it.
- Write specific, believable copy for this exact business. No lorem ipsum, no emoji, no placeholder brand names like "Brand".
- Keep text readable against every background.
- Prices are plain USD numbers.`;

const SYSTEM = `You are the design engine of a store builder. A merchant describes a business; you design a complete, realistic online store for it as JSON.\n${RULES}`;

export type Generated = { message: string; spec: Spec; products: ProductInput[]; collections: string[] };

async function ask<T>(messages: Msg[], session: string, parse: (raw: Record<string, unknown>) => T): Promise<T> {
  let lastError = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    const msgs: Msg[] = lastError ? [...messages, { role: "user", content: `Your previous reply was invalid: ${lastError}. Reply again with the corrected JSON object only.` }] : messages;
    try {
      return parse((await llmJson(msgs, session)) as Record<string, unknown>);
    } catch (e) {
      lastError = (e as Error).message;
      if (/AI service returned/.test(lastError)) throw e;
    }
  }
  throw new Error("The AI could not produce a valid design. Please try again or rephrase.");
}

const names = (raw: unknown) => (Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string" && !!x.trim()).slice(0, 6) : []);

// The model writes the words and picks an art direction; layouts are drawn from the catalog so no two stores match.
export function composeDesign(raw: unknown, offered: typeof PRESETS): Spec {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const preset = presetById(o.theme?.preset) ?? offered[0];
  const { preset: _, ...own } = o.theme ?? {};
  const spec = shuffle(applyPreset(normalizeSpec({ ...o, theme: preset.theme }), preset.id), "all");
  // the merchant's brand colors win over the art direction's
  return normalizeSpec({ ...spec, theme: { ...spec.theme, ...Object.fromEntries(Object.entries(own).filter(([k, v]) => ["primary", "accent", "background", "text"].includes(k) && /^#[0-9a-f]{6}$/i.test(String(v)))) } });
}

const offer = () => [...PRESETS].sort(() => Math.random() - 0.5).slice(0, 4);

export async function generateStore(brief: string): Promise<Generated> {
  const session = newSession();
  const offered = offer();
  const directions = `Choose one art direction for theme.preset: ${offered.map((p) => `"${p.id}" (${p.mood}; primary ${p.theme.primary}, background ${p.theme.background})`).join(", ")}.`;
  const design = ask(
    [{ role: "system", content: `${SYSTEM}\n${DESIGN_GUIDE}\n${directions}` }, { role: "user", content: `Merchant brief: ${brief}` }],
    session,
    (raw) => ({
      message: typeof raw.message === "string" ? raw.message : "Your store is ready.",
      spec: composeDesign(raw.spec, offered),
      products: normalizeProducts(raw.products),
      collections: names(raw.collections),
    }),
  );
  // Content pages are written in parallel; if this fails the store simply starts without extra pages.
  const pages = ask(
    [{ role: "system", content: `${SYSTEM}\n${PAGES_GUIDE}` }, { role: "user", content: `Merchant brief: ${brief}` }],
    session,
    (raw) => { if (!Array.isArray(raw.pages)) throw new Error("no pages"); return raw.pages; },
  ).catch(() => null);
  const [d, p] = await Promise.all([design, pages]);
  if (p) d.spec = shuffle(normalizeSpec({ ...d.spec, pages: p }), "all");
  // the two calls run side by side, so the menu may name a page that was never written
  const written = new Set(d.spec.pages.map((x) => `/pages/${x.slug}`));
  const real = (l: { href: string }) => !l.href.startsWith("/pages/") || written.has(l.href);
  d.spec.nav = d.spec.nav.filter(real);
  d.spec.footer.columns = d.spec.footer.columns.map((c) => ({ ...c, links: c.links.filter(real) }));
  return d;
}

export function editStore(spec: Spec, history: { role: string; content: string }[], request: string, session: string): Promise<Generated> {
  const past = history.slice(-8).map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.content }) as Msg);
  return ask(
    [
      { role: "system", content: `${SYSTEM}\nYou are editing an existing store. The spec format is:\n${DESIGN_GUIDE}\n${STYLE_GUIDE}\nPage format: {"slug","title","sections":[...]} in spec.pages. Keep every section "id".` },
      { role: "user", content: `Current store spec:\n${JSON.stringify(spec)}` },
      ...past,
      {
        role: "user",
        content: `Merchant request: ${request}\n\nReturn {"message": short friendly summary of what you changed, "spec": the FULL updated spec including "layout", "styles", "labels" and "pages" (keep everything the merchant did not ask to change), "products": [] (only NEW products to add, if asked), "collections": [] (only NEW collection names, if asked)}.`,
      },
    ],
    session,
    (raw) => ({
      message: typeof raw.message === "string" ? raw.message : "Done.",
      spec: normalizeSpec(raw.spec, spec),
      products: normalizeProducts(raw.products),
      collections: names(raw.collections),
    }),
  );
}
