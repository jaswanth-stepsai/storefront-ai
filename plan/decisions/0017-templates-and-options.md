# 0017 Templates, options and AI for one part

Date: 2026-12-23. Status: accepted. Builds on 0015 and 0016.

- A **template** is a kind of business: a style plus the home page sections in order, each with a layout and tone. The AI is offered the templates that match the brief; words come from the AI, looks from the template.
- Applying a template never deletes: sections it does not use are hidden, and the merchant's words move into the new layouts.
- Small switches per component live in `spec.options`, only when they differ from the default, and reach the page as one `data-o` attribute. Settings every section has (space, width, edge, pattern, movement) are listed once in `SECTION_OPTIONS`.
- The catalog holds the starting content of every section type, so the AI, the templates and the editor begin from the same place.
- `POST /platform/storefronts/:slug/write` lets the AI change one section, add one, or write a page. It cannot touch anything else in the design.
