# Review 21: implementation

## Target

The Met visitor changes from `4dc28e8f1de9e3210620e164e0e7bc999f2c11bc` through `5692ba3d93939fac7931c133080ef1a3401f9492`, then hair and the seated pose through `54bf40b391eb35b72984d6e41492d3aaceb88c3d`. The first range covers speech, both hand sizes and the museum clock. The second covers locks, the hair shell and the lap.

## Reviewers and coverage

Two independent local readers inspected the changes and the earlier checks. The second reader also compared full-size pictures. Neither ran a new browser or integrated gate for these reports. The earlier permission limit on external review remains in place.

## Reports

### checkhead122

Reviewed `4dc28e8..5692ba3d93939fac7931c133080ef1a3401f9492`. No seed, pause, step or restart regression found. The clock rounds only the displayed fraction and preserves the full accumulator.

**Medium.** Folded speakers now retain a pose with pre-existing sleeve intersections (`src/life/sim/manners.ts:123–138`, `src/life/rig/stance.ts:46–49`). The earlier seed 1 probe measured a 43 mm hand penetration and 47 mm forearm overlap on visitor 131 at tick 480. Remeasure on the combined build. The committed test checks speech and arm state only.

**Low.** Phone tests cover the gripping hand and gaze, leaving supporting-hand contact and clearance during transitions unverified.

All seven changed files matched their respective isolated test copies. Focused runs passed 74, 76 and 90 tests. No integrated gate or browser run was part of this review.

### review124

**Medium** — Both sleeves still intersect the shorts by an estimated 18–21 mm. The new pose clears the bare knee and keeps the hands at least 72.8 mm from the shorts in the two measured frames. Add a posed-mesh check covering raised knees and different builds. Existing `elbows` tests use medium figures with both feet down.

No hair blocker. The fringe tapers at both temples, and the bob curves around the jaw. I inspected the exact two commits, native 1600×900 comparisons, and existing logs. `fresh118` recorded 76 passing checks after the initial failure. I ran no new tests.

## Findings and disposition

- F21a (checkhead122) accepted. A speaker can keep a folded stance for seconds at a time. Adjust the fold to leave room for both forearms and the cloth. Measure the hands against the sleeves through speech.
- F21b (checkhead122) accepted. Trace the support hand during the change of grip and check for both gaps and contact with the other hand.
- F21c (review124) accepted. Distinguish an elbow resting on cloth from a sleeve crossing a bare knee. The follow-up measurement of the seated pose exposed a new intersection with a raised right knee. Keep both sides of that pose in the check.

## Verification

The focused checks, type checks, lint and builds are in `speaking118.log`, `shutter116.log`, `steady108.log` and `fresh118.log` under `tmp/delivery/`. These are separate builds on the way to the reviewed revisions.

The first checks for the speaker, half step and fringe each failed before the change. Adding intervals for a 144 Hz display left one held pose at 0.5000000000000002 of a step. The comparison now gets the same picture fraction at 60 and 144 Hz. The full remainder still goes to the next step. The lap measurement used the two poses in `arc106.log` at steps 362 and 381, with the same version of `lap.ts` as `54bf40b`.

## Round outcome

Keep the timing and hair changes. Test the three limb contacts before signing off the poses.
