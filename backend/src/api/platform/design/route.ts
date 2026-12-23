import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { FONTS, FONT_PAIRS, LANGUAGES, LAYOUTS, OPTIONS, PALETTES, PRESETS, SCALES, SECTIONS, SECTION_OPTIONS, STYLE_TARGETS, TEMPLATES, TONES, VOICES } from "../../../generation/catalog";
import { LABELS, starts } from "../../../generation/spec";

// Everything the editor can offer.
export function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.json({
    layouts: LAYOUTS, sections: SECTIONS, starts: starts(), presets: PRESETS.map(({ id, label, theme }) => ({ id, label, theme })), fonts: FONTS, scales: SCALES, tones: TONES, targets: STYLE_TARGETS, labels: LABELS,
    options: OPTIONS, sectionOptions: SECTION_OPTIONS, palettes: PALETTES, fontPairs: FONT_PAIRS, voices: VOICES, languages: LANGUAGES,
    templates: TEMPLATES.map(({ id, label, preset, home }) => ({ id, label, preset, home })),
  });
}
