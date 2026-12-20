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
   - Start from the actual label, object and interaction. Check the same action across menus, dialogs and navigation. An old library name may be a workaround for a missing drawing.
   - Inspect existing files in `icons/` to avoid duplicates or synonym drift.
   - Read related `.svg` and `.json` files — inherit `notes.approved`, avoid `notes.rejected`, and honor `notes.keywords`.
2. **Draft as `experimental`**:
   - Create or edit `icons/<name>.svg` and `icons/<name>.json` (`status`, `categories`, `tags`, `description`, optional `notes: { approved, rejected, keywords }`).
   - `tags` drive search and domain discovery; `notes` is validated by `scripts/build-icons.ts` and omitted from `dist/`.
3. **Validate code and curves (on the final serialized SVG)**:
   ```bash
   python3 .agents/skills/draw-icon/scripts/curve-tools.py audit icons/<name>.svg
   # For organic/freehand/calligraphic strokes, ALSO enforce full-path G1+G2 & radius checks:
   python3 .agents/skills/draw-icon/scripts/curve-tools.py audit --smooth --path <idx> icons/<name>.svg
   # For tool + drawn trace icons (*-line, *-and-scribble), ALSO verify tip tangent alignment:
   python3 .agents/skills/draw-icon/scripts/curve-tools.py audit --smooth --path <idx> --ray-to <tipX,tipY> icons/<name>.svg
   pnpm build && pnpm typecheck && pnpm test
   ```
   Never claim a curve is smooth without passing `curve-tools.py audit` output on the rounded final SVG file, and never hand-edit generated files under `src/nodes/`, `src/icons/`, `src/react/icons/`, or `src/dynamic/imports.ts`.
4. **Mandatory visual self-check (hostile blind-read & stop-on-defect gate)**:
   - Validate drafts in isolation (safe while others edit `icons/` in parallel) and render a review sheet, then look at the PNG:
     ```bash
     pnpm exec tsx .agents/skills/draw-icon/scripts/check-icons.ts <name>...
     node .agents/skills/draw-icon/scripts/render-sheet.mjs --out <sheet.png> <name>... --ref <sibling>...
     ```
     The sheet shows 16/20/24px pixels and a large keyline view per icon, plus a 24px strip of subjects next to references. Walk through [references/review-checklist.md](references/review-checklist.md), the condensed review history, for every drawing.
   - Alternatively, ensure the Astro review site is running (`pnpm site:dev`, default `http://127.0.0.1:4322/`).
   - Inspect `http://127.0.0.1:4322/?status=experimental&icon=<name>` (or `?status=all&icon=<name>`) at real 24px/16px size and in the magnified drawer:
     - Cover the name and verify 0.1-second blind recognition.
     - **Inspect every sub-element in isolation**: mentally mask out the main subject (e.g. cover the pencil) and judge the companion curve alone — reject immediately if it reads as a pinched worm, deformed digit, or bent wire.
     - Compare neighboring drawings at 16, 20 and 24px. Check optical edges: a rounded line end needs slight overshoot to align with a long flat edge. Match ink weight by role across the family. Use the primary weight for each freestanding shape and the outline of an attached badge. Reserve finer strokes for subordinate marks such as print, folds and interior dividers. Create lightness through proportion and negative space.
   - Verify true 3D projection geometry (e.g. cylinder side walls strictly perpendicular to ellipse major axis), margins, curve flow, and zero clotting.
   - **Hard stop rule**: If any mathematical audit flag OR visual flaw remains, redesign the geometry before handing off — never ship a compromised draft.
5. **Review, promote, and keep this skill lean**:
   - Record human review feedback in `icons/<name>.json` under `notes`.
   - On approval, switch `"status"` to `"stable"` and run `pnpm check:generated`.
   - When review uncovers a general rule, integrate it cleanly into this skill or `references/` rather than appending redundant clauses.

---

## Part 2: Naming Policy and Vocabulary

Every name must be **bijective with what is visibly drawn**: given a name, you can sketch the same icon; given a drawing, this grammar yields one unique name.

**Hard build-time enforcement**: `scripts/build-icons.ts` validates every icon name against the closed-world token registry in `scripts/icon-lexicon.ts` and the structural grammar rules below. Never invent unregistered tokens or work around validation errors — if a genuinely new physical object or modifier is needed, register it explicitly in `scripts/icon-lexicon.ts` so it is reviewed in the diff.

### Core Rules
- **Closed lexicon and concrete visual forms**: Use only lowercase `kebab-case` tokens registered in `scripts/icon-lexicon.ts`, separating distinct English words with `-`. Name concrete visual forms, never abstract UI actions (`magnifying-glass`, not `search`; `house`, not `home`; `person`, not `user`; `table-cells`, not `table`; `tray-and-arrow-down`, not `download`). Put functional/domain synonyms in `tags`.
- **No permanent name-stability guarantee**: Even in stable releases, prefer clean, consistent renames over keeping legacy aliases or awkward historical names.
- **Four mutually exclusive spatial relationships**:
  1. **Inside a container (`<content>-<container>`)**: What sits inside comes before the carrier (`text-file`, `arrow-up-file`, `lock-page`, `info-text-page`, `text-receipt`, `checkmark-circle`, `x-mark-shield-fill`). Reversed names (`file-text`, `receipt-text`, `circle-checkmark`) are rejected by `scripts/build-icons.ts`.
  2. **Corner badge (`<subject>-badge[-<modifier>]`)**: A reduced detachable symbol attached to a corner where removing it and restoring the cutout leaves an intact standalone icon (`bell-badge`, `bell-badge-plus`, `envelope-badge-clock`, `text-page-badge-magnifying-glass`). An unadorned notification dot omits `-dot` (`bell-badge`). Never label intrinsic parts (page fold, chimney, sparkles, sound waves, centered emblems) as `badge`.
  3. **Layered overlap (`<foreground>-on-<background>`)**: A foreground object physically occluding a background object behind it (`file-on-file`, `file-on-clipboard`, `file-on-trash`, `text-page-on-clipboard`, `square-on-square`). Keep foreground lower-left and background upper-right consistently across `-on-` icons, with a crisp uniform breathing gap (`~1.0 .. 1.25` visible air). Reserve `-on-` strictly for universal physical layering metaphors (duplicate, paste, discard), not arbitrary Cartesian products.
  4. **Side-by-side / co-equal interaction (`<A>-and-<B>`)**: Two co-equal elements arranged side by side or interacting without corner-badge subordination or layered occlusion (`mortar-and-pestle`, `tray-and-arrow-down`, `pencil-and-scribble`, `bell-and-waves-left-and-right`, `arrow-up-and-down`). Separate parallel opposite arrows (`arrow-up-arrow-down`, `arrow-right-arrow-left`) from a single double-headed shaft (`arrow-up-and-down`, `arrow-left-and-right`).
- **Three mutually exclusive multiplicity rules (numbers, stacks, plurals)**:
  1. **Distinct counts of 2 or 3 → trailing digit (`-2`, `-3`)**: Use a trailing count digit rather than an English plural when the exact count distinguishes the symbol (`person-2`, `person-3`, `chevron-left-2`, `building-2`, `tray-2`, `line-horizontal-3`, `slider-horizontal-3`). Also use digits for literal heading levels (`heading-1`..`heading-6`) and grid dimensions (`square-grid-1x2`..`3x3`).
  2. **Neatly stacked planar objects → `-stack`**: Use `-stack` (not plurals) for receding or stacked sheets/cards (`envelope-stack`, `photo-stack`, `square-stack`).
  3. **English plural (`-s`) → groups and pairs**: Use plurals for natural pairs and groups whose exact count is incidental (`books-vertical`, `coins`, `text-pages`, `sparkles`, `waves`, `table-cells`, `curly-braces`, `square-brackets`, `scissors`, `tongs`, `building-classical-columns`, `text-format-numbers`). Keep the singular root for count variants (`persons`, `folders`, `files`, `envelopes`, `chevrons`, `trays`).
- **Root noun before subtype or state (`<subject>-<subtype>`, `<subject>-<state>`)**: Structural sub-types and states follow the base object (`flask-conical`, `condenser-coil`, `funnel-separatory`, `wallet-bifold`, `building-classical-columns`, `folder-open`, `bell-slash`, `link-broken`). Standalone natural compound nouns keep natural English order (`evaporating-dish`, `graduated-cylinder`, `wash-bottle`, `crucible-tongs`, `test-tube`).
- **Quadrant position**: Name the missing quarter of a circle with its vertical and horizontal position before the state, as in `circle-top-right-quarter-open`. Use `top` and `bottom` for position and `up` and `down` for motion.
- **Fill policy (`-fill`)**:
  - For reduced outline subjects, use `person-badge-pencil` and `file-badge-pencil` as references for simplifying the parent drawing.
  - `-fill` is reserved strictly for icons with a closed outer body (closed containers such as `circle`, `square`, `shield`, `diamond`, `triangle`, `octagon`, `bubble`, and closed physical silhouettes such as `bookmark`, `star`, `heart`, `bell`, `pin`, `house`, `folder`, `envelope`, `trash`, `lock`, `archive-box`, `x-mark-pentagon-left`).
  - Open single-stroke skeletal glyphs (bare arrows, chevrons, bare status marks, typography/formatting letters, lists, text alignment, magnifying glass, bare link, math signs) never take `-fill` unless enclosed in a closed container.
  - Prioritize `-fill` on active-state / toggle / navigation icons first rather than mechanically duplicating every closed object.
- **Canonical slot order (inner to outer)**: `<content>-<subject/container>[-<count>]-<on/and ...>-<open>-<slash|broken>-<badge[-mod]>-<fill>`. `-fill` is always final (`checkmark-circle-fill`, `x-mark-shield-fill`).
- **Preserved sheet and carrier roots**:
  - Keep `file` (not `document`) for the folded dog-ear file root (`file`, `text-file`, `arrow-up-file`, `lock-file`, `file-on-clipboard`).
  - Keep `page` / `pages` for an abstract in-app content page / memo / note carrier (never an empty vertical rectangle — bare `page` without content is disallowed; use `text-page`, `lock-page`, `info-text-page`, `text-pages`).
  - Keep `receipt` for the serrated paper slip container (`text-receipt`, `dollar-sign-receipt`, `yen-sign-receipt`, `sterling-sign-receipt`, `euro-sign-receipt`).
- **Currency signs use `*-sign`**: Name standalone currency glyphs `<currency>-sign` (`dollar-sign`, `euro-sign`, `bitcoin-sign`, `colon-currency-sign`).
- **Directional arrows**:
  - A solid, shaftless directional marker inside a ring is `arrow-triangle-<direction>-circle`. The solid stop mark inside a ring is `stop-circle`. Reserve `triangle-<direction>-circle` and `square-circle` for hollow geometric figures.
  - Open stroke arrowheads use `arrow-*`; compact solid triangular arrowheads (used on dense loops, topologies, and four-way crosses where open wings would crowd) are named explicitly as `arrow-triangle-head-*` (`arrow-triangle-head-clockwise-2`, `arrow-triangle-head-merge`, `arrow-triangle-head-rectangle-path`).
  - Solid `triangle-head` geometry follows optical alignment and keyline weight:
    - Four-way symmetric crosses use exact 45°-45°-90° right isosceles triangles (`stroke-width="1.15"` for sculptural corner rounding), respecting optical keylines: the 45° diamond cross (`arrow-triangle-head-up-and-down-and-arrow-left-and-right`) spans `~17.6` visually, while the corner-filling square cross (`arrow-triangle-head-up-left-and-down-right-and-arrow-up-right-and-down-left` and its open twin) spans `~15.0` visually so it never overpowers neighboring icons.
    - Standalone/non-four-way arrows (`branch`, `merge`, `pull`, `swap`, `clockwise*`, `rectangle-path`, `shuffle`) use an **optically equilateral `~70°` isosceles triangle** (`W = 1.925, L = 2.70, stroke-width = 1.15` → visual `5.00 × 3.85`), compensating for corner-rounding and axial-length overestimation so heads read punchy and balanced rather than tall pointy cones.
  - **Exact circular & curved `triangle-head` intersection model (never take the lazy cardinal-base shortcut and never tilt along arc tangent)**:
    1. Keep the triangle axis strictly `0°` (horizontal) or `90°` (vertical) on circular `clockwise*` / `counterclockwise*` icons — **never** rotate the triangle to follow the circular arc's local tangent.
    2. Straddle the cardinal axis (`12`/`6`/`3`/`9` o'clock) by placing the triangle's **visual centroid** on the cardinal centerline (`x = 12` or `y = 12`), not its base edge (placing the base edge at `12` o'clock pushes the entire triangle outside the circular envelope).
    3. At the visual base line `x = x_vis_base` (or `y = y_vis_base`), solve the exact analytical intersections of the stroke's outer circle `R + sw/2` and inner circle `R - sw/2` with that straight base line (`y_out`, `y_in`), and set the triangle's orthogonal center to `y_c = (y_out + y_in) / 2` so both outer and inner visible shoulders are **1:1 equal (`diff = 0`)** while the rounded tip stays tucked inside the outer circle `R + sw/2`.
    4. Extend the incoming arc/shaft `~0.8 .. 1.0` units past `x_vis_base` into the solid triangle body so its round linecap is completely buried inside the fill and never distorts the base junction.
  - Diagonals put vertical first: `arrow-up-left`, `arrow-down-right`.
  - Right-angle turns follow travel order `<from>-<to>`: `arrow-turn-down-left`.
  - U-turns spell all three segments `<entry>-<bend>-<exit>` across all 8 orientations: `arrow-u-turn-right-up-left`, `arrow-u-turn-down-left-up`.
  - Boundary arrows and chevrons use `arrow-<direction>-to-line` and `chevron-<direction>-to-line`.
  - Compact/multi-head open arrows use crisp straight or restrained V-heads rather than exaggerating the wide calligraphic wing flare of large standalone arrows.

### Canonical Vocabulary Summary (Authoritative List: `scripts/icon-lexicon.ts`)

| Group | Canonical tokens | Do not use |
|---|---|---|
| Styles & states | `fill`, `slash`, `broken`, `badge`, `open`, `stack` | `off` (`slash`), `badge-dot` (`badge`), `ring` (`waves-left-and-right`) |
| Spatial connectors | `on`, `and` | — |
| Multiplicity | `-2`, `-3`, `-stack`, `1x2`..`3x3` | `persons`/`people` (`person-2`), `chevrons` (`chevron-*-2`), `files`/`folders`/`envelopes`/`mails`/`trays` |
| Marks & symbols | `checkmark`, `x-mark`, `exclamation-mark`, `question-mark`, `info`, `plus`, `minus`, `sign`, `text` | `check`, `tick`, `close`, `cross` |
| Containers | `circle`, `square`, `diamond`, `triangle`, `octagon`, `shield`, `bubble`, `file`, `page`, `pages`, `clipboard`, `receipt`, `rectangle`, `tray` | `document` (`file`), bare `page` |
| Directions & motion | `up`, `down`, `left`, `right`, `clockwise`, `counterclockwise`, `u-turn`, `turn`, `to-line` | `counter-clockwise` |
| Physical subjects | `arrow`, `bell`, `bookmark`, `calendar`, `folder`, `house`, `magnifying-glass`, `person`, `rocket`, `sparkles`, `table-cells`, `hand-thumbs-up`, `hand-thumbs-down`, `building-classical-columns`, `wallet-bifold` | `search`, `home`, `user`, `doc`, `bank`, `download`, `upload` |

---

## Part 3: Style and Visual Specification

### 1. Aesthetic Voice & Five Design Principles

**Decide where personality belongs before drawing anything.**
- **Forms with no room for personality.** These are glyphs (`&`, `%`, `=`, `π`), universal symbols, geometric shapes, arrows, status marks and standard UI controls. Draw them in their plain, well-proportioned conventional form, as a carefully made sans-serif typeface or a mature system icon set would. Never bend them for style. Any character comes only from optical refinement: balance, consistent family weight, terminal and corner quality.
- **Forms with room for personality.** These are physical objects. Start from a correct, mature silhouette from the object's most telling view. Express the voice below through refined details: curve tension, crisp points, optical correction. Never escape a difficult silhouette by switching to a cruder view, stripping parts until the semantics are gone, or drawing a toy-like caricature.
- **Optical correctness beats geometric purity.** Exact concentricity, tangency, symmetry and equal spacing are construction tools, not goals. Adjust curvature, position and size until the form *looks* right at 16–24px.

Three qualities define the library's voice:
- **Living, nuanced curvature**: Prefer organic, calligraphic curves over mechanical circles or blunt pestle ends (`hand-thumbs-up`, `dollar-sign`, `sterling-sign`, `bell`). Remember that *nuanced* is not *timid* — calligraphic waves need bold, confident sweeps.
- **Deliberate sharpness amidst curves**: Taut curves meeting crisp outward points, clean right angles, or restrained structural overhangs (`arrow-right`, `house`, `bookmark`, `sparkles`, `rocket`, `shield`).
- **Slender, pared-back poise**: Favor lean, airy silhouettes with generous negative space over squat or boxy forms (`person`, `text-file`, `bell`, `hand-thumbs-up`, `shield`).

Apply that voice under five firm rules:
1. **Identity and instant clarity come first**: Every icon must read unmistakably as itself within 0.1 seconds. Never distort a symbol's defining proportion or crossbar position just to force slenderness (`florin-sign` must read as `ƒ`, not a narrow `f`), and choose plain geometry when tight controls leave no room for stylization (`checkmark`, `x-mark`, `table-cells`, `magnifying-glass`).
2. **Smooth, curvature-continuous curves**: Never shrink cubic handles below `0.55` to fake sharpness (causes a bent-wire saddle and apex fold), never splice a straight `H` directly into a single-cubic bowl (causes a visible G1 weld seam), and **never use mechanical `A -> L -> A` circular-arc + straight-line splices for organic, handwritten, or calligraphic curves** (causes step-function G2 curvature jumps and high `large-arc-flag` kink risk). For `P`/`B`-style bowls, keep clean horizontal shoulders and use `g2-bowl`; for open S-curves and freehand sweeps, use `G2`-matched cubic chains verified with `curve-tools.py audit --smooth` — see [references/curve-geometry.md](references/curve-geometry.md).
3. **Optical balance over mechanical symmetry**: Compensate acute notches (`bookmark`) with a subtle inward bow (`~0.2 .. 0.4` units) to prevent ink-pooling illusion, and center asymmetric icons by visual mass rather than raw bounding boxes.
4. **Physical plausibility, breathing gaps & visual continuity**:
   - Ground shapes in real structure (`rocket`, `hand-thumbs-up`, `house`), avoid stray overshoots, and omit microscopic interior details (`< 1.5` units, e.g. a tiny lead line inside a diagonal pencil tip) that vanish or clot at 16px–24px.
   - **Tool-and-trace continuity (`*-line`, `*-and-scribble`)**: A stroke "drawn by" a tip must NOT weld into the tip (clotting); leave a clean breathing gap (`>= 1.5` units) while placing the tip strictly on the forward tangent ray of the stroke's terminal point (`perp <= 0.15`, verified via `--ray-to`).
   - Open short breathing gaps where converging strokes would clot (`folder`, `person-2`).
5. **Pure physical form on currency-neutral objects**: Never stamp `$`, `€`, `¥`, `£`, or any other currency glyph onto currency-neutral financial objects (`coin`, `coins`, `banknote`, `wallet-bifold`, `building-classical-columns`, `text-receipt`). When a currency-specific variant is needed, name it explicitly with `<currency>-sign-<container>` (`dollar-sign-receipt`, `euro-sign-receipt`).

### 2. Canvas, Keylines, Spacing, and Fills

All icons use a `24 × 24` canvas with root inheritance defaults `stroke-width="1.5"` (`0.75` units per side), `stroke-linecap="round"`, and `stroke-linejoin="round"`. `1.5` is only the **default baseline** — any expressive or optical need qualifies to relax stroke weight, caps, or joins: individual primitives may override `stroke-width` (automatically scaled proportionally when callers override `strokeWidth`), `stroke-linecap` (`butt` | `round` | `square`), `stroke-linejoin` (`miter` | `round` | `bevel`), and and `stroke-miterlimit`. Each stroke keeps a **uniform weight along its length**. Never fake a tapered or swelling line with a filled contour: the library does not use uneven-thickness lines (a tapered paper-plane crease was rejected). Solid contours (`fill="currentColor" stroke="none"`) are reserved for genuine solid shapes, such as `-fill` variants, dots and typographic weight contrast (a heavier `bold` `B`).

- **Three-tier stroke-weight hierarchy**:
  - **`1.5` (primary)**: Outer structural silhouettes, structural flaps (`folder`), simple status marks inside containers (`checkmark-*`, `x-mark-*`, `exclamation-mark-*`, `question-mark-*`, `info-*`), and spare expressive symbols inside open containers (`key-*`, `quote-bubble`).
  - **`1.25` (interior content, structural divisions, nested subjects & multi-part precision instruments)**: Spacious solid interior content and structural lines (`text-file`, `text-page`, `text-pages`, `text-receipt`, `text-rectangle`, `trash`, `calendar`, `table-cells`, `reagent-bottle`, `envelope*` fold seams, `pencil*` / `eraser*` / `megaphone` structural seams), tightly enclosed multi-stroke subjects inside containers (`*-sign-coin`, `*-sign-banknote`, `*-sign-receipt`, `lock-{circle,shield,file,page}`, `banknote` center circle), and intricate multi-part precision equipment whose silhouette would turn chunky/chibi at `1.5` (`centrifuge`, `analytical-balance`).
  - **`1.0` (liquid/sand levels, cramped enclosures & fine decorative lines)**: Translucent liquid/sand surfaces and inner glass tubes (`flask-conical`, `flask-round`, `flask-three-neck`, `test-tube`, `funnel-separatory`, `wash-bottle`, `hourglass`, `condenser-*`), scale graduations (`beaker`, `graduated-cylinder`, `flask-volumetric`), surface ornaments (`coin` / `*-sign-coin` reeded rim ridges, `coins` stack seams, `banknote` / `*-sign-banknote` corner filigree), cramped miniature UI lines (`tray-full`, `printer`, `sidebar-*`), micro-details inside `1.25` instruments (`centrifuge`, `analytical-balance`), and purely optical/ornamental wisps & highlights (`magnifying-glass`, `evaporating-dish`, `rocket`, `gavel`).
- **Margins & density**: Visible ink stays inside `2 .. 22` (centerlines `2.75 .. 21.25`); regular live area `18 .. 18.5`; airy ink coverage `~14% .. 21%`.
- **Diagonal negative space**: When pairing a 45° diagonal subject (such as `pencil`) with a companion curve (`scribble`), never partition the canvas into two rectangular vertical columns (which crushes the companion into a tall, pinched vertical worm). Flow the companion shape into the open triangular negative space beside the diagonal shaft so both elements keep natural, relaxed proportions.
- **Keyline centerlines**:
  - Circle `16.5 .. 17` (`r = 8.25 .. 8.5`); Square `14.5 .. 15` (`rx = 1.5 .. 1.75`).
  - Landscape frame `16.5 × 13.5` (`table-cells`, `folder`); Portrait frame `11.5 × 16` to `13.5 × 16.5` (`text-file`, `shield`).
  - Pointed/tapered peaks may extend to `y = 3.5 .. 20.5`; flat frames stay in `y = 4 .. 20`; minimal controls span `11 .. 14.5`.
- **Clearance & knockouts**:
  - Keep adjacent strokes ≥ `1.5` visible white air (centerline ≥ `3`, hard floor `2.5`).
  - Corner `-badge-*` knockouts leave **`1.8 .. 2.0` visible air** (centerline `3.3 .. 3.5`).
  - **Mandatory one-sided `-slash` rule** (canonical reference: `icons/bell-slash.svg`, slash `<line x1="4" y1="4" x2="20" y2="20" />` on `y = x`):
    - **Lower-left side (`y >= x`) has ZERO gap**: every crossed stroke/curve MUST terminate directly on the slash centerline `y = x` (`x === y`) with no air gap on the lower-left side.
    - **Upper-right side (`x > y`) opens a one-sided knockout gap**: every crossed stroke/curve is trimmed mathematically (analytic circle/line intersection or de Casteljau curve splitting) at `x - y = 4.8` (perpendicular centerline distance `3.39`, leaving **`~1.9` visible white air** strictly on the upper-right side).
    - **NEVER** open gaps on both sides of a `-slash`, and **NEVER** erase defining interior details (such as an eraser's sleeve divider or a pin's needle) on the intact side.
  - Layered overlaps (`person-2`, `hand-thumbs-up-and-hand-thumbs-down`) keep the foreground intact and trim the background by `~1.25 .. 1.4` visible air.
- **Corners & `-fill` variants**:
  - Radii: outer frames `1.5 .. 1.75`, inner parts `1 .. 1.25`, concentric `max(0, outerRadius - gap)`.
  - Keep objects and geometric figures hollow throughout an outline icon, including badges and nested subjects. Preserve the opening at 16, 20 and 24px by adjusting proportions or omitting minor detail. Never fill a subject to make it fit.
  - Solid marks carry specific meaning: dots, punctuation, directional markers, a stop square or the active inset of a window. Review new exceptions in the outline catalog test. The `-fill` suffix describes the variant of the main subject or enclosing shape.
  - For toggles like `pin` and `pin-fill`, preserve the exact body path, stroke and needle. Change only the interior fill. If the solid state looks heavy, refine the shared proportions in both states. Keep exposed strokes unchanged: the rear figure in `person-2-fill` retains both open strokes. Never turn a partial outline into a crescent. Compare both states at control size.
  - Inverted `-fill` variants (`checkmark-circle-fill`, `x-mark-shield-fill`) use a single compound `<path fill="currentColor" stroke="none" fill-rule="evenodd" ... />` matching the outline sibling's outer visual edge (`outline + 0.75`) with a `~1.5`-wide rounded inner punch-out.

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

Allowed flat child primitives (optional `fill`/`stroke` of `"none"` or `"currentColor"`, plus optional per-primitive `stroke-width`, `stroke-linecap`: `butt` | `round` | `square`, `stroke-linejoin`: `miter` | `round` | `bevel`, `stroke-miterlimit`):
`path` (`d`, `fill-rule`: `evenodd` | `nonzero`), `line` (`x1..y2`), `polygon`/`polyline` (`points`, `fill-rule` on `polygon`), `circle` (`cx`, `cy`, `r`), `ellipse` (`cx`, `cy`, `rx`, `ry`), `rect` (`x`, `y`, `width`, `height`, `rx`, `ry`).

Never use `<g>`, `<use>`, `<mask>`, `<clipPath>`, `style`, `transform`, `opacity`, filters, gradients, or hardcoded colors. Round coordinates to at most two decimal places.
