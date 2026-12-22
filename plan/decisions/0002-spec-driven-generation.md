# Spec-driven generation, no freeform code

Status: accepted · Date: 2026-12-22

## Decision
The LLM returns a JSON store spec (theme tokens, section list, copy, product bindings) validated with Zod. A fixed component library renders it. Chat edits return the FULL updated spec (simpler and easier to validate than patches); each change is a saved version (undo). Invalid sections are dropped and bad colors fall back to defaults; the model is retried up to 3 times if nothing usable is left. Customization comes from the spec and templates.

## Consequences
Safe and undoable; limited to what sections/templates support. Freeform code is backlog.
