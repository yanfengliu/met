# Review 30: implementation

## Target

Visitors at conversational distance. The owner still found the faces unconvincing. Review the head in profile, the eyes as the wearer's gaze shifts, the shadow of a frame and the start of a new arm pose.

## Reviewers and coverage

Review203 read the changes from `cccd292fcea3de3f38d31d3b20fdc444c5074058` to `7ac0481b250e7aca9276ed9a1ba2b68aa8ecc5b0`, measured the actual skin and frame triangles and inspected sixteen headless captures. I made the fixes, ran the focused checks and compared the results with the same cameras. The reader did not assess playback speed.

## Reports

### Review203

A lower rim crossed the raised cheek farther out than the test reached. The earlier test also reconstructed a coarser cheek than the one on screen. Each ear had repeated points at its centre. The clear lens reflection disappeared where the wearer turned far enough to show the background through it. No blocking finding in the inspected frames.

## Findings and disposition

F22. At `13fa0c5` the deeper frame tilts about the bridge. In `src/life/wear/clearance.test.ts`, project both rims and lenses onto the actual face in the neutral pose and in a smile. On the near round face the closest lower wire sample went from 1.44 mm inside to 0.69 mm clear. The upper rim comes closer to the brow. Check both. At `af0e603` the rims of the ears run down to one point at the bowl. There used to be 40 collapsed triangles on the pair in the near mesh, 20 in the middle and 10 at a distance. The tests in `life/body/helix.test.ts` now demand positive area.

F23. The clear lens still reflects over skin only. A separate transparent pane would need its own solution for draw order with hair and the two lenses seen together in profile. In the head-on view, the frame shades the bridge and the cheek. A small reflection of the hall window split into a yellow and a violet spot on a bare forehead. At `6571403` all colours in that reflection use the same direction.

F24. At seed 31, visitor 40 changed pose at step 318. Evaluating the same instant from either side of the transition put the left wrist 60.37 mm apart. The new pose was contributing with zero weight. At `6a99896` both sides agree. See `src/life/rig/pose.test.ts`, and the fixed view at `cam=10.425,4.661,8.481,10.675,4.531,7.897` on steps 317 to 319. The wrist moves with the arm between these three different instants.

## Verification

The previous delivery at `cccd292` passed all five gates including 2,064 unit and 187 browser tests. See `tmp/delivery/verify99.log`. For the next build, `test203run.log` in that directory covers the 158 checks and sixteen views of the new portrait. `bridge206run.log` records the 266 checks, build, lint, type check and thirteen cameras with the ear and rim fixes. The latter also included a trial hand. At the right of the large picture of the speaker in the hall, that hand went too thin under the knuckles in the distance. Keep it out until it passes another comparison.

## Round outcome

The smaller triangles at the nose and lip now carry the profile in the close view. Check a second conversation at seed 31, step 227, `cam=11.97,5.64,-13.74,11.43,5.53,-14.03`. The shape of the mouth, evenness of the eyelids and the edge of the shorter hair still give the figures away. [Portrait studies](../../../research/portraits.md) gives the references.
