# Review Checklist

This checklist condenses the human review history in `icons/*.json` (`notes.approved` / `notes.rejected`). Run through it for every drawing, together with the rendered sheet from `scripts/render-sheet.mjs`. Every item comes from a rejection that actually happened. Check the rendered pixels, not your intentions.

## 0. Personality placement (SKILL Part 3 §1)
- [ ] For a glyph, symbol, shape, arrow, mark or UI control: is this the plain, well-proportioned standard form that a carefully made sans-serif typeface or a mature system icon set would use? Remove any flourish, odd proportion or construction trick. A circles-and-tangents `&` and a calligraphic `&` were both rejected.
- [ ] For a physical object: is the silhouette mature and from the telling view, with character in refined details? Reject caricatures and crude or stripped-down forms. A front-view car on stub legs and a single-line eyedropper read as toys.
- [ ] Is it optically right rather than only geometrically exact? Strict concentric bell arcs on `alarm-clock` looked wrong.

## 1. Identity (blind read at 16px and 24px)
- [ ] Cover the name. Could a stranger name the object in 0.1 s at 16px? If it reads as something else (`centrifuge` → toaster, `retort` → watering can, `evaporating-dish` → claypot rice, `coins` → database), redesign the silhouette. Do not add detail.
- [ ] The defining feature is present and large enough: the wrench has parallel jaw faces, the thistle funnel has a pinched waist, the crucible tongs have straight front jaws, the florin has a mid-height crossbar.
- [ ] Each sub-element reads on its own when you mask the rest. A companion curve must not look like a worm, a digit or a bent wire. A centre line inside a coin read as the digit "1".
- [ ] The icon cannot be confused with an existing sibling. Compare it with the closest existing icon (`map-pin` vs `pin`, `tv` vs `monitor`, `cloud-stack` vs `coins`).

## 2. Proportion and poise
- [ ] Slender, not squat. Rejected examples include a person 13–14.5 wide, `test-tube` at aspect 2.7, and a `hand` that looked nearly square. The opposite failure is also real: a person 8–8.5 wide looked "uncomfortably skinny". Use the nearest approved sibling as your proportion reference.
- [ ] Use the right keyline. Circle `r = 8.25..8.5`; square `14.5..15`; landscape frame `16.5 × 13.5`; portrait frame `11.5 × 16` to `13.5 × 16.5`. Flat frames stay in `y = 4..20`. Pointed peaks may reach `3.5..20.5`.
- [ ] Nothing is oversized. An oversized `text-file` frame and an exhaust that dwarfed the rocket body were both rejected. A subordinate element stays subordinate.
- [ ] Balance is optical, not mechanical. Centre on visual mass: a play triangle sits right of the box centre, and a tray drawing is raised to balance a heavy bottom. Three equal centred lines next to a fold made the top feel heavy.

## 3. Line, curve and corner
- [ ] Stroke weight matches the role (SKILL Part 3 §2). 1.5 for silhouettes and badge outlines; 1.25 for interior content, seams and nested subjects; 1.0 for liquids, ticks and glints. A badge outline at 1.25 was rejected because a badge is a primary silhouette. A small envelope at 1.5 was rejected for weighing more than its portrait.
- [ ] Curves are confident and continuous. No `A → L → A` splices on organic curves, no cubic handles below 0.55, no `H` welded into a single-cubic bowl. A timid 0.3-unit wiggle reads as a shaky straight line, so commit to the curve. Run `curve-tools.py audit` and use `--smooth` for organic paths.
- [ ] Geometric marks stay plain. `checkmark` and `x-mark` are straight lines with exact 90° angles, and calligraphic bows on them were rejected.
- [ ] Sharpness is deliberate. Taut inward curves meet at crisp outward points (`arrow-right`, `house`, `sparkles`, `bookmark`). Fillets everywhere make a drawing look like a chubby mitten.
- [ ] Acute notches get a subtle 0.2–0.4 inward bow so that the ink doesn't appear to pool (`bookmark`).

## 4. Air and clotting
- [ ] Leave at least 1.5 visible white between adjacent strokes (centrelines ≥ 3, hard floor 2.5). Look at the 16px render: anything that fuses into a blob fails.
- [ ] Badge knockouts leave 1.8–2.0 visible air. Cutouts of 0.7–1.1 were rejected as cramped every time.
- [ ] Slashes follow the `bell-slash` rule exactly: the slash runs from (4,4) to (20,20). The lower-left side has no gap. The upper-right side is trimmed at `x − y = 4.8`.
- [ ] Layered `-on-` and `-2` overlaps keep the foreground intact and trim the background with a uniform 1.25–1.4 visible air.
- [ ] Converging strokes that would clot get a short intentional gap (the `folder` divider, the `folder-open` front flap).
- [ ] No accidental solid. Two parallel strokes closer than the stroke width read as a black bar (`text-file` fold, `funnel-separatory` collar).
- [ ] No stray overshoot. Lines must not poke past a border (`folder`, `table-cells`). Calibration marks must not protrude past walls (`flask-volumetric`).

## 5. Physical truth
- [ ] Real structure. Cylinders use a true right-cylinder projection with walls perpendicular to the ellipse axis. Liquids sit level. Fins attach to the hull. Tubes are continuous.
- [ ] No floating parts unless the object really floats. Detached fins, separated handles and chunky floating caps were all rejected.
- [ ] Microscopic detail under 1.5 units is omitted.
- [ ] Currency-neutral objects carry no currency glyph.

## 6. Outline and fill states
- [ ] Outline icons stay hollow. Solid ink is allowed only for dots, punctuation, directional markers, stop squares and active insets. Anything else needs a reviewed exception in `test/build.test.ts`.
- [ ] A `-fill` variant keeps the outline sibling's exact silhouette and changes only the interior. The icon must not shrink, re-proportion or taper when selected (`pin-fill`). An inverted container fill (`*-circle-fill`) is one evenodd path at `outline + 0.75` with the mark punched out about 1.5 wide.
- [ ] Exposed open strokes stay strokes in a fill variant (`person-2-fill`). A partial outline never becomes a crescent.

## 7. Families
- [ ] Shared chassis are shared exactly. Badge variants reuse the trimmed parent (`person-badge-*`, `bell-badge-*`). Container × mark variants reuse the container path and the mark geometry from their siblings.
- [ ] Line weight, corner radius, terminal style and size match neighbours at 24px. Lay the family side by side in the strip of the review sheet.
