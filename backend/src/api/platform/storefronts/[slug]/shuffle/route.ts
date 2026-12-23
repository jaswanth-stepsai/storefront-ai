import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { accountOf } from "../../../../../platform/auth";
import { saveDraft, storefrontFor, workingSpec } from "../../../../../platform/storefronts";
import { applyPreset, shuffle } from "../../../../../generation/spec";

// New look without the AI: {preset, layouts?} applies a ready-made style, {what} draws random layouts ("all", a component or a section id).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const f = await storefrontFor(accountOf(req), req.params.slug);
  if (!f) return res.status(404).json({ message: "Storefront not found.", friendly: true });
  const { preset, what, layouts } = (req.body || {}) as { preset?: string; what?: string; layouts?: boolean };
  const current = workingSpec(f);
  const next = preset ? applyPreset(current, preset, !!layouts) : shuffle(current, what || "all");
  await saveDraft(f.id, next, preset ? "New style" : "Shuffled layouts");
  res.json({ spec: next });
}
