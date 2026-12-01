---
name: draw-icon
description: Draw, refine, visually self-check, and review SVG icons for @llvkagami/icons following the library's workflow, optical geometry, and signature monoline style. Use whenever adding, modifying, or approving icons in icons/.
---

# Drawing and Reviewing Icons (`@llvkagami/icons`)

This skill defines the workflow and visual specification for drawing, refining, self-checking, and approving icons under `icons/`. Read this file completely before authoring or editing any icon.

> **Language rule**: All icon metadata, descriptions, tags, review `notes`, and commit messages must be written in English.

---

## Part 1: Workflow

`experimental` and `stable` icons are **exported identically in code**. Regardless of `status`, the generator compiles every valid icon in `icons/` into `@llvkagami/icons`, `@llvkagami/icons/react`, `@llvkagami/icons/dynamic`, and `@llvkagami/icons/react/dynamic` so consumers can use new icons immediately without changing imports. The `status` field is used solely by the Astro site's status filter (`Stable` by default; `Experimental` and `All` available in the Display settings popover for human review).

### 1. Check Existing Icons and Review History First
1. Inspect existing files in `icons/` to avoid duplicates.
2. Read the `.svg` and `.json` of related icons in the same family or category, paying close attention to `notes`:
   - `notes.approved`: Details, curves, proportions, or idioms explicitly approved by the human reviewer — inherit these when drawing sibling or derived icons.
   - `notes.rejected`: Specific mistakes or visual idioms explicitly rejected — never repeat them.
   - `notes.keywords`: Core visual concepts and design cues distilled during review.

### 2. Draft as `experimental`
Create or edit a matching file pair using lowercase `kebab-case` named after the depicted physical object (not a product action; exports are generated automatically as `XxxIcon`):
- `icons/<name>.svg`: 24 × 24 source drawing obeying Part 2.
- `icons/<name>.json`: Companion metadata starting with `"status": "experimental"`:

```json
{
  "status": "experimental",
  "categories": ["actions"],
  "tags": ["keyword-1", "keyword-2"],
  "description": "Concise visual description of the drawn object",
  "notes": {
    "approved": [],
    "rejected": [],
    "keywords": []
  }
}
```

`notes` is optional and should only hold real review feedback or key design decisions. It is validated by `scripts/build-icons.ts` and never emitted into `dist/`.

### 3. Validate and Build
After any edit in `icons/`, run:

```bash
pnpm build && pnpm typecheck && pnpm test
```

Never hand-edit generated files under `src/nodes/`, `src/icons/`, `src/react/icons/`, or `src/dynamic/imports.ts`.

### 4. Mandatory Visual Self-Check
Never submit an icon by reading SVG coordinates alone. Before asking for human review:
1. Ensure the local Astro review site is running (`pnpm site:dev`, default `http://127.0.0.1:4322/`).
2. Open `http://127.0.0.1:4322/?status=experimental&icon=<name>` in a browser, take a screenshot, and visually inspect:
   - **24px / 16px real-size row**: Compare visual size, ink weight, and optical center against neighboring icons.
   - **Magnified 24 × 24 drawer grid**: Check outer margins, accidental solid fills or stroke merging, curve smoothness, and instant 0.1-second semantic clarity.
3. Fix any visual defects and re-inspect before handing off for human review.

### 5. Human Review, Promotion, and Evolving the Spec
- **Revisions requested**: Record the rejected details under `notes.rejected`, approved keepers under `notes.approved`, and key cues under `notes.keywords` in `icons/<name>.json`. Revise the SVG and repeat Steps 3 and 4.
- **Approved**: Change `"status"` from `"experimental"` to `"stable"`, update `notes` with the final review takeaways, and run `pnpm check:generated`. Existing code imports continue working unchanged.
- **Proactively discuss spec changes**: If a review reveals a new underlying pattern, introduces a broader principle, or exposes an existing rule in this skill that stops working well on real icons, raise it for discussion with the user and update this skill once agreed.

---

## Part 2: Style and Visual Specification

### 1. Four Core Aesthetic Principles

1. **Instant Semantic Clarity Above All**
   - Every icon must be recognizable within 0.1 seconds with zero ambiguity.
   - **When tight space or a structural subject leaves no room for stylization, prioritize plain clarity** (e.g. `table`, `search`, `folder`). Never attach decorative strokes that can be misread as extra meaning (such as a vertical tail bar on a plain `arrow-right`).
2. **Signature Geometric DNA: Taut Inward Curves Meeting Outward Sharp Points**
   - On top of a light `1.5` monoline weight and generous whitespace, subjects that naturally feature direction, tips, eaves, stars, or folds should use **taut inward-curving arcs converging into crisp outward points** (see `arrow-right`, `home`, `bookmark`, `sparkles`, `check`).
   - This creates a quiet tension — crisp and poised rather than overly round or bubbly.
   - **Optical curve compensation at acute corners**: Even when an edge is meant to read as straight (such as a deep V-notch in `bookmark`), pure geometric straight lines meeting at an acute angle often suffer from an outward-bulging skew illusion caused by ink pooling inside the vertex. A barely perceptible inward curve (`~0.2 .. 0.4` units of bow) optically cancels that distortion and makes the sharp tips look straight and aligned.
3. **Optical Weight Balance Over Mechanical Symmetry**
   - When one region carries heavier visual mass (such as the folded corner on `file`, a pitched roof, or an asymmetric handle), do not distribute spacing mechanically by equal pixel averages.
   - Give heavy regions generous breathing room and counterweight the composition intentionally (for example, `file` leaves the upper half open and anchors two equal-length lines near the bottom; asymmetric silhouettes align by visual center of mass rather than bounding-box center).
4. **Physical Plausibility and Restrained Breathing Gaps**
   - Draw from classic editorial, manuscript, architectural, and precision-instrument forms rather than stiff 45-degree geometric clichés:
     - `file`: Near-45-degree (but not strictly 45-degree) paper fold with gently curved edges.
     - `folder` / `folder-open`: Low, fluid S-curve archival tab.
     - `home`: Extended gently curved eaves, tall narrow arched doorway, and small vertical chimney.
     - `search`: Clean circular lens with a subtle upper-left glint and a directly attached stem.
     - `bookmark`: Symmetric overhanging top bar with a slender body and a high, optically curved V-notch.
   - **No stray single-sided overshoots** that look like misaligned anchors or shaky strokes.
   - **Use intentional gaps ("missing a short segment") selectively**: Where two strokes converge at a tight acute angle or layer boundary and risk clotting (such as the left side of the inner divider in `folder` or the lower-left flap edge in `folder-open`), stop short cleanly to preserve air. Do not fragment grids or detach connected handles where full connection reads more clearly (`table`, `search`).

### 2. Canvas, Margins, and Keyline Skeletons

All dimensions use a `24 × 24` canvas with centered `stroke-width="1.5"` (extending `0.75` units to each side of a path):

- **Hard outer margin**: Visible ink must stay within `2 .. 22` (path centerlines within `2.75 .. 21.25`), keeping at least `2` units of clear padding on every side.
- **Standard live area**: Regular silhouettes target a visible span of `18 .. 18.5` (`2.75 .. 3` units of breathing margin per side).
- **Target ink density**: Regular outline icons should stay airy, roughly `14% .. 21%` ink coverage.
- **Optically matched keyline skeletons** (path centerline dimensions; reuse across sibling icons):
  - **Circle** (standalone circle, clock, status badges): Diameter `16.5 .. 17` (`r = 8.25 .. 8.5`, visible `18 .. 18.5`)
  - **Square**: `14.5 × 14.5` to `15 × 15` (visible `16 × 16` to `16.5 × 16.5`)
  - **Landscape frame** (table, folder, window, card): `16.5 × 13.5` (visible `18 × 15`)
  - **Portrait frame** (file, page, clipboard, phone): `11.5 × 16` to `12 × 16` (visible `13 × 17.5` to `13.5 × 17.5`, slender ~`0.72 .. 0.75` aspect ratio; avoid boxy `13.5 × 17` proportions)
  - **Pointed / tapered silhouettes** (sparkles, roof apex, diamond, bookmark tails): Sharp points carry less optical mass than flat edges and may overshoot flat frames by `0.25 .. 0.75` units (e.g. `y = 3.75 .. 20.25`, eaves up to `x = 2.75 .. 21.25`). Conversely, flat-top and flat-bottom frames must stay inside pointed silhouettes (`y ≥ 4`, `y ≤ 20`).
  - **Minimal single-stroke controls** (plus, close, chevron, check): Keep a modest span of `11 .. 14.5` with generous whitespace.

### 3. Preventing Accidental Solid Fills and Corner Rules

- **No accidental solid fills**: Any two adjacent non-intersecting strokes must stay well separated relative to the `1.5` stroke width — target at least `1.5` units of clear white gap (centerline distance ≥ `3`), with an absolute floor of `1` unit visible gap (centerline distance ≥ `2.5`). When writing quadratic Bézier curves (`Q`), explicitly verify the curve midpoint `0.25*P0 + 0.5*P1 + 0.25*P2` against neighboring edges so narrow cavities never collapse into a dark blob.
- **Badge cutouts and `-off` slash knockouts**:
  - When trimming a base icon around a corner badge (`-dot`, `-plus`, `-minus`, `-check`) or opening a knockout gap for a diagonal disable slash (`-off`), leave **`1.8 .. 2.0` units of visible clear white air** (centerline distance `3.3 .. 3.5`), rather than the tighter `1.0`-unit general floor. Smaller gaps around badges and slashes feel cramped at `24px`.
  - For `-off` diagonal slashes (`4,4 -> 20,20`), keep the lower-left base strokes meeting the slash cleanly while opening the `~1.9 .. 2.0`-unit knockout gap on the **upper-right** side of the slash (see `bell-off`).
  - When trimming a curved base stroke for a badge or slash, subdivide the original Bézier curve mathematically (e.g. de Casteljau) so the trimmed segment lies strictly on the base icon's trajectory with zero drift.
- **Corner radius hierarchy**:
  - Primary outer frames (span ≥ 10): Centerline radius `1.5 .. 1.75`.
  - Secondary inner parts (span 4 .. 9): Centerline radius `1 .. 1.25`.
  - Outward sharp points and folded tips: Keep crisp or subtly softened; never blunt into blobs.
  - Concentric corners: `innerRadius = max(0, outerRadius - gap)`.
- **Caps, joins, and fills**:
  - Uniform `stroke-linecap="round"`, `stroke-linejoin="round"`, and constant `stroke-width="1.5"`.
  - **Inverted solid `-fill` cutout variants** (e.g. `checkmark-circle-fill`, `xmark-shield-fill`): Permitted using a single compound `<path fill="currentColor" stroke="none" fill-rule="evenodd" ... />` where the outer silhouette matches the visible outer boundary of its outline sibling (`outline + 0.75`) and the inner symbol is punched out as a clean rounded-cap expanded stroke silhouette (~`1.5` visual width).
  - Keep standard outline structures stroked with `stroke="currentColor" fill="none"`; only tiny solid dots (ellipsis dots, list bullets, sparkle companion dots, diameter `2 .. 2.5`) or explicit `-fill` variants may use `fill="currentColor" stroke="none"`.

### 4. SVG Source Constraints (Enforced by `scripts/build-icons.ts`)

The root `<svg>` element must contain exactly these attributes:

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

Only these flat child primitives and attributes are permitted (each primitive may optionally set `fill` or `stroke` to `"none"` or `"currentColor"`):

| Element | Allowed attributes |
|---|---|
| `path` | `d`, `fill-rule` (`evenodd` or `nonzero`) |
| `line` | `x1`, `y1`, `x2`, `y2` |
| `polygon`, `polyline` | `points` (`fill-rule` allowed on `polygon`) |
| `circle` | `cx`, `cy`, `r` |
| `ellipse` | `cx`, `cy`, `rx`, `ry` |
| `rect` | `x`, `y`, `width`, `height`, `rx`, `ry` |

Never use `<g>`, `<use>`, `<mask>`, `<clipPath>`, `style`, `transform`, `opacity`, filters, gradients, or hardcoded colors. Round coordinates cleanly to at most two decimal places.
