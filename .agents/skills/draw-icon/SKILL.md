---
name: draw-icon
description: Draw, name, refine, visually self-check, and review SVG icons for @llvkagami/icons following the library's workflow, naming conventions, optical geometry, and signature monoline style. Use whenever adding, renaming, modifying, or approving icons in icons/.
---

# Drawing, Naming, and Reviewing Icons (`@llvkagami/icons`)

Read this skill before adding, renaming, or editing any icon under `icons/`. For deep curve mathematics and exact G2 bowl construction, see [references/curve-geometry.md](references/curve-geometry.md) and [scripts/curve-tools.py](scripts/curve-tools.py).

> **Language rule**: All icon metadata, descriptions, tags, review `notes`, documentation, and git commit messages must be written in English.

---

## Part 1: Workflow

`experimental` and `stable` icons are exported identically in code; `status` is used only for filtering in the Astro review site (`Stable` by default; `Experimental` and `All` in Display settings).

1. **Check sibling icons and `notes` first**:
   - Inspect existing files in `icons/` to avoid duplicates or synonym drift.
   - Read related `.svg` and `.json` files — inherit `notes.approved`, avoid `notes.rejected`, and honor `notes.keywords`.
2. **Draft as `experimental`**:
   - Create or edit `icons/<name>.svg` and `icons/<name>.json` (`status`, `categories`, `tags`, `description`, optional `notes: { approved, rejected, keywords }`).
   - `tags` drive search and domain discovery; `notes` is validated by `scripts/build-icons.ts` and omitted from `dist/`.
3. **Validate code and curves**:
   ```bash
   python3 .agents/skills/draw-icon/scripts/curve-tools.py audit icons/<name>.svg
   pnpm build && pnpm typecheck && pnpm test
   ```
   Never hand-edit generated files under `src/nodes/`, `src/icons/`, `src/react/icons/`, or `src/dynamic/imports.ts`.
4. **Mandatory visual self-check (hostile blind-read)**:
   - Ensure the Astro review site is running (`pnpm site:dev`, default `http://127.0.0.1:4322/`).
   - Inspect `http://127.0.0.1:4322/?status=experimental&icon=<name>` (or `?status=all&icon=<name>`) at real 24px/16px size and in the magnified drawer: cover the name and verify 0.1-second blind recognition, verify true 3D projection geometry (e.g. cylinder side walls strictly perpendicular to ellipse major axis), and verify margins, curve flow, and zero clotting. Fix defects before handing off.
5. **Review, promote, and keep this skill lean**:
   - Record human review feedback in `icons/<name>.json` under `notes`.
   - On approval, switch `"status"` to `"stable"` and run `pnpm check:generated`.
   - When review uncovers a general rule, integrate it cleanly into this skill or `references/` rather than appending redundant clauses.

---

## Part 2: Naming Policy and Vocabulary

### Core Rules
- **Lowercase `kebab-case` English only**: Describe what is visibly drawn; keep names concise and put secondary search concepts in `tags`.
- **No permanent name-stability guarantee**: Even in stable releases, prefer clean, consistent renames over keeping legacy aliases or awkward historical names.
- **`-fill` is always final**: Never place `fill` in the middle (`checkmark-circle-fill`, `bell-badge-plus-fill`, `bell-slash-fill`).
- **`-badge-<modifier>` is strictly for detachable corner badges**: Use only when removing the corner symbol and restoring the cutout leaves an intact standalone icon and the modifier is reusable (`bell-badge-dot`, `bell-badge-plus`, `bell-badge-minus`). Never label intrinsic parts (page fold, chimney, sparkles, sound waves, centered emblems) as `badge`.
- **Containers follow the inner symbol**: `<symbol>-<container>` (`checkmark-circle`, `xmark-shield-fill`).
- **Currency signs use `*-sign`**: Name standalone currency glyphs `<currency>-sign` (`dollar-sign`, `euro-sign`, `bitcoin-sign`).
- **Directional arrows**:
  - Diagonals put vertical first: `arrow-up-left`, `arrow-down-right`.
  - Right-angle turns follow travel order `<from>-<to>`: `arrow-turn-down-left`.
  - U-turns spell all three segments `<entry>-<bend>-<exit>` across all 8 orientations: `arrow-uturn-right-up-left`, `arrow-uturn-down-left-up`.
  - Boundary arrows use `arrow-<direction>-to-line`.

### Canonical Vocabulary (One Word per Concept)

| Group | Canonical tokens | Do not use |
|---|---|---|
| Styles & states | `fill`, `slash`, `badge`, `open`, `ring` | `off` (use `slash`) |
| Marks & symbols | `checkmark`, `xmark`, `plus`, `minus`, `dot`, `sign` | `check`, `tick`, `x`, `close`, `cross` |
| Containers | `circle`, `square`, `diamond`, `triangle`, `octagon`, `shield` | — |
| Directions & motion | `up`, `down`, `left`, `right`, `clockwise`, `counterclockwise`, `uturn`, `turn`, `to-line` | `counter-clockwise`, `u-turn` |
| Established subjects | `arrow`, `bell`, `bookmark`, `calendar`, `download`, `file`, `folder`, `home`, `rocket`, `search`, `sparkles`, `table`, `thumbs-up`, `thumbs-down`, `thumbs-up-down`, `upload`, `user`, `users` | `doc` (`file`), `person` (`user`), `house` (`home`) |

---

## Part 3: Style and Visual Specification

### 1. Aesthetic Voice & Five Design Principles

Three qualities define the library's voice:
- **Living, nuanced curvature**: Prefer organic, calligraphic curves over mechanical circles or blunt pestle ends (`thumbs-up`, `dollar-sign`, `sterling-sign`, `bell`). Remember that *nuanced* is not *timid* — calligraphic waves need bold, confident sweeps.
- **Deliberate sharpness amidst curves**: Taut curves meeting crisp outward points, clean right angles, or restrained structural overhangs (`arrow-right`, `home`, `bookmark`, `sparkles`, `rocket`, `shield`).
- **Slender, pared-back poise**: Favor lean, airy silhouettes with generous negative space over squat or boxy forms (`user`, `file-text`, `bell`, `thumbs-up`, `shield`).

Apply that voice under five firm rules:
1. **Identity and instant clarity come first**: Every icon must read unmistakably as itself within 0.1 seconds. Never distort a symbol's defining proportion or crossbar position just to force slenderness (`florin-sign` must read as `ƒ`, not a narrow `f`), and choose plain geometry when tight controls leave no room for stylization (`checkmark`, `xmark`, `table`, `search`).
2. **Smooth, curvature-continuous curves**: Never shrink cubic handles below `0.55` to fake sharpness (causes a bent-wire saddle and apex fold), and never splice a straight `H` directly into a single-cubic bowl (causes a visible G1 weld seam). For `P`/`B`-style bowls, keep clean horizontal shoulders (including `B`'s symmetric waist) and use two-segment G2-continuous curves via `scripts/curve-tools.py` — see [references/curve-geometry.md](references/curve-geometry.md).
3. **Optical balance over mechanical symmetry**: Compensate acute notches (`bookmark`) with a subtle inward bow (`~0.2 .. 0.4` units) to prevent ink-pooling illusion, and center asymmetric icons by visual mass rather than raw bounding boxes.
4. **Physical plausibility and selective breathing gaps**: Ground shapes in real structure (`rocket`, `thumbs-up`, `home`), avoid stray overshoots, and open short breathing gaps only where converging strokes would clot (`folder`, `users`).
5. **Pure physical form on currency-neutral objects**: Never stamp `$`, `€`, `¥`, `£`, or any other currency glyph onto non-currency financial objects (`coin`, `coins`, `banknote`, `wallet`, `bank`, `receipt-text`). Express meaning strictly through physical silhouette.

### 2. Canvas, Keylines, Spacing, and Fills

All icons use a `24 × 24` canvas with centered `stroke-width="1.5"` (`0.75` units per side), `stroke-linecap="round"`, and `stroke-linejoin="round"`:

- **Margins & density**: Visible ink stays inside `2 .. 22` (centerlines `2.75 .. 21.25`); regular live area `18 .. 18.5`; airy ink coverage `~14% .. 21%`.
- **Keyline centerlines**:
  - Circle `16.5 .. 17` (`r = 8.25 .. 8.5`); Square `14.5 .. 15` (`rx = 1.5 .. 1.75`).
  - Landscape frame `16.5 × 13.5` (`table`, `folder`); Portrait frame `11.5 × 16` to `13.5 × 16.5` (`file-text`, `shield`).
  - Pointed/tapered peaks may extend to `y = 3.5 .. 20.5`; flat frames stay in `y = 4 .. 20`; minimal controls span `11 .. 14.5`.
- **Clearance & knockouts**:
  - Keep adjacent strokes ≥ `1.5` visible white air (centerline ≥ `3`, hard floor `2.5`).
  - Corner `-badge-*` and diagonal `-slash` (`4,4 -> 20,20`) knockouts leave **`1.8 .. 2.0` visible air** (centerline `3.3 .. 3.5`); `-slash` opens the gap on the upper-right side and trims curves mathematically (de Casteljau).
  - Layered overlaps (`users`, `thumbs-up-down`) keep the foreground intact and trim the background by `~1.25 .. 1.4` visible air.
- **Corners & `-fill` variants**:
  - Radii: outer frames `1.5 .. 1.75`, inner parts `1 .. 1.25`, concentric `max(0, outerRadius - gap)`.
  - Outline icons use `stroke="currentColor" fill="none"` (only small `2 .. 2.5` dots may use solid `fill`).
  - Inverted `-fill` variants (`checkmark-circle-fill`, `xmark-shield-fill`) use a single compound `<path fill="currentColor" stroke="none" fill-rule="evenodd" ... />` matching the outline sibling's outer visual edge (`outline + 0.75`) with a `~1.5`-wide rounded inner punch-out.

### 3. SVG Source Constraints (Enforced by `scripts/build-icons.ts`)

Root `<svg>` must declare exactly:

```xml
<svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
  stroke-linejoin="round"
>
</svg>
```

Allowed flat child primitives (optional `fill`/`stroke` of `"none"` or `"currentColor"`):
`path` (`d`, `fill-rule`: `evenodd` | `nonzero`), `line` (`x1..y2`), `polygon`/`polyline` (`points`, `fill-rule` on `polygon`), `circle` (`cx`, `cy`, `r`), `ellipse` (`cx`, `cy`, `rx`, `ry`), `rect` (`x`, `y`, `width`, `height`, `rx`, `ry`).

Never use `<g>`, `<use>`, `<mask>`, `<clipPath>`, `style`, `transform`, `opacity`, filters, gradients, or hardcoded colors. Round coordinates to at most two decimal places.
