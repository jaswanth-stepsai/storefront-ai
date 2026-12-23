# 0015 Design engine: layout catalog, tokens, micro styles, CMS

Status: accepted (2026-12-23). Extends 0002.

- **Layouts** are named variants per component (`backend/src/generation/catalog.ts` is the list). The renderer keeps one markup per component; a variant arranges it (`web/app/s/[slug]/styles/`).
- **Tokens** (colours, fonts, corners, shadow, border, spacing, width) are CSS variables. Sections pick a `tone`; tones swap the paired colours so text stays readable.
- **Micro styles** are `spec.styles[target] = {base, hover, mobile}` with any CSS property. Targets: `component[.part]` or `section:<id>[.part]`. The backend sanitises on write.
- **Readability**: paired colours at compile time, plus a browser check that repaints low-contrast text.
- **Content**: everything that is not commerce data lives in the spec. Pages are optional. Images (logo, banners) are stored by the backend.
- Still no generated code: the LLM and the editor only write spec values.
