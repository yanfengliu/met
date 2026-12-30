# Review 31: implementation

## Target

Faces during speech and hand contact with the ticket screen and the map. Look also at the timeouts on the park and the live opening.

## Reviewers and coverage

Critique209 checked the hand changes through `026869d5e730a3cbdd76baad459155e896209e55`. Read236 checked the next 74 files as a group. To identify that version use `cccd292fcea3de3f38d31d3b20fdc444c5074058` with the paths and hashes in `tmp/delivery/data-casessun236.json`. The corresponding files on main run through `be6ecada5754d78af6d965b6b3bf836994bfe75b`. I checked the trial against the checkout line by line, then compared fixed views at the same seed and step. Read239 checked all 75 files in `data-casesmove237.json` through `a7f903481daed85197b7a123416b856d590b207d` and compared nine pairs at 1920 by 1350. The reviewers did not assess continuous motion.

## Reports

### Critique209

One resolution of the finger missed a button that still lit up. A grip drawn with the fingers on opposite sides of a sheet could put the rest of the hand through it.

### Read236

The sixth set of parameters for the look and the fourth for the changing expression agreed with their uses. A rising brow on the inside of the top wire could still carry a reflection past it. A build error in the page could be lost behind the capture script's 90 second wait for a picture.

### Read239

A three-component varying used for the moving face could cost one row too many with six shadow maps on a small implementation. At the temple of the bearded wearer of a crew cut all 90 sampled half-opacity tips now sit under the skin. The separate strand hanging over the cheek of the woman speaking on the steps has gone.

## Findings and disposition

F25. At seed 1, step 176 the distant finger was 30.68 mm from the screen. At `d7bfc7c` the index stays extended at all three distances. The test measures its end against the glass, the place and brightness of a button, the other end of the stroke and the start of the pause. At seed 4, step 60 the two wrists of visitor 143 now follow the same page. Check both sides at `cam=16.13,6.108,-6.871,15.432,5.287,-6.41` and `cam=15.067,4.884,-6.589,15.438,5.284,-6.408`. See `rig/tickets.test.ts` and `body/grasp.test.ts` in `src/life/`.

F26. Both sight lines used to miss a passer-by looking up from another tread. At `972a861` the walker supplies all three coordinates. The check projects the two gaze directions back into the world from the final pose. A reset clears both remembered positions even when their weights are zero. See `draw/passing.test.ts`.

F27. Light incident at 14.9 mm above eye level could show up outside a wire at 17 mm after a 2.5 mm rise. In the second trial project from the moving face and leave pigment attached to the unposed surface. Compare seed 31 at steps 21, 72, 234 and 57 in `tmp/delivery/rim237-sun236/` and `rim237-move237/`. The far edge of a lens seen against the wall still has no reflection. Keep the separate fix for reporting a failed capture for a later test.

F28. Pass the three extra coordinates in the unused fourth components of the three columns of the head frame. In nine comparisons the largest difference on the foreground face was at most three levels in blue. The only larger change was at x 549–554, y 959–960 in the Fifth Avenue view at step 21, on a map in the distance. The new folded guide at `d6a2051` uses the museum outline for a pair of diagrams, original lettering on both sides and lines in place of the smallest print. Its close version adds no drawing pass. The desktop comparison does not test a device at the lower limit.

F29. Keep the improvement in profile. The crew cut's fade is now hidden by 0.27 to 0.93 mm at those 90 points. The reader's hair also crosses the top of the ear. Follow up on the finished head. The earlier check used the default girth and length for the hair.

## Verification

The full run at `026869d` passed 2,204 unit tests, type checking, lint and the build. 185 of the 187 browser checks passed. `lighting.spec.ts` timed out at the park and `links.spec.ts` at the live opening. The last linked program on 17 recorded openings was for the Lehman rooms. At `be6ecad` the two loops there use uniform bounds. The pyramid, gallery and ivy pictures matched byte for byte. On the carpet the largest change was one level in green or blue. Early linking of a separate program did not bring a consistent saving. Keep it out. There was substantial other load on this machine.

See `tmp/delivery/looks236.log` for the 329 focused tests, type checking, lint, builds, comparison pictures and five short sequences. See `surface237.log` for 332 checks, nine repeated views and four additional frames of raised brows behind glasses. At `0071204` the code compares line for line with all 77 trial files in `data-caseswire239.json`. The trial passed 334 tests, type checking, lint and a production build. See `book239.log` and `linked239.log`. Rerun the full checks before pushing.

## Round outcome

In the cast the mean widths across the visible lip changed from about 49.3 to 54.0 mm for men, 43.5 to 49.5 mm for women and 30.4 to 43.5 mm for children. See [the reference values](../../../research/portraits.md). The upper lip and teeth still travel together too much. The tip of the nose, its shadow, the child's jaw and a long fixed look are the clearest remaining problems at half a metre.
