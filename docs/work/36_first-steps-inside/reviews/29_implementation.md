# Review 29: implementation

## Target

The end of the row of trees beside the south fountain. At `0096fe900d54037dd43bae55d247726620892394`, the eighth street camera in `src/viewer/avenue.test.ts` at 77 s and 126 s asked for 503,535 and 500,541 triangles. The limit is 500,000. This was the only failure in 2,062 tests in `tmp/delivery/verify96.log`. The command stopped before the other gates.

## Reviewers and coverage

Canopy175 read the trial of `src/planting/leaf-layer.ts` (blob `d5b07696afb166188c9fbfec740c6f2a8204283d`) against the shader, the construction of the tree crowns, the worker and the shared calls. I ran the tests and the browser comparison. The change landed at `2c0247d`.

## Reports

### Canopy175

No blocking findings. Above a share of 0.86 even the last leaves can return. Keep them all. Below it the spare rank covers differences in measured distance. Leaves of one shoot have the same rank. Wind still moves every corner of a collapsed leaf together. The longer index used by the second call for open park trees retains the wood through 56 m. Other trees need the fine branches out to 30 m. The new draw ranges stay within the original caps. The reviewer read the timing log without rerunning the gate.

## Findings and disposition

F21. On approach, test the change of index range even when the same two trees stay together in the same call. I added the step from 37 m to 33 m. The test also comes back to 2 m and out again.

## Verification

On the previous code the pair at 37 m drew 64% of the leaves where fewer than 45% could still show. After the change all 107 focused tests passed along with type checking, lint and the production build. Both foliage tests passed again with the 33 m check. The 24 views at five times reached 466,123 triangles and 59 calls. See `tmp/delivery/size174.log`, `size175.log`, `leaf175.log` and `expand175.log`.

The same seven cameras at 1600 by 900 with seed 1 and step 2310 used the production builds before and after the change. At the fountain, after a short move, up Fifth Avenue, outside the front and inside the hall, eight pixels in all differed by one of 255. The street, front and aerial views were identical. The inputs and images are in `tmp/delivery/shade175.json` and `canopy175-{blink172,leaf175}`. These are fixed frames. The comparison does not measure playback.

## Round outcome

Retain all visible leaves and the existing limits. Repeat the full verification before pushing.
