# Review 14: implementation

## Target

The Met on main from `8432decced97eecc1b7db8f3f3e61f407f4ad3e5` through `6e498a83408a17192f27d8242c129060564803b1`. The north wall of the Great Hall, camera clipping and the sandstone block in Gallery 137. Check both sides of the wall, every opening, the selection of works in a cut, the carving’s joins, the displayed piece and the other galleries that share its colours.

## Reviewers and coverage

Local reviewers inspected the relevant trials and the two camera commits. The figures and hands were checked in six views. The other checks cover the opening in each direction, the view around a jamb, two distant works and the next room. These reports describe successive versions. Each judgement applies only to the snapshot named. The early review of the wall names d0eeda2, the blob for `src/viewer/gallery-screens.ts` at commit 41984b8. The first contributor on the wall and the first contributor on the wrist later proposed test fixtures. The six views of the shorter taper and the numerical audit concern the geometry in the final candidate. The new tests of the shoulder roots followed. The trial files and measurements remain in the local evidence under `tmp/delivery/`. [Review 5](5_implementation.md) records the gap in external review. These are separate from the blind comparison of photographs.

## Reports

### The north wall (pier78)

Index the six opaque `hallSide` box faces from `hunt-galleries` at X 31.6, facing −X. Their actual bounds preserve all three doors and the 5 cm seams. Both recorded rays clear the existing 35 cm margin. The six faces add 30 grid references and at most five local checks. Test both IDs against `wanted` and `ahead`, plus the floor cut, doorway edges and reverse views. Read-only investigation only.

### Clipping in the orbit camera (lintel78)

One runtime edge case in `gallery-screens.ts:91` at `d0eeda2`. An orbit camera at `?cam=30.2,5.4,-25.75,180.2,5.4,-25.75` clips the wall at 1.40–1.43 m, yet the screen still suppresses detail for 552855 at 2.05 m. Account for the camera’s near plane when checking coverage. The existing algorithm shares this limitation.

Static review found no startup, doorway, jamb, soffit, reverse-side, or section-cut regression. No gates or browser checks run.

### Clipping in wide views (lintel78)

Use the near plane’s corner distance, `camera.near * Math.hypot(1, 1 / p[0], 1 / p[5])`, where `p` is the projection matrix. Pass it from `main.ts:410` through `DetailLayer.frame`, `nearSet`, and `Screened`. Include it in the layer’s cache key. Apply `Math.max(.35, radius)` only to the eye-to-wall check.

For the regression, keep the eye and target fixed with near `.8` and FOV `45°`. Widen the viewport from 1:1 to 5:1. The proposed off-axis test should change `layer.facts.wanted` from 0 to 1 without flushing workers. Also update the source assertion in `detail-walk.test.ts:155`.

Read-only recommendation. No edits or gates run.

### The three doorways (doors79)

Reviewed all 12 captures at 1920×1080. No visible detail loss, incorrect occlusion, or serious visual defect in the six fixed views. Five pairs matched pixel for pixel. In `turn`, 11 pixels differed by at most 1/255 per channel. The lion, painted figures, and Great Hall details remain visible where the doorways permit.

### A ray at the corner pixel (corner79)

One low-severity finding at `detail-layer.ts:258` and `gallery-screens.ts:78`. The 1 mm eye-position cache can retain a hidden work after a slight move clips the wall at a viewport corner. I confirmed this with three.js unprojection. Pad the clipping radius by the cache tolerance and add a regression test.

The centered camera math, resize invalidation, Great Hall openings, cut behavior, and queue filtering otherwise look sound. I reviewed `4164d47` against `8432decc` without running gates or editing files.

### The first stone carving (wrist78)

The bill intersects the forearm, both wrists meet their palms through narrow caps, and the open hand’s outer finger misses the palm by at least 0.84 mm. The cuff marks sit behind the arms. I sent the parent agent specific adjustments and a geometric regression test. Preserving topology keeps the 8,760-triangle record and leaves the far form, sun shadows, and light bake unchanged. I made no edits and ran no tests.

### Changes to the figures (figure78)

**Keep the change.** All six native pairs show a clear improvement. The beak clears the forearm, the eye reads clearly, the wrist bands sit on the arms, and the fingers join the palms and vessel. The slab’s sides close cleanly, and both figures fit on the support.

One small regression is worth fixing. The last curved symbol in the top band merges with the right divider, clearest in `right.png` near (1445, 120). The lower-right neck still has a dark wedge underneath, and both wrists have stepped seams in `hands.png`. Neither looks detached.

### The band of signs (figure78)

**Keep `thoth78-stone`.** The two curved symbols shifted left together, leaving a clear gap at the fixed right divider. I checked all six native pairs and saw no new defects. The wrist seams and dark underside of the neck remain unchanged.

### The shared colour table (palette78)

**Minor distant colour drift only.** All 2,687 works retain their geometry, dimensions, finishes, near triangle counts and reach. Of 987 secondary palette index changes, 623 resolve to different RGB values. Four primary colours and three tone bytes also change. This affects 741 works, including 685 of 2,485 placed outside Gallery 137. Across those 2,485, pre-lighting sRGB channel RMS is **0.48/255**, with 99% of differences ≤2.29/255.

| Largest peak change | Peak / RMS | Suggested `cam=` |
|---|---|---|
| 309861 Xantil, 360 | 13.51 / 5.24 | `-133.85,5.718,-86,-143.416167,5.3055,-93.45252` |
| 453247 Standard, 462 | 9.94 / 3.55 | `-136.5,15.208,7.8,-127.981283,14.7525,0.2339` |

These are data-derived sightlines. No renders or gates ran. Rerun `python tmp/delivery/tones78.py stone78` once the new tables finish. At the last check, stone78 still had baseline timestamps.

### Construction and choice of carving (reliefcheck79)

No blocking findings in the five files against `8432decc`. The slab’s four returns match the front boundary and face outward. The generated tables retain 8,760 triangles for Thoth and 81,328 distant triangles overall. No determinism issue stood out.

Two caveats worth reporting:

- Shared palette regeneration changes distant colours on 685 placed works outside Gallery 137. The overall RMS difference is 0.475/255, with a peak of 13.51/255 on object 309861.
- `thoth.test.ts:10` assembles a hardcoded recipe before fitting. Its geometry checks could stay green if production stops using that recipe. A small assertion against the production recipe and dimensions would close that gap.

The catalogue identifies 547283 as sandstone. Review was read-only, with no builds, gates, or browser checks.

### The relief and both distant cases (colour79)

Reviewed all eight 1920×1080 PNGs. Both centre-case objects remain visible as simple silhouettes. Xantil reads warmer terracotta, while Standard is still low-contrast grey against sage. No colour regression. Meaningful palette changes were confined to the targets, and the aisle was pixel-identical.

Thoth reads better. The eye, neck grooves and wrist bands look carved, and both figures now fit the stone. The strongest remaining giveaway is the dark slit beneath the human neck at lower right (x1110–1175, y724–744). The blunt arm ends at lower left, rod-like fingers and flat upper glyphs also look assembled.

### First shoulder and neck trial (colour79)

Across all six pairs, **79 removes the dark neck slit but shortens the neck too far**. The head appears isolated in the front, right and low views. Restore most of 78’s length and taper the base into the slab. Neither arm shows an open gap. The blunt cut ends are gone, though the long foreground arm barely meets the shoulder in the left view and could use more overlap.

### The shorter taper (colour79)

**Keep 79-rake.** The neck is long enough to read clearly, with no dark slit. Both arms overlap the shoulder convincingly, including from the left. Slight angular edges remain at the joins up close, but I saw no blocking issue across the six views.

### The geometry at the neck and shoulders (slope80)

No implementation blocker. The saved right view confirms the gap under the neck is gone. The shear, normals, and sandstone paint look correct. The audit preserved all 8,760 triangles and recorded no new degenerate or opposing faces.

**Coverage gap** in `thoth.test.ts:51`. Check both shoulder roots with `raised(u + 0.002, v, 0.041)` expected false at `(0.1, 0.16)` and `(0.2, 0.1)`. The original root height is `0.0452 H`. Confirm the thresholds against both versions. The saved `rake79.log` covers five tests, while the reviewed file now has six. I ran no tests or builds.

## Findings and disposition

- F14a (pier78, doors79) accepted. Use the actual faces of six intact boxes in the Egyptian wing. Retain the three doors and every seam. From the Great Hall the nearest two hidden figures no longer use either queue. Every gallery camera keeps its selection.
- F14b (lintel78, corner79) accepted. Any visible ray must cross an occluding face outside the near plane. The distance to a corner of the near plane covers the full field of view. Include the distance the eye can travel between checks. Resizing alone can trigger a fresh selection.
- F14c (wrist78, figure78) accepted for the joints and bill. The prediction about the far form was wrong. There was no change to triangle positions, but regenerating the distant colours changed the paint read by the light tracer. Move the last two signs together and leave room for the divider.
- F14d (palette78, reliefcheck79, colour79) accepted. Compare the actual record including its colours, dimensions and vertices with the tested carving. The last taper reassigned 33 works to other palette slots. All 113,487 corresponding distant vertices still have their previous RGB values. Relative to 8432dec there are 970 index changes and the 623 RGB changes remain. The aisle is unchanged. In views of the Xantil and the standard the largest differences were 11 and 7 levels in a channel.
- F14e (colour79, slope80) accepted. The first taper sank too much of the neck into the block. Shorten it, preserve the shoulder overlap and check the height of the carving at the root of each arm. Some angles in the wrists and arm joins still show up close.

## Verification

At 41984b8 the 57 focused tests passed. Five doorway views agreed exactly. Eleven pixels in the sixth changed by one level. The first wide orbit test failed to request the visible work at 41984b8. The fix at 4164d47 passed 88 checks and the same long orbit drew 18 detailed objects against seven. The short orbit matched. The new corner test then failed on the small eye translation and passed with the other 77 checks at 81f8fc7. These changes passed type checking and lint.

At 96f9d66 the carving passed 79 checks, type checking and lint. The same carving then failed the new test of the stone below the throat. Before tapering, both arms stood about 20 mm above the face where they met the shoulder. After tapering they stood about 13 and 16 mm above it. All 8,760 triangles kept their order, with no new reversed faces or degenerate triangles. At 6e498a8 all 81 checks, type checking and lint passed. The automatic plan for 137 gave 12 objects, dropping the shears. Keep the six checked placements in the hand plan. The light tracer reads the same 2,707,417 triangles and 984 lamps as at 96f9d66.

## Round outcome

Keep the shorter taper and the camera correction. Recalculate the light before measuring and verifying the complete museum.
