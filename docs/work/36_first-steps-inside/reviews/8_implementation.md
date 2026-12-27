# Review 8: implementation

## Target

The museum on main at `ac8888040cacf11cca2716f58c237fd0738b42af..896a9545682213c194d72a3cd662c6e246b8ad55`. Gallery lighting, paintings and source inventory.

## Reviewers and coverage

A fresh local reviewer (lightreview) inspected the committed changes and callers without the earlier discussion. As in [review 5](5_implementation.md), the two outside services did not receive the code.

## Reports

### Independent code reviewer

**Approve** `ac8888040cacf11cca2716f58c237fd0738b42af..896a9545682213c194d72a3cd662c6e246b8ad55`. No blocking regression or weakened acceptance threshold found.

All 62 cited IDs match a gallery record, placement and unique drawing dispatch. The three Tiffany collages take precedence over photographic treatment. The 26 grids match the bake definitions and total 579,906 probes. I independently calculated a 164 × 43 × 108 texture with 76.1% occupancy. The wall checks add coverage while preserving the doorway and packing limits.

**Low priority.** `src/model/galleries/painted/subjects.test.ts:64–67` checks for low green where the red pipe should be. Black would pass. Sample along the stem and assert red exceeds both other channels. The new subject checks directly cover 23 of the 62 works. An independent inventory test for all 62 in `paintedRows()` would catch future omissions.

Static review only. The recorded counts agree with the files I checked. I did not inspect payload strings, images or raw logs, run tests, or independently verify the reported bake, survey or visual results.

## Findings and disposition

- F8 accepted. Keep the low green check. Compare the three channels at the bowl, the middle of the stem and the mouthpiece as well. Count each of the credited records exactly once in the rows.

## Verification

With a black pipe the old check still passed at 0.152 green. The new comparisons failed at all three points. With the red stem the margins were 0.296, 0.277 and 0.315 against a lower limit of 0.16.

## Round outcome

F8 closed. The test counts the 62 frames and compares the red at three points. The focused check passed with the real atlas.
