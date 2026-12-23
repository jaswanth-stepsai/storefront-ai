# 0016 Drafts, publishing and the builder layout

Date: 2026-12-23. Status: accepted. Builds on 0015.

- `storefronts.spec` is what shoppers see; `storefronts.draft` holds unpublished changes. Every editor, AI chat and shuffle write goes to the draft. Publish copies it over.
- Preview is `/s/<slug>~<preview_key>`, unindexed.
- Versions are `auto`, `saved` (named by the merchant) or `published`. Using one loads it into the draft.
- Exception: products the AI adds go to the store at once; they are store data, not design.
- The builder is full screen, laid out like a design tool: layers, canvas, properties, with resizable panels. Content has its own mode (CMS). Layouts are picked from drawings.
- A ready-made style changes colors, fonts and shape only; layouts change when the merchant asks.
