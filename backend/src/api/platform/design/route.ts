import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { FONTS, LAYOUTS, PRESETS, SCALES, SECTIONS, STYLE_TARGETS, TONES } from "../../../generation/catalog";
import { LABELS } from "../../../generation/spec";

// Everything the editor can offer.
export function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.json({ layouts: LAYOUTS, sections: SECTIONS, presets: PRESETS.map(({ id, label, theme }) => ({ id, label, theme })), fonts: FONTS, scales: SCALES, tones: TONES, targets: STYLE_TARGETS, labels: LABELS });
}
