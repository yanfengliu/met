# Independent Review Record

## Target

- Reviewed revision: `78fe93d8ae255887989a4bc425c2ffda0225cde7` (met)
- Scope: repairs in the source and tests since 3bc06c8, chiefly the eye, the desk and the armour court.

## Reviewers and coverage

- Tree mutation audit: PASS (git status and git diff HEAD unchanged)
- **claude** (KEEP): model `claude-opus-5-5` · effort=max · contextWindow=1000000 · cost=$3.3354 · tools: Bash=17, Read=11, Grep=35

## Reports

### claude (KEEP)

**Verdict: the fixes are sound, with no silent bypasses in the eye, steel or desk code. Two things need attention before the court can be called fixed.** This was a static review; nothing was run.

**Findings**

1. **Medium: the sheen cut changes other materials.** `src/model/collection/armour/metal-light.ts:29-32` cuts specular to a quarter for any non-metal (below 0.4–0.55 metalness) above 0.62–0.82 roughness.
   - It runs in the far material shared by every placed armour (`far.ts:111-120`, outside the changed hunks) and in the patterned detail material (`detail-material.ts:67`).
   - So it also changes leather 0.85, cloth 0.97, strap and velvet 0.95, saddle 0.92 and base 0.9, and partly blackened and wood 0.7 (`roles.ts:98-117`). That includes 22973 and 22874, not just 35739's coat and reins.
   - The comment says "polished hides" are kept, yet leather gets the full cut. No test reads any of these parts.

2. **Medium: the court test was re-pinned beyond its tolerance.** The 15% and 10% tolerances are unchanged, but several targets moved further than 15%:
   - peytralRight 0.334→0.236 (`tests/e2e/court-tones.spec.ts:82`)
   - 22973 from above 0.155→0.112 (`:125`)
   - rein warmth 2.276→1.806 (`:87`)

   The new coat warmth, 3.351 (`:86`), is above both photographs' R/B (1.53 and 3.24), which the deleted `horse.ts` rationale was based on. A coat at the photos' middle (about 2.2) would now fail. The header says work unit 36 records this comparison (`:3-4`), but nothing under `docs/work/36*` has court readings. So nothing shows that downward reflections got lighter, as the shader comment claims.

3. **Low: the eye fix has a thin margin.** `eye.ts:14` (0.52) is still real exponential adaptation, and the held control is untouched. The unit tests still pass: 2.55 stops left against the required 2 (`eye.test.ts:31`), and 0.343 < 0.393 (`:54`). But it only cuts the lag by about 5.5%. It flips `scripts/visit/run.ts:162` only if the old miss was within about 1% of share, so the visit gate has to confirm it.

**Checked and clean**
- **Steel:** `MET_COURT` is set only on polished steel (`steel-environment.ts:126`), and only `far.ts:113` and `detail-material.ts:53` are polished steel. Swapping the envMap forces a recompile, and the define is part of the program key. The 0.55 cut-off matches `METAL_BOUNDS` (`src/build/steel.ts:53`), and no finish lies between 0.35 and 0.6, so there is no visible step. Far and mid forms take the same path.
- **Peytral:** `tone()` scales the stored colour, which the shader then squares (`mounted.ts:251`, `far.ts:116`). (0.83/0.94)² ≈ 0.78 brings a 1.35 jump to about 1.05, inside the 10% check.
- **Digests:** the shape digests are unchanged (`digests-testing.ts:28-30`). Only the colour digests and far SHA-256 values were re-pinned.
- **Desk texture and placement:**
  - The enlarged GLOW cell (`hall-print.ts:28`) holds only EGYPT, ROME and LIT_BACK. SHOP_GROUND starts at x=1824 (`:36`), and the signs sit at y≥1024 (`hall-signs.ts:9`).
  - The glow sample point stays at (1696, 320). KEYS fits between QUEUE (ends at y=448, `:32`) and SOUTH_SIGNS (starts at 516).
  - The screen board matches the old glow box exactly.
  - The keys sit 10 mm inside the working surface edge (r=2.02, `information-desk.ts:50-51`) and 11.5 mm clear of the shortened foot. The map key colours point at the right areas.

## Findings and disposition

1. Accepted. At 8d87b9c the change affects only the cloth reins, horses' coats and dark recesses. A test checks the other finishes in each palette at the precision of their stored bytes.
2. Accepted. [The measurements](../plan.md#the-court-under-the-baked-skylight) give the photographs, the base and the two changes. Use the two photographs for the coat, DP272451 for the reins and the previous holds for the breastplate and shoulder. The two views of the chest armour and the downward reflection have new holds. No tolerance changed.
3. Accepted for verification. Before the change the replay reached .8987 of the settled brightness by two seconds. The short visit after it reached .90 in 1.938 s and the least later share was .752. Run the full visit again on the delivery build.

## Verification

Pre/post `git --no-optional-locks status --porcelain` and `git diff HEAD` matched with zero mutations.

## Round outcome

Both medium findings addressed in 8d87b9c. Seven clean browser views, six unchanged shape digests and 41 focused tests passed. The full checks and the final walk are recorded in the plan as they finish.
