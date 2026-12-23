import { llmJson, newSession, type Msg } from "./llm";
import { LANGUAGES, PRESETS, VOICES, presetById, suggestTemplates, templateById, type Template } from "./catalog";
import { DESIGN_GUIDE, LABELS, PAGES_GUIDE, SECTION_GUIDE, STYLE_GUIDE, applyPreset, normalizeProducts, normalizeSpec, shuffle, type ProductInput, type Section, type Spec } from "./spec";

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

export type Wishes = { template?: string; preset?: string; voice?: string; language?: string };

// The model writes the words and picks a template; layouts are drawn from the catalog so no two stores match.
export function composeDesign(raw: unknown, offered: Template[], forced?: string): Spec {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const tpl = offered.find((x) => x.id === o.template) ?? offered[0];
  const preset = presetById(forced) ?? presetById(tpl.preset) ?? PRESETS[0];
  const spec = shuffle(applyPreset(normalizeSpec({ ...o, theme: preset.theme }), preset.id), "all");
  // the template's own layouts and colors lead; anything the model added keeps its drawn layout
  const slots = [...tpl.home];
  const sections = spec.sections.map((s) => { const i = slots.findIndex((x) => x.type === s.type); return i < 0 ? s : { ...s, ...slots.splice(i, 1)[0] }; });
  // the merchant's brand colors win over the art direction's
  const own = Object.fromEntries(Object.entries(o.theme ?? {}).filter(([k, v]) => ["primary", "accent", "background", "text"].includes(k) && /^#[0-9a-f]{6}$/i.test(String(v))));
  return normalizeSpec({ ...spec, sections, theme: { ...spec.theme, ...own } });
}

function wishesText({ voice, language }: Wishes) {
  const lang = LANGUAGES.find((l) => l[0] === language && l[0] !== "en");
  return `${VOICES.includes(voice as never) ? `\nTone of voice: ${voice}.` : ""}${lang ? `\nWrite every word a shopper sees in ${lang[1]}, including product names, menu links and page titles. Keep JSON keys, ids, slugs and link values in English.` : ""}`;
}

export async function generateStore(brief: string, wishes: Wishes = {}): Promise<Generated> {
  const session = newSession();
  const chosen = templateById(wishes.template);
  const offered = chosen ? [chosen] : suggestTemplates(brief);
  const forced = presetById(wishes.preset);
  const look = (x: Template) => { const p = forced ?? presetById(x.preset)!; return `${p.mood}; primary ${p.theme.primary}, background ${p.theme.background}`; };
  const directions = `${chosen ? "Use this template" : "Choose the template that fits this business best"} for spec.template:\n${offered.map((x) => `- "${x.id}" (${x.label}: ${look(x)}). Home page order: ${x.home.map((h) => h.type).join(", ")}`).join("\n")}${wishesText(wishes)}`;
  const foreign = LANGUAGES.some((l) => l[0] === wishes.language && l[0] !== "en");
  const words = foreign ? `\nAlso return spec.labels with these fixed words translated: ${JSON.stringify(LABELS)}` : "";
  const design = ask(
    [{ role: "system", content: `${SYSTEM}\n${DESIGN_GUIDE}\n${directions}${words}` }, { role: "user", content: `Merchant brief: ${brief}` }],
    session,
    (raw) => ({
      message: typeof raw.message === "string" ? raw.message : "Your store is ready.",
      spec: composeDesign({ ...(raw.spec as object), site: { lang: wishes.language } }, offered, forced?.id),
      products: normalizeProducts(raw.products),
      collections: names(raw.collections),
    }),
  );
  // Content pages are written in parallel; if this fails the store simply starts without extra pages.
  const pages = ask(
    [{ role: "system", content: `${SYSTEM}\n${PAGES_GUIDE}${chosen ? `\nPages this kind of business usually has: ${chosen.pages.join(", ")}.` : ""}${wishesText(wishes)}` }, { role: "user", content: `Merchant brief: ${brief}` }],
    session,
    (raw) => { if (!Array.isArray(raw.pages)) throw new Error("no pages"); return raw.pages; },
  ).catch(() => null);
  const [d, p] = await Promise.all([design, pages]);
  // only the pages get drawn layouts here: the home page already has its template's
  if (p) d.spec = { ...d.spec, pages: shuffle(normalizeSpec({ ...d.spec, pages: p }), "all").pages };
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

// ---------- one part at a time: quicker than editing the whole design, and nothing else can change ----------
const about = (spec: Spec) => `Store: ${spec.name}. ${spec.tagline}\nHome page: ${spec.sections.map((s) => `${s.type}${"title" in s && s.title ? ` "${s.title}"` : ""}`).join(", ")}.\nPages: ${spec.pages.map((p) => p.slug).join(", ") || "none"}.`;
const writer = (spec: Spec) => `${SYSTEM}\nYou are working on one part of an existing store.\n${SECTION_GUIDE}\n${about(spec)}${wishesText({ language: spec.site.lang })}`;
// runs one section through the same checks as a whole design
const cleanSection = (raw: unknown): Section => normalizeSpec({ sections: [raw] }).sections[0];
const said = (raw: Record<string, unknown>, fallback: string) => (typeof raw.message === "string" && raw.message.trim() ? raw.message : fallback);

export function writeSection(spec: Spec, request: string, current?: Section) {
  const task = current
    ? `Current section:\n${JSON.stringify(current)}\n\nMerchant request: ${request}\n\nReturn {"message": short friendly summary, "section": the FULL updated section}. Keep whatever the merchant did not ask to change, including pictures and links.`
    : `Merchant request for a new section: ${request}\n\nReturn {"message": short friendly summary, "section": one section of the type that fits best}.`;
  return ask([{ role: "system", content: writer(spec) }, { role: "user", content: task }], newSession(), (raw) => {
    const s = cleanSection(current ? { ...current, ...(raw.section as object) } : raw.section);
    return { message: said(raw, "Done."), section: current ? { ...s, id: current.id } : s };
  });
}

export function writePage(spec: Spec, request: string) {
  const task = `Merchant request for a new page: ${request}\n\nReturn {"message": short friendly summary, "page": {"slug": short English slug,"title","description": one sentence for search engines,"sections": 2 to 6 sections}}.`;
  return ask([{ role: "system", content: writer(spec) }, { role: "user", content: task }], newSession(), (raw) => {
    const page = normalizeSpec({ sections: [{ type: "divider" }], pages: [raw.page] }).pages[0];
    if (!page?.sections.length) throw new Error("the page had no valid sections or slug");
    return { message: said(raw, "Your page is ready."), page };
  });
}
