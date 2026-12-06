# Curve Geometry & Continuity Reference (`@llvkagami/icons`)

This reference documents the differential-geometry principles behind smooth, poised monoline curves in `@llvkagami/icons`, distilled from human visual review of the currency and symbol families.

Use the bundled helper script [scripts/curve-tools.py](../scripts/curve-tools.py) to solve G2 bowls and audit SVG curves before visual review.

---

## 1. Three Common Curve Failure Modes

For a quarter-bowl cubic Bézier `P0 = (0, 0)`, `P1 = (a, 0)`, `P2 = (W, H - b)`, `P3 = (W, H)` with handle ratios `u = a / W` and `v = b / H`:

- Endpoint curvatures are:
  - Entry (`t = 0`): `κ(0) = (2/3) * (H - b) / a²`
  - Apex (`t = 1`): `κ(1) = (2/3) * (W - a) / b²`
- For a standard quarter-ellipse, `u = v ≈ 0.55228`, giving `κ(0) ≈ H / W²` and `κ(1) ≈ W / H²`.

Three failure modes repeatedly break visual fluidity:

1. **Blunt "pestle" crowns (`v >> 0.552` or wide flat caps)**:
   - Pushing handles outward flattens the outer wall into a boxy, squashed pestle end (`dollar-sign` early draft, boxy `ruble-sign`).
2. **Bent-wire kinks (`u < 0.55` or `v < 0.55`)**:
   - Shrinking handles below `0.552` to force a sharper apex breaks curvature monotonicity. `κ(t)` dips into a low saddle near `t = 0.5` (flattening the shoulder into a straight diagonal wire) and then spikes sharply at the apex (`|dκ/dt| >> 1`), creating a visible fold when viewed at distance (`ruble-sign`, `peso-sign`, `bitcoin-sign`, `baht-sign`, `indian-rupee-sign` early drafts).
3. **G1 weld seams (`H + single C` and `A -> L -> A`)**:
   - Splicing a straight segment (`κ = 0`) directly into a cubic arc (`κ(0) > 0`) or chaining circular arcs with an internal common tangent (`A -> L -> A`) is at best tangent-continuous (`G1`, `0°` angle break) and always curvature-discontinuous (`G2` step jump: e.g. `+1/r₁ -> 0 -> -1/r₂`). The human eye reads those instant curvature jumps as mechanical joints rather than an organic stroke.
   - `A` commands also carry a high silent-error hazard: getting `large-arc-flag` wrong (`0` vs `1`) flips the circle center to the opposite side of the chord and introduces an immediate `30°+` G1 corner. Never use `A -> L -> A` for calligraphic, handwritten, or freehand curves.
   - Because a single cubic quarter-bowl has only two scalar parameters (`u`, `v`), it lacks the degrees of freedom to simultaneously achieve `κ(0) = 0`, monotonic bending, and a focused non-blunt apex.
4. **Pinched "worm" proportions (squeezing multi-bend curves into narrow slots)**:
   - Compressing an S-wave or scribble into a tall, narrow column (e.g. `4.4 × 9.6`, height > 2× width) forces cramped hairpin radii (`r < 1.8`) and vertical coiling that reads as a wriggling worm or deformed digit rather than a relaxed handwritten stroke.
   - Freehand strokes need open horizontal sweep and generous radius of curvature (`r_min >= 1.6`, ideally `>= 2.0`), using available diagonal negative space rather than naive rectangular column splits.

---

## 2. Two-Segment G2-Continuous Bowl Construction

For `P`- and `B`-style U-bowls (and any horizontal shoulder turning smoothly into a curved nose):

1. **Keep clean horizontal shoulders (`H`)**:
   - On `B`-style twin bowls (`bitcoin-sign`, `baht-sign`), a short horizontal waist bar (`x = 7.55 .. 9.85`) ensures both upper and lower bowls stay symmetrical without pinching into each other.
   - On `P`-style bowls (`ruble-sign`, `peso-sign`), a short horizontal departure (`~0.85` units) preserves firm typographic structure.
2. **Split each quarter-bowl into two cubic Bézier segments joined at midpoint `M`**:
   - **Segment 1 (`P0 -> P1 -> P2 -> M`)**: Place `P0 = (0, 0)`, `P1 = (x1, 0)`, and `P2 = (x2, 0)` **collinearly on the horizontal line `y = 0`**, with `M = (xm, ym)`. Because `(P1 - P0) × (P2 - P1) = 0`, entry curvature is **identically `κ₁(0) = 0.000`** (exact G2 continuity with the horizontal line `H`).
   - **Segment 2 (`M -> Q1 -> Q2 -> P3`)**: Place `Q1 = M + L2 * u_hat` along the unit exit tangent `u_hat = (M - P2) / ||M - P2||` (exact G1), and `Q2 = (W, H - b2)`, `P3 = (W, H)` (vertical apex tangent).
   - Solve `L2` analytically so `κ₂(0) = κ₁(1)` (exact G2 at `M`):
     ```text
     k1_end = (2 / 3) * (ym * (x2 - x1)) / ||M - P2||³
     L2     = sqrt((2 / 3) * |u_hat × (Q2 - M)| / k1_end)
     ```
   - Mirror across the horizontal bowl centerline to complete the bottom quarter-bowl.

### Proven Presets

| Bowl style | `x1_f` | `x2_f` | `xm_f` | `ym_f` | `b2_f` | Typical `κ(t)` profile |
|---|---|---|---|---|---|---|
| Single `P` bowl (`ruble-sign`, `peso-sign`, `indian-rupee-sign`) | `0.10` | `0.34` | `0.55` | `0.12` | `0.36` | `0.000 -> 0.17 -> 0.34` (strictly monotonic) |
| Twin `B` bowl (`bitcoin-sign`, `baht-sign`) | `0.10` | `0.34` | `0.56` | `0.12` | `0.35` | `0.000 -> 0.13 -> 0.39 -> 0.35` (smooth apex) |

Generate exact coordinates with:

```bash
python3 .agents/skills/draw-icon/scripts/curve-tools.py g2-bowl \
  --x0 10.6 --x-apex 17.0 --y-top 4.75 --y-bot 12.55
```

---

## 3. Smooth Open S-Curves & Freehand Sweeps (`G2` Inflection Construction)

For handwritten scribbles, waves, and open S-curves that reverse curvature smoothly:

1. **Meet at an explicit inflection point `M` with `κ = 0`**:
   - Place the incoming cubic's last two handles (`P1, P2, M`) and the outgoing cubic's first two handles (`M, Q1, Q2`) collinearly along the inflection tangent line. Because `(P2 - P1) × (M - P2) = 0` and `(Q1 - M) × (Q2 - Q1) = 0`, signed curvature passes smoothly through **exact `κ₁(1) = κ₂(0) = 0`** with zero step jump.
2. **Split deep lobes (`> 110°` turn) at their apex with `G2` matching**:
   - A single cubic with collinear inflection handles turns monotonically within a triangle hull (`< 180°`) and develops high curvature spikes if forced past `~110°`. Split each deep lobe at its apex into two cubics matched for both unit tangent (`Δθ = 0°`) and signed curvature (`κ_left = κ_right`), keeping each cubic segment's turn in the `60° .. 100°` sweet spot.
3. **Preserve relaxed horizontal sweep and single-inflection clarity**:
   - **"Nuanced" is not "timid"**: Calligraphic strokes such as `sterling-sign`'s baseline wave need bold, legible inflection amplitudes rather than barely visible 0.3-unit wiggles.
   - **Recognizability overrides slenderness**: Never compress a symbol's defining proportion or crossbar height to chase narrow proportions. For `florin-sign` (`ƒ`), wide open terminals (`x = 6.6 .. 17.4`), a `~10°` slanted waist, and a near-center crossbar (`y = 11.65`) are essential to read as `ƒ` rather than an italic letter `f` or an integral sign.
   - **Smooth open S-curves**: Approved anchor curves (`euro-sign`, `dollar-sign`, `sterling-sign`, `florin-sign`) keep signed curvature smoothly bounded (`|κ| <= 0.625`, `r_min >= 1.6`) with gradual curvature derivatives (`|dκ/dt| < 0.9`), exact inflection count (zero unintended interior sign reversals), and zero interior saddles.

---

## 4. Curvature Self-Audit

Always run the bundled auditor on the **final serialized SVG file** (after 2-decimal rounding) before visual inspection — never claim a curve is smooth without passing output:

```bash
# General audit (all C, Q, A segments + curve joins)
python3 .agents/skills/draw-icon/scripts/curve-tools.py audit icons/<name>.svg

# Strict full-path G1+G2 audit for freehand/calligraphic/organic strokes (plus optional tip ray check)
python3 .agents/skills/draw-icon/scripts/curve-tools.py audit --smooth --path 1 --ray-to 8.7,18.6 icons/pencil-and-scribble.svg
```

The script checks:
- **Every `C`, `Q`, and `A` segment** (using exact W3C SVG arc center parameterization and signed curvature `κ(t)`):
  - **Interior curvature saddles** (mid-arc `|κ|` dip below 85% of both endpoints when `max|κ| > 0.35` on non-inflecting segments)
  - **Curvature derivative spikes** (`|dκ/dt| > 0.9` at either end, flagging bent-wire creases)
  - **Unintended double inflections** (signed `κ` changing sign `>= 2` times inside one cubic)
- **Every curve-involved segment join**:
  - **Broken G1 kinks** (`5° < Δθ < 50°` in default mode, `Δθ > 1.0°` in `--smooth` mode — catches wrong `large-arc-flag` and broken tangents immediately)
  - **G2 curvature step jumps** (`|κ_out - κ_in| > 0.08` in `--smooth` mode — rejects `A -> L -> A`, `H/V -> C`, and mismatched `C -> C` joins)
  - **Pinched radii** (`r_min < 1.60` in `--smooth` mode)
- **Tip tangent-ray alignment (`--ray-to x,y`)**: verifies a clean breathing gap (`>= 1.2`) and strict collinear alignment (`perp <= 0.15`) from a drawn trace's terminal tangent to the tool tip.
