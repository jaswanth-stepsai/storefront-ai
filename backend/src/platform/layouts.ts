import { makeLayout, partOf, type Custom } from "../generation/custom";
import type { Msg } from "../generation/llm";
import { normalizeSpec, type Section, type Spec } from "../generation/spec";
import { newId, q, q1 } from "./db";
import { friendlyAi, saveDraft, storefrontFor, UserError, workingSpec } from "./storefronts";
import type { Account } from "./auth";

// Layouts made on request. While a merchant talks one through, every round is kept as an unsaved row that only the preview
// uses; the design itself does not change. Saving makes it part of the account's layouts, for every storefront it works on.
// A storefront that uses one keeps its own copy, so changing or deleting it here never changes a live site.
const MAX = 200;
const view = (r: any) => ({ id: r.id, part: r.part, name: r.name, data: r.data as Custom, created_at: r.created_at });
export const listLayouts = async (owner: string) => (await q("SELECT * FROM design_layouts WHERE owner_id=$1 AND saved ORDER BY created_at DESC", [owner])).map(view);
export const removeLayout = (owner: string, id: string) => q("DELETE FROM design_layouts WHERE id=$1 AND owner_id=$2", [id, owner]);

// Keeps a round as a new layout, or in place of one saved before. With "use" it also goes into that storefront's draft.
export async function saveLayout(account: Account, o: { id: string; name: string; replace?: string; use?: string }) {
  const owner = account.id;
  const row = await q1("SELECT * FROM design_layouts WHERE id=$1 AND owner_id=$2", [o.id, owner]);
  if (!row) throw new UserError("That layout doesn't exist anymore. Please make it again.", 404);
  const f = o.use ? await storefrontFor(account, o.use) : null;
  if (o.use && (!f || f.id !== row.storefront_id)) throw new UserError("Storefront not found.", 404);
  const name = o.name.trim().slice(0, 40) || row.name, data: Custom = { ...row.data, name };
  let id: string = row.id;
  // a built-in layout as it is needs no copy
  if (data.tree || data.rules.length) {
    if (o.replace) {
      if (!(await q1("UPDATE design_layouts SET name=$3, data=$4 WHERE id=$1 AND owner_id=$2 AND saved AND part=$5 RETURNING id", [o.replace, owner, name, JSON.stringify(data), row.part]))) throw new UserError("The layout you were changing was deleted. Save this one as new.", 404);
      id = o.replace;
    } else {
      if (!row.saved && Number((await q1("SELECT count(*) c FROM design_layouts WHERE owner_id=$1 AND saved", [owner]))?.c) >= MAX) throw new UserError(`You have ${MAX} layouts of your own. Delete one to save another.`);
      await q("UPDATE design_layouts SET name=$3, data=$4, saved=true WHERE id=$1 AND owner_id=$2", [id, owner, name, JSON.stringify(data)]);
    }
  }
  if (f) await saveDraft(f.id, withLayout(workingSpec(f), row.target, id, data), `Layout: ${name}`, f.rev);
  return { id, name };
}

export type Target = { section?: string; part?: string };
const everySection = (spec: Spec) => [...spec.sections, ...spec.pages.flatMap((p) => p.sections)];
// The design with this layout in place.
export function withLayout(spec: Spec, on: Target, id: string, data: Custom): Spec {
  const use = (s: Section) => (s.id === on.section ? { ...s, variant: data.base, mine: id } : s);
  const next = { ...spec, custom: { ...spec.custom, [id]: data } };
  return normalizeSpec(on.section ? { ...next, sections: spec.sections.map(use), pages: spec.pages.map((p) => ({ ...p, sections: p.sections.map(use) })) }
    : { ...next, layout: { ...spec.layout, [on.part!]: data.base }, mine: { ...spec.mine, [on.part!]: id } }, spec);
}
// For the preview: a round that was talked through on this storefront.
export async function tried(storefrontId: string, id: string, spec: Spec): Promise<Spec> {
  const r = await q1("SELECT data, target FROM design_layouts WHERE id=$1 AND storefront_id=$2", [id, storefrontId]);
  return r ? withLayout(spec, r.target, id, r.data) : spec;
}

export type Round = Target & { talk: Msg[]; outline?: string; from?: string };

// One round of the conversation: a layout to look at, or an answer when there is nothing to build.
export async function tryLayout(owner: string, f: any, o: Round) {
  const spec = workingSpec(f);
  const section = o.section ? everySection(spec).find((s) => s.id === o.section) : undefined;
  if (o.section && !section) throw new UserError("That section doesn't exist anymore.", 404);
  const part = section?.type ?? o.part ?? "";
  if (!partOf(part) || (!section && !(part in spec.layout))) throw new UserError("Choose what the layout is for.");
  // the round or saved layout to go on from; a teammate's layout is found in the design that uses it
  const row = o.from ? await q1("SELECT data, part FROM design_layouts WHERE id=$1 AND owner_id=$2", [o.from, owner]) : null;
  const current: Custom | undefined = row?.part === part ? row.data : o.from && spec.custom[o.from]?.of === part ? spec.custom[o.from] : undefined;
  if (o.from && !current) throw new UserError("That version doesn't exist anymore. Please start again.", 404);
  const about = `The store: ${spec.name}. ${spec.tagline}${section ? `\nWhat this section says now: ${JSON.stringify({ ...section, id: undefined, mine: undefined }).slice(0, 2500)}` : ""}`;
  let made;
  try { made = await makeLayout({ of: part, talk: o.talk, outline: o.outline ?? "", current, about }); } catch (e) { throw friendlyAi(e); }
  if (made.how === "answer") return { how: made.how, message: made.message };
  await q("DELETE FROM design_layouts WHERE owner_id=$1 AND NOT saved AND created_at < now() - interval '7 days'", [owner]);
  const id = newId("cl"), target = section ? { section: section.id } : { part };
  await q("INSERT INTO design_layouts (id,owner_id,part,name,request,data,storefront_id,target) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", [id, owner, part, made.custom.name, o.talk.at(-1)!.content, JSON.stringify(made.custom), f.id, JSON.stringify(target)]);
  return { how: made.how, message: made.message, id, name: made.custom.name, base: made.base };
}
