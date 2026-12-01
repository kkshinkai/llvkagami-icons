---
name: draw-icon
description: Draw, name, refine, visually self-check, and review SVG icons for @llvkagami/icons following the library's workflow, naming conventions, optical geometry, and signature monoline style. Use whenever adding, renaming, modifying, or approving icons in icons/.
---

# Drawing, Naming, and Reviewing Icons (`@llvkagami/icons`)

This skill defines the workflow, naming rules, and visual specification for icons under `icons/`. Read this file completely before authoring, renaming, or editing any icon.

> **Language rule**: All icon metadata, descriptions, tags, review `notes`, documentation, and git commit messages must be written in English.

---

## Part 1: Workflow

`experimental` and `stable` icons are **exported identically in code**. Regardless of `status`, `scripts/build-icons.ts` compiles every valid icon in `icons/` into `@llvkagami/icons`, `@llvkagami/icons/react`, `@llvkagami/icons/dynamic`, and `@llvkagami/icons/react/dynamic`. The `status` field is used solely by the Astro review site (`Stable` by default; `Experimental` and `All` available in Display settings).

### 1. Check Existing Icons and Review History First
1. Inspect existing files in `icons/` to avoid duplicates or synonym drift.
2. Read the `.svg` and `.json` of related icons in the same family, especially `notes`:
   - `notes.approved`: Proportions, curves, or idioms explicitly approved by the user — inherit these across siblings.
   - `notes.rejected`: Mistakes or visual directions explicitly rejected — never repeat them.
   - `notes.keywords`: Distilled design cues from review.

### 2. Draft as `experimental`
Create or edit a matching pair (`icons/<name>.svg` and `icons/<name>.json`) following Part 2 and Part 3:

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

- `tags` power icon-picker search and domain recommendations (every icon in the library remains browsable in full; do not create artificial allowlists).
- `notes` is optional, validated by `scripts/build-icons.ts`, and never emitted into `dist/`.

### 3. Build, Typecheck, and Test
After any edit in `icons/`, run:

```bash
pnpm build && pnpm typecheck && pnpm test
```

Never hand-edit generated files under `src/nodes/`, `src/icons/`, `src/react/icons/`, or `src/dynamic/imports.ts`.

### 4. Mandatory Visual Self-Check
Never submit an icon from SVG coordinates alone. Before asking for human review (unless the user explicitly opts to review directly):
1. Ensure the local Astro review site is running (`pnpm site:dev`, default `http://127.0.0.1:4322/`).
2. Open `http://127.0.0.1:4322/?status=experimental&icon=<name>` (or `?status=all&icon=<name>`), capture a screenshot, and inspect:
   - **24px / 16px real-size row**: Visual size, stroke density, and optical centering against neighboring icons.
   - **Magnified 24 × 24 drawer grid**: Outer margins, curve smoothness, accidental solid fills or stroke merging, and instant 0.1-second semantic clarity.
3. Fix any visual defects and re-inspect before handing off.

### 5. Human Review, Promotion, and Evolving the Spec
- **Revisions requested**: Record rejected directions under `notes.rejected`, keepers under `notes.approved`, and cues under `notes.keywords` in `icons/<name>.json`, then revise and re-verify.
- **Approved**: Change `"status"` from `"experimental"` to `"stable"`, update `notes`, and run `pnpm check:generated`.
- **Keep this spec alive**: Whenever review reveals a broader principle or exposes a rule that stops working in practice, discuss it with the user and update this file once aligned.

---

## Part 2: Naming Policy and Vocabulary

### 1. Core Policy
- **Lowercase hyphen-delimited English only (`kebab-case`)**: Describe what is visibly drawn; keep names concise and put secondary search concepts in `tags`.
- **No permanent name-stability guarantee**: Even in stable releases, `@llvkagami/icons` never guarantees that icon names will never be renamed. Prefer clean, consistent renames over keeping legacy aliases or preserving awkward historical names.

### 2. Four Special Rules
1. **`-fill` is always the final segment**: Never place `fill` in the middle of a name (`checkmark-circle-fill`, `bell-badge-plus-fill`, `bell-slash-fill`).
2. **Use `-badge-<modifier>` strictly for detachable corner badges**: Apply `badge` only when (a) removing the corner symbol and restoring the cutout leaves an intact standalone base icon, and (b) the corner symbol is a reusable status or action modifier (`bell-badge-dot`, `bell-badge-plus`, `bell-badge-minus`). Never label intrinsic object parts (page fold, chimney, sparkle dots, sound waves, centered emblems) as `badge`.
3. **Pure geometric and heraldic containers follow the inner symbol**: When a symbol is centered inside a standard enclosure (`circle`, `square`, `diamond`, `triangle`, `octagon`, `shield`), name it `<symbol>-<container>` (`checkmark-circle`, `xmark-shield-fill`).
4. **Directional arrow conventions**:
   - Diagonals put the vertical axis first: `arrow-up-left`, `arrow-up-right`, `arrow-down-left`, `arrow-down-right`.
   - Right-angle turns follow travel order `<from>-<to>`: `arrow-turn-down-left`, `arrow-turn-left-up`.
   - U-turns spell out all three segments `<entry>-<bend>-<exit>` across all 8 mirror orientations: `arrow-uturn-right-up-left`, `arrow-uturn-right-down-left`, `arrow-uturn-left-up-right`, `arrow-uturn-left-down-right`, `arrow-uturn-up-right-down`, `arrow-uturn-up-left-down`, `arrow-uturn-down-right-up`, `arrow-uturn-down-left-up`.
   - Boundary arrows use `arrow-<direction>-to-line`.

### 3. Canonical Vocabulary (One Word per Concept)

Avoid synonym drift by reusing these established tokens (expand this list as new families are introduced):

| Group | Canonical tokens | Do not use |
|---|---|---|
| Styles & states | `fill`, `slash`, `badge`, `open`, `ring` | `off` (use `slash`) |
| Marks & symbols | `checkmark`, `xmark`, `plus`, `minus`, `dot` | `check`, `tick`, `x`, `close`, `cross` |
| Containers | `circle`, `square`, `diamond`, `triangle`, `octagon`, `shield` | — |
| Directions & motion | `up`, `down`, `left`, `right`, `clockwise`, `counterclockwise`, `uturn`, `turn`, `to-line` | `counter-clockwise`, `u-turn` |
| Established subjects | `arrow`, `bell`, `bookmark`, `calendar`, `download`, `file`, `folder`, `home`, `rocket`, `search`, `sparkles`, `table`, `thumbs-up`, `thumbs-down`, `thumbs-up-down`, `upload`, `user`, `users` | `doc` (`file`), `person` (`user`), `house` (`home`) |

---

## Part 3: Style and Visual Specification

### 1. Core Aesthetic DNA

Three qualities define the library's voice and separate it from generic rounded icon sets:
- **Subtle, non-uniform curvature and curling control**: Organic and directional contours prefer delicate, living curves over mechanical circles or bloated uniform fillets (`thumbs-up`, `folder`, `bell`, `file`).
- **Deliberate sharpness and crisp structural accents amidst curves**: Taut inward curves meeting crisp outward points, clean right angles, or restrained structural overhangs create quiet poise (`arrow-right`, `home`, `bookmark`, `sparkles`, `rocket`, `shield`).
- **Slender, pared-back poise**: Favor lean, airy proportions with generous negative space over wide, squat, or boxy silhouettes (`user`, `file`, `bell`, `thumbs-up`, `shield`).

Apply these principles with four practical rules:
1. **Instant semantic clarity above all**: Every icon must read within 0.1 seconds. When tight geometry or a symbol family leaves no room for stylization, choose plain clarity (`checkmark`, `xmark`, `table`, `search`, `folder`). Never add decorative ticks that suggest unintended meaning.
2. **Optical curve compensation at acute corners**: Pure straight lines meeting at an acute vertex (such as the deep V-notch in `bookmark`) suffer from ink pooling that makes edges look bowed outward. A barely perceptible inward bow (`~0.2 .. 0.4` units) optically cancels that illusion.
3. **Optical weight balance over mechanical symmetry**: Counterweight heavy regions (such as `file`'s folded corner or asymmetric silhouettes) by visual center of mass rather than raw bounding-box averages.
4. **Physical plausibility and selective breathing gaps**: Ground shapes in real-world structure (`rocket`'s straight cylindrical hull and open-back parallel fins, `thumbs-up`'s continuous wrist arc and tapered thumb, `home`'s curved eaves). Avoid stray overshoots, and use intentional short gaps only where converging strokes risk clotting (`folder`'s open-left divider, `users`'s layered silhouette).

### 2. Canvas, Margins, and Keyline Skeletons

All icons use a `24 × 24` canvas with centered `stroke-width="1.5"` (`0.75` units to each side):

- **Hard outer margin**: Visible ink must stay within `2 .. 22` (path centerlines within `2.75 .. 21.25`).
- **Standard live area**: Regular silhouettes target a visible span of `18 .. 18.5` (`2.75 .. 3` units of padding per side).
- **Target ink density**: Regular outline icons should stay airy, roughly `14% .. 21%` ink coverage.
- **Optically matched keyline skeletons** (path centerline dimensions):
  - **Circle**: Diameter `16.5 .. 17` (`r = 8.25 .. 8.5`, visible `18 .. 18.5`).
  - **Square**: `14.5 × 14.5` to `15 × 15` (visible `16 × 16` to `16.5 × 16.5`, corner radius `1.5 .. 1.75`).
  - **Landscape frame** (`table`, `folder`): `16.5 × 13.5` (visible `18 × 15`).
  - **Portrait frame** (`file`, `shield`): `11.5 × 16` to `13.5 × 16.5` (slender vertical stance; avoid boxy `13.5 × 17` rectangles).
  - **Pointed / tapered silhouettes** (`sparkles`, `home` apex, `diamond`, `bookmark`, `shield`): Sharp vertices carry less optical mass and may extend `0.25 .. 0.75` units past flat edges (`y = 3.5 .. 20.5`). Flat top/bottom frames stay inside `y = 4 .. 20`.
  - **Minimal controls** (`checkmark`, `xmark`, `plus`, chevrons): Modest `11 .. 14.5` span with generous breathing room.

### 3. Spacing, Knockouts, Corners, and Fills

- **Preventing accidental solid fills**: Keep adjacent non-intersecting strokes separated by at least `1.5` units of clear white air (centerline distance ≥ `3`), with an absolute floor of `1` unit visible air (centerline distance ≥ `2.5`). For quadratic curves (`Q`), check the midpoint `0.25*P0 + 0.5*P1 + 0.25*P2` against neighboring edges.
- **Badge cutouts and `-slash` knockouts**:
  - Leave **`1.8 .. 2.0` units of visible clear white air** (centerline distance `3.3 .. 3.5`) around corner badges (`-badge-*`) and diagonal disable slashes (`-slash`).
  - For `-slash` (`4,4 -> 20,20`), keep lower-left base strokes meeting the slash cleanly while opening the `~1.9 .. 2.0`-unit knockout gap on the **upper-right** side (see `bell-slash`).
  - Subdivide curved base paths mathematically (de Casteljau) when trimming so the trimmed stroke stays strictly on the base trajectory.
- **Layered overlap cutouts** (`users`, `thumbs-up-down`): Keep the foreground silhouette intact and trim the background silhouette mathematically with a uniform `~1.25 .. 1.4`-unit visible white breathing gap.
- **Corner radius hierarchy**: Primary outer frames `1.5 .. 1.75`; secondary inner parts `1 .. 1.25`; concentric corners `max(0, outerRadius - gap)`; keep outward points crisp or subtly softened.
- **Caps, joins, and `-fill` variants**:
  - Uniform `stroke-linecap="round"`, `stroke-linejoin="round"`, and `stroke-width="1.5"`.
  - Standard outline icons use `stroke="currentColor" fill="none"` (only tiny solid dots of diameter `2 .. 2.5` may use `fill="currentColor" stroke="none"`).
  - Solid inverted `-fill` variants (`checkmark-circle-fill`, `xmark-shield-fill`) use a single compound `<path fill="currentColor" stroke="none" fill-rule="evenodd" ... />` whose outer boundary matches the outline sibling's outer visual edge (`outline + 0.75`) and whose inner symbol is punched out as a clean rounded-cap silhouette (`~1.5` visual width).

### 4. SVG Source Constraints (Enforced by `scripts/build-icons.ts`)

Root `<svg>` attributes must match exactly:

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

Allowed flat child primitives (each may optionally set `fill` or `stroke` to `"none"` or `"currentColor"`):

| Element | Allowed attributes |
|---|---|
| `path` | `d`, `fill-rule` (`evenodd` or `nonzero`) |
| `line` | `x1`, `y1`, `x2`, `y2` |
| `polygon`, `polyline` | `points` (`fill-rule` allowed on `polygon`) |
| `circle` | `cx`, `cy`, `r` |
| `ellipse` | `cx`, `cy`, `rx`, `ry` |
| `rect` | `x`, `y`, `width`, `height`, `rx`, `ry` |

Never use `<g>`, `<use>`, `<mask>`, `<clipPath>`, `style`, `transform`, `opacity`, filters, gradients, or hardcoded colors. Round coordinates cleanly to at most two decimal places.
