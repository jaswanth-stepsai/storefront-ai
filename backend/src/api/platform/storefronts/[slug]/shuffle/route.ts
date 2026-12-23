import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { accountOf } from "../../../../../platform/auth";
import { saveDraft, storefrontFor, workingSpec } from "../../../../../platform/storefronts";
import { applyPreset, applyTemplate, shuffle } from "../../../../../generation/spec";

// New look without the AI: {template} rebuilds the home page, {preset, layouts?} applies a ready-made style, {what} draws random layouts ("all", a component or a section id).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  const { template, preset, what, layouts } = (req.body || {}) as { template?: string; preset?: string; what?: string; layouts?: boolean };
  const current = workingSpec(f);
  const next = template ? applyTemplate(current, template) : preset ? applyPreset(current, preset, !!layouts) : shuffle(current, what || "all");
  await saveDraft(f.id, next, template ? "New template" : preset ? "New style" : "Shuffled layouts");
  res.json({ spec: next });
}
