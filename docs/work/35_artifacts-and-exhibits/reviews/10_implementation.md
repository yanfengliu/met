# Review 10: implementation

## Target

The Fifth Avenue walk, interaction, optics, Great Hall fittings, opposite street and replay in `0436bd5042312266af9e741323d670ffe2af42ec..15d41ea17e761f74368a4130eca626ce269453d9`, then the corrections in `dc72b5fb6308fe1c5ed547d79a24d03d0db28891`.

## Reviewers and coverage

After the two CLI lanes could give no verdict in review 8, a fresh reviewer with no inherited discussion read this change, its callers and the local replay results. The six blind image critiques are separate from this code review. The plan records their method and findings.

## Reports

### Independent reviewer, first report (verbatim)

**Recommendation — revise the door target before handoff.** Reviewed `0436bd5042312266af9e741323d670ffe2af42ec..15d41ea17e761f74368a4130eca626ce269453d9` and the subsequent `scripts/entrance-replay.ts` working blob `657561bbf024b297c3375b3bb4544b7b39821bfe`.

1. **Medium — aiming at the fixed jamb can open the door.** The pulls project 90 mm beyond the leaf (`src/model/lib/entrance-hardware.ts:23–33`). The invisible doorway takes the entire geometry’s depth (`src/viewer/doorways.ts:80–89`), placing it ahead of the jamb across the whole opening. A ray from `(0, 5.71, −1.10)` toward `(0.70, 5.71, −1.654)` crosses that box at X ≈ 0.631 before reaching the visible frame. Restrict the gap filler to the leaf’s depth, keeping actual pulls pickable. Test the oblique ray on the populated entrance for a null look target, plus positive seam and pull hits. The perpendicular fixture at `src/viewer/doors.test.ts:319–320` misses this case.
2. **Low — the timing check still accepts fewer than 180 moving frames.** The corrected script measures only moving draws but accepts 150 of 180 callbacks (`scripts/entrance-replay.ts:185–198,238`). Require 180 if that is the promised sample size. Confirm that a trace with 179 moving draws and one idle callback fails.
3. **Low — quick captures can mix evidence from different builds.** `scripts/entrance-replay.ts:14–15,125–139,240–244` overwrites stills and metadata in the normal output directory while retaining the previous film and player. Give quick runs their own default directory. Confirm that a full capture followed by a quick one leaves the full set unchanged.

The corrected blob fixes the original control-camera mix-up and extra counted render. The original local `run.json` reported Z −1.252 from the closed-door control, while the filmed walk ended at Z −11.452. The desk-facing ending and separate reverse inspection camera match the clarified scope. I found no added runtime network assets.

Read-only source and existing JSON review only. I did not run tests, builds, browser captures or performance measurements, or assess visual fidelity in motion.

### Independent reviewer, follow-up (verbatim)

**Approve `dc72b5fb6308fe1c5ed547d79a24d03d0db28891`.** No remaining material findings. The doorway target now stops at the leaf faces, and the regression test covers both angled jamb rays, both pulls and the centre seam. The replay saves the filmed camera before the control runs, isolates quick captures, and reports the actual moving-frame count across 180 measured ticks with the required minimum of 150. Static review only. I did not rerun tests or browser measurements.

## Findings and disposition

F9, accepted. The fitted bronze leaves supply the depth of the slab to the closed doorway used for the hit query alone. Solid triangles of the projecting pulls still take hits, including collision. A first repair applied the hinge depth to the panelled doors too and lost their raised relief in the seam check. Limiting the change to the fitted units retained the previous depths on all other doors.

F10, resolved. The requested minimum is 150 moving frames. The script now measures the actual drawn camera displacement across each of 180 intervals after warmup, counts the moving draws, checks the minimum and reports the distribution of those intervals. It retains the final pose of the 60 Hz walk and asserts that this matches the last eye recorded for that take.

F11, accepted. Quick runs now default to `output/entrance-draft/`. A caller giving an explicit `--out` owns that path.

## Verification

The new oblique pick test failed against the original box. It returned the door 0.804 m away in front of the fixed jamb. The repair passes both sides, the pull and seam checks, the existing panelled-door case and the walker suite. Together `src/viewer/doors.test.ts` and `src/walk/door-world.test.ts` passed 18 tests. The plan records the production replay, performance measurements and full verification.

## Round outcome

Approved after the repairs with the coverage limits above.
