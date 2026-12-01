# AGENTS.md — `@llvkagami/icons`

## Repository Language Rule

**English is the only language allowed in this repository.** All source code, comments, documentation, icon metadata and review notes (`icons/*.json`), agent skills, and git commit messages must be written in clear, idiomatic English.

## Overview

This repository maintains the standalone `@llvkagami/icons` package (native DOM bindings, React components, and on-demand dynamic icon loaders with zero runtime dependencies) alongside the Astro documentation and review site in `site/`.

## Drawing and Reviewing Icons

Before adding, modifying, self-checking, or reviewing any icon in `icons/`, read and follow [.agents/skills/draw-icon/SKILL.md](.agents/skills/draw-icon/SKILL.md).

**Treat the drawing skill as a living specification and actively encourage discussion.** Whenever the user introduces a new aesthetic rule, uncovers an underlying geometric pattern, or runs into a case where an existing rule breaks down or feels awkward in practice, surface the trade-off, discuss it openly with the user, and update `.agents/skills/draw-icon/SKILL.md` once aligned rather than following a failing rule blindly.

Key conventions:
- **No permanent name-stability guarantee**: Even in stable releases, this repository never guarantees that icon names will not be renamed. Prefer clean, consistent renames over keeping legacy aliases or preserving awkward historical names.
- `icons/<name>.svg` and `icons/<name>.json` are the single source of truth.
- Both `experimental` and `stable` icons are exported identically as `XxxIcon` across all package entries; `status` is used only for filtering and review in the Astro site.
- Per-icon human review feedback (approved details, rejected details, and design keywords) is recorded in English under the optional `notes` field of `icons/<name>.json`.
- After editing anything in `icons/`, run `pnpm build && pnpm typecheck && pnpm test`. Never edit generated files in `src/nodes/`, `src/icons/`, `src/react/icons/`, or `src/dynamic/imports.ts`.

## Common Commands

```bash
pnpm build          # Validate icons/, generate modules, and compile dist/
pnpm typecheck      # Verify generated files are in sync and run tsc --noEmit
pnpm test           # Run Vitest unit tests
pnpm site:dev       # Start local Astro review site (http://127.0.0.1:4322)
pnpm site:build     # Build static Astro documentation site
```
