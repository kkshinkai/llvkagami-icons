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
3. **G1 weld seams (`H + single C`)**:
   - Splicing a horizontal straight segment (`κ = 0`) directly into a single cubic arc (`κ(0) > 0`) is tangent-continuous (`G1`, `0°` angle break) but curvature-discontinuous. The instant step jump from `κ = 0` to `κ > 0` reads to the human eye as a break or drop-off — like a straight pipe welded to a half-oval.
   - Because a single cubic quarter-bowl has only two scalar parameters (`u`, `v`), it lacks the degrees of freedom to simultaneously achieve `κ(0) = 0`, monotonic bending, and a focused non-blunt apex.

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

## 3. Calligraphic Curves & Identity Balance

- **"Nuanced" is not "timid"**: Calligraphic strokes such as `sterling-sign`'s baseline wave need bold, legible inflection amplitudes rather than barely visible 0.3-unit wiggles.
- **Recognizability overrides slenderness**: Never compress a symbol's defining proportion or crossbar height to chase narrow proportions. For `florin-sign` (`ƒ`), wide open terminals (`x = 6.6 .. 17.4`), a `~10°` slanted waist, and a near-center crossbar (`y = 11.65`) are essential to read as `ƒ` rather than an italic letter `f` or an integral sign.
- **Smooth open S-curves**: Approved anchor curves (`euro-sign`, `dollar-sign`, `sterling-sign`, `florin-sign`) keep curvature smoothly bounded (`κ ≈ 0.04 .. 0.48`) with gradual curvature derivatives (`|dκ/dt| < 0.9`) and zero interior saddles.

---

## 4. Curvature Self-Audit

Run the bundled auditor on new or edited SVGs before visual inspection:

```bash
python3 .agents/skills/draw-icon/scripts/curve-tools.py audit icons/ruble-sign.svg icons/bitcoin-sign.svg
```

The script checks every cubic segment for:
- **Interior curvature saddles** (mid-arc dip below 85% of both endpoints when `max(κ) > 0.35`)
- **Curvature derivative spikes** (`|dκ/dt| > 0.9` at either end, flagging bent-wire creases)
- **G1 straight-to-curve jumps** (`H` or `V` entering a cubic with `κ(0) > 0.02`)
