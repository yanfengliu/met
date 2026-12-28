# Review 10: implementation

## Target

The museum on main at `8fbe2b3172b7d6b314a6e0e624480db0ce987fbc..d6789b22c79035ab4dcf849e5dc211388669e114`. The opening camera and its programs, visitors at ticket machines, park foliage, the entrance ornament, printed cards, nine artworks, field lighting and the two checks from [review 9](9_implementation.md).

## Reviewers and coverage

A fresh local reviewer (review61) inspected the committed range without the earlier discussion. [Review 5](5_implementation.md) records the restriction on external review. A separate reader checked the 36 resize pictures at full size.

## Reports

### Independent code reviewer

**Approve** `8fbe2b3172b7d6b314a6e0e624480db0ce987fbc..d6789b22c79035ab4dcf849e5dc211388669e114`. No blocking regression found. Three nonblocking coverage gaps remain.

- **Medium** — `src/life/rig/tickets.test.ts:33,61–68` accepts contact anywhere on the screen. `src/life/draw/tickets.ts:19` lights the top button from the planned reach, independently of the fingertip’s measured position. A tap on Members could still light Get tickets and pass. Project the closest skinned fingertip into the button bounds at `src/model/hunt/hall-print.ts:380` and compare contact with the same frame’s light across all three kiosks.
- **Low** — `src/viewer/opening.test.ts:83–92` checks the stand-ins alone. Deleting or delaying `drawn(windowPrograms())` at `src/viewer/page-model.ts:46` would pass. Capture the first `drawn` call from `pageModel` and assert both programs arrive before any step.
- **Low** — `src/viewer/avenue.test.ts:153–167` checks the shared value. Replacing `LEAVES.parkFar` with `0` at `src/model/site/materials.ts:125` would still pass and lose distant crowns in cuts. Verify the park shader’s `massFar` binding through cut, floor and All transitions.

The supplied logs report 2,781,661 model triangles, 218,339 below the limit, and passing focused checks. I reviewed the diff, callers, field metadata and logs only. I ran no tests or browser sessions and cannot independently confirm visual quality or timing budgets.

## Findings and disposition

- F10a accept. Check contact over the intended control and compare the measured distance to the display response.
- F10b accept. Check the order at the point where the model collects the first programs.
- F10c accept. Observe the material used in the park under all three conditions.

## Verification

At d6789b2 the last 49 focused checks in eight files, strict type checking and lint on the changes passed. The 36 images include the starting frame and return. Each showed the door clear of the nearest tree and street fixtures. The timing check could find no quiet period in four minutes.

## Round outcome

Approved. All three test improvements remain to be confirmed along with full verification and timing.
