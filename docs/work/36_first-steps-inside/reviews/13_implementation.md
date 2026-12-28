# Review 13: implementation

## Target

The Met on main from `1fe8b6547c87c113723cfeb40e2042954a5a11ca` through `3ede629da6a418b43d34348ccc817bfedc7c416e`. The three crowned falcons, the portrait on linen and the cases in Gallery 138. Check support, resemblance, placement, legibility from across the room, picking, cost and consistency of the generated data.

## Reviewers and coverage

Local reviewers inspected the individual trials, measured the generated geometry, compared the captures and read the code. Each report covers only the version and materials the reviewer saw. The two original measurement tables and early captures remain local. The comparison of the four gallery cameras tests for side effects. The seven views facing the cases test legibility. [Review 5](5_implementation.md) records the gap in external coverage. The blind review is a separate exercise.

## Reports

### The three new figures (bronze73)

**Recommend keeping bird66.** I compared all 12 pairs at 1600 × 900. The gilt bird sits securely on its long moulded box, the green bird on its shorter sealed box, and the dark bronze directly on its feet and tail. No visible gaps, clipping or changes to unrelated works. The boxed birds’ cases have widened slightly, with consistent camera framing.

Two limits remain. The birds share a conspicuous crown, eye and wing pattern up close. In both wider views the distant green bird still reads as a wedge, so its new detail is only evident closer in. The images establish apparent contact and relative scale, without verifying physical dimensions or hidden joins.

### Distant shapes and colours (far73)

Only the three falcons change geometry. Their far cost drops from 20 to 12 triangles each. The other 384 shape changes affect tone bytes alone, with zero silhouette displacement. Across 527 unrelated placed works, the median surface-weighted colour shift is 0.21/255, the 95th percentile 2.57 and the maximum 6.57. Roughness and metalness are unchanged.

The most useful checks are shrine 552436 in gallery 138, pot 206015 in 201 and tabletop 210179 in 553. The shrine’s projected edge moves 6.4 px at the suggested oblique camera. The table’s largest sampled colour shift is 9.32/255. These are numerical projections before scene occlusion, glass, lighting and display mapping. I see no reason to change the clustering based on these results. No files changed.

### The reach across a room (case75)

Checked all 25 images at native resolution. **`hawk74` passes the distance correction.** At approximately (960,540) in `shrine`, `distant` and `edge`, the triangular stand-ins now show crowned birds with distinct bodies and bases. The same correction appears in the rear-right case in both `gilded` views. All three individual close-up pairs are pixel-identical.

One minor difference predates `hawk74`. From `base61` to `bird66`, the pale tabletop near (960,505) shifted slightly warmer, with a maximum channel change of 8/255. The central ceramic objects in `pot` shifted by at most 5/255. From `bird66` to `hawk74`, `pot` is identical and `table` differs by just 1/255 at 53 pixels. I found no visible unrelated regression in `hawk74`.

### Supports and sight lines (cast75)

**P3** `src/model/galleries/forms/falcon.ts:35` — Two vertices at the open foot of the rear crown project 0.063–0.065 mm outside the brow band on the free bird, with the same seam scaled down on both boxed birds. Change the first rear coordinate from `4.9` to `5.3` to bury both edges by at least 0.22 mm. Check the lower ring against the triangulated band at 83 mm.

**P3** `src/model/galleries/forms/falcon.test.ts:21–22` — A uniform 10 m reach would pass while losing all three intended transition distances. Assert 14.3, 13.5 and 18 m respectively, or derive them independently from the dimensions and 12-pixel threshold.

No blocking findings in the ten-file static review.

### Band clearance (cast75)

Verified the 4.9 → 5.3 mm edit with `contact75.py`. Minimum signed clearance at 83 mm after fitting was as follows.

| Bird | Before | After |
|---|---:|---:|
| Free | −0.0627 mm | +0.2253 mm |
| Plate | −0.0600 mm | +0.2042 mm |
| Shrine | −0.0487 mm | +0.1638 mm |

Both windings agreed. Each used 11 diagonals in each direction and skipped zero triangles. The free bird’s width fit was 0.97376. Both boxed birds used their respective scale factors. All 14 vertices and edges are now inside the band.

### Matched model and forms (bronze76)

Approved the ten files against `1fe8b6547c87c113723cfeb40e2042954a5a11ca`. No material findings. All ten match the saved build inputs. Only the three falcons changed geometry, case shadows, detail distance, or near-form recipes. The two boxed birds now match the catalogue depths. See `src/model/galleries/forms/falcon.ts:147–182`, `falcon.test.ts:12–62`, and `src/model/galleries/objects-1.ts:36–37`.

The shared distant palette and vertex tones affect 570 other works. I calculated a maximum change of 9.32/255 per channel before lighting across their vertices. Their geometry and placements stayed unchanged. See `src/model/galleries/forms/far-shapes.ts:15,19`, `far-tones.ts:3`, and `far-material.ts:82–87`.

The saved run preserved Gallery 138’s manual layout, reproduced Gallery 704, and passed 55 tests across six files. The capture logs report no page errors. See `tmp/delivery/cast76.log:130–148` and `cast76shots.log:16,43,54,63`. I reviewed code, generated data, and logs only. I didn’t run tests or inspect images.

### Contact in the cases (contact76)

Inspected all 19 captures at native resolution. No visible gaps at crown bands, toes, tails, plates or boxes. No clipping, broken edges or displaced falcons in the wider views. The repeated gilded profile looks consistent.

Two fidelity differences remain. The boxed birds’ beaks project farther forward than in The Met’s photos of [552436](https://www.metmuseum.org/art/collection/search/552436) and [552456](https://www.metmuseum.org/art/collection/search/552456). [570717](https://www.metmuseum.org/art/collection/search/570717) looks smoother and darker than the heavily corroded green original, particularly across the breast and crown. Neither affects contact or placement.

### The first upright frame (linen76)

No blocking findings in the 13-file trial, including the 08:20:33 depth fix. Static review confirmed the frame dimensions, 14 mm recess, pedestal contact, atlas dispatch, and one additional backing sheet.

- **Low** `src/model/collection/frames.ts:175–181` changes every textile back, including wall-mounted works visible from doorways. Scope the finish to the shroud if other exhibits must stay unchanged.
- **Low** `src/model/galleries/shroud-frame.test.ts:30–37` assumes a +Z-facing placement and omits the emitted pedestal contact values. A rotated placement could fail despite correct geometry.
- **Low** `src/model/galleries/painted/subjects.test.ts:34–39` claims 72 credited works. `docs/research/painted-works.md:3` still lists 71, and `docs/research/galleries.md:103` describes the prior shroud.

No tests or captures were run, as requested.

### First drawing in its frame (mount76)

**Keep the trial.** I inspected all 12 PNGs at 1920×1080. No visible gaps, clipping, collisions, or broken edges.

- `front`, `right`, `hem` — The portrait, worn perimeter, and fine weave make the shroud convincing. The eyes and surrounding motifs look soft up close. The bright white rim draws attention.
- `back`, `rear-corner` — The recessed brown backing and dark rim give the mount depth. Both lower corners sit flush on the plinth. The larger display obscures a little more of the distant aisle in `back`.
- `shrine` — The rear outline and plinth stay clean at distance. The neighboring falcon remains visible. No distant front view was supplied.

### The drawing at two resolutions (view77)

**Choose `board76`.** In all four front-facing views, the eyes, fingers, birds and painted bands remain legible. `mount76` looks out of focus against the crisp frame. The tradeoff is most visible in `hem` and `front`, where some pigment patches look blocky and the torn edges look sharply cut, with little visible linen fibre. I saw no changes to the frame, backing, plinth or surrounding gallery across the seven full-resolution pairs.

### Figures in the room (case77)

The aisle wedges are **Cat 570740** at x841 (24.5 px high) and **Block Statue of Neskhemenyu 547800** at x1327 (43.5 px). The shrine wedge is **Head of a male priest 552855** at x1196 (18.2 px).

All three sit beyond their current detail ranges. Applying the falcons’ twelve-pixel rule extends their ranges from 7.7, 8.8 and 7.6 m to **17.2, 18 and 16.3 m**, respectively. I recommend limiting the change to Gallery 138. Extending it to all eight remaining modeled works there would add at most 46,202 near triangles and eight draw calls. This is a projection estimate from the two saved captures. I made no changes and ran no tests.

### The seventh layer (cloth77)

No blocking issue found in the listed drawing, atlas and worker changes against `9aa2e31f3cc4baebb2f80364bd96e8b0d779dae0`.

- The 128-pixel painter and 384-pixel study share the seeded portrait. The seventh layer, shader and slot encoding agree. All six sampled works retain their source checks, crop comparisons and oval handling.
- **Coverage gap** — `study-atlas.test.ts:24` compares the new layer with the same generator. A blank portrait or upscaled 128-pixel cloth could pass. Add an independent check for recognizable light and dark regions and fine detail at 384.
- **Load cost** — `first-model.ts:79–83` schedules both resolutions on every startup. The new layer adds 576 KiB before mipmaps, plus about 3.4 MiB for the two temporary float canvases. The worker transfers fresh bytes, and the existing four helper-mode tests now compare them. Those tests do not establish that the atlas consumes the prepared bytes before falling back to a second synchronous drawing. Check that timing if startup regresses.
- Update the fixed-size header in `easel.ts:2` and give `help.ts:57–59` separate comments for the linen and row jobs.

Read-only review of `tmp/delivery/timed-weave77` only. I did not run tests, inspect images, measure timings, or review placement, frame, form or unchanged helper internals.

### The card and the frame (casework77)

The shroud card reports the **105 × 77.1 cm frame opening** as measured artwork dimensions. Preserve the recorded **100.6 × 69 cm linen** in the card and supply opening dimensions separately to the painting code.

The frame, 14 mm setback, pedestal contact, and one additional backing sheet check out statically. Tests should pin the 21 mm rail widths directly. The longer drawing distances may change the Gallery 137 and 138 sight fixtures.

Read-only review against `9aa2e31`. I did not run tests, inspect renders, or use the regenerating form or placement tables.

### The aisle after the changes (glass78)

**Prefer weave77.** No visual blockers across all seven native 1920×1080 pairs. The aisle cat’s ears and seated shape, the block statue’s head and arms, and the shrine priest’s head and mount are recognizable and sit correctly inside their cases. The portrait gains convincing woven texture and frayed edges while retaining clear eyes, hands, and birds. The back is pixel-identical. No visible clipping or unrelated changes.

### The portrait and case changes together (ink78)

One minor inconsistency in [shroud.ts](../../../../src/model/galleries/painted/shroud.ts#L231). The brush consumes random numbers differently at each resolution, shifting the tear outlines by up to 15.5 mm. A separate fixed seed for the tears would keep both drawings aligned.

No other issues found across the 24 paths. All eight changed case distances and four sight fixture totals checked out. I ran no gates or captures.

### The four gallery cameras (doors78)

All four 1920×1080 pairs are pixel-identical. Room 138 shows a close-up of a softly rendered portrait, so the distant case detail is untested. No visible regression or conspicuously misplaced artwork. In 137, the relief’s raised hands look slightly detached at the wrists in both versions.

### The integrated code (needle78)

No material findings at `ede7d8ec5cf1939b731fad7609b3d9e7f5b13f0a`. Reviewed portrait mounting, both resolutions, edge seeding, labels, and all nine changed sight fixtures. Gallery 138’s 21 entries sum to 136,879 triangles. Static review only. No tests or visual checks ran.

## Findings and disposition

- F13a (bronze73, case75, case77, glass78) accepted. The three birds share a double crown but stand on different supports. Use the longer reach for the eleven case figures. The aisle view now shows the ears of the cat, the seated figure and the head of the priest.
- F13b (far73, bronze76) accepted. Check the geometry and the two tones separately when assigning a new palette. The nearest visible change outside the cases was a warmer tabletop. Keep the small colour changes to stay within the distant drawing budget.
- F13c (cast75, contact76) accepted. Widen the brow band. The narrowest clearance is now 0.164 mm. Test the fitted drawing distances and preserve the three base dimensions. Beak length and the amount of green corrosion are estimates.
- F13d (linen76, casework77) accepted. The backing finish applies to the standing frame alone. The test reads emitted boxes in local axes, including rail widths, the recess and contact with the plinth. The card reports the recorded cloth and frame measurements. The list of sources now includes all 72 individual drawings.
- F13e (mount76, view77, cloth77) accepted. Keep the 384 × 384 drawing and check the highlight inside the eye against both sides of the pupil. The cloth shows fine threads. The larger footprint of the recorded frame hides more of the view behind it. The extra layer costs 576 KiB before mipmaps. Time the installed atlas in the next startup measurement.
- F13f (ink78) accepted. The brush uses different numbers of random draws at the two resolutions. Seed the torn edges separately and compare the longest three outlines point for point.
- F13g (doors78) accepted. The room cameras agree. Investigate the wrists on 547283 in Gallery 137 and the detail costs behind the Great Hall wall separately.

## Verification

The falcons passed 57 focused tests, type checking and lint. The portrait and case changes passed 111 tests in 16 files, type checking and lint. The initial new test for the edges failed before the seed change. The four existing worker modes agree with the plain model. The full model has 39,835 pieces, 857 meshes and 2,781,665 triangles. The distant table uses 81,328 triangles. No gallery camera lost a detailed object or exceeded the existing limits. The Great Hall spawn and four routes also gained two hidden figures. The cloth and rail both opened the same card. Gallery 704 reproduced. The automatic plan for 138 was compared with the saved hand placement and the latter retained.

## Round outcome

Keep the portrait and cases. Check the adjacent relief, the Great Hall's north wall and the new lighting calculation before the full run.
