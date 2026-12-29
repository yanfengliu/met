# Review 25: implementation

## Target

The museum on `main`. Review150 read the visitor changes from `6be3f63` through `20d2c7e500f7c335ee926aa36b2a8712e421cdb8`. This includes both kinds of bag, the sleeve corrections up to `dc8a648`, the hand shapes, the seated reach, hair, eyes and ears. The separate checks below identify the other revisions.

## Reviewers and coverage

Local independent readers checked the code, poses and Chrome captures. The external review client remained unavailable under the earlier permission decision. The picture checks used the installed Chrome at 1600 × 900. A check of a still can establish contact at that pose only.

## Reports

### Review150

**Low, `src/life/rig/handle.test.ts:93–102`** The contact test builds `GRIPS.canvas` directly. Reverting the grip selection in `cast/dress.ts:138` to `round` would leave this test green. Assert each tote carrier’s actual arm part uses `canvas` or derive the tested hand from that part. I confirmed all ten current carriers use `canvas`.

**Low, `src/life/rig/backpack.test.ts:18–25`** Both fixtures use men in short sleeves at the nearest detail level. The separate women’s and jacket adjustments in `rig/stance.ts:156–170` can regress undetected. Include a woman in a jacket and a knit, such as visitors 66 and 113, and check the middle level.

No functional or determinism regression found in the visitor diff from `6be3f63` through `20d2c7e`. The added bag projection runs at mesh construction. Review covered source and cast assignments only. I didn’t run gates, inspect rendered frames, or measure performance.

### Carry144 on the fitted tote at `af65f53`

Reviewed all 12 native pairs. No visible missed tote grip or fingers piercing cloth in the 11 unobscured views. Visitor 154’s hand is hidden.

### Carry144 on the backpack at `9e488bb`

Reviewed all eight native pairs. No visible new clipping or missed grip in the seven assessable views. Visitor 156’s hand is obscured. The thumbs still sit slightly open, especially on 66 and 153, giving a loose hold. A small pre-existing dark elbow crease remains on 153.

### Leaf142 on the park at `6e1676d`

**Accept leaf147.** All 12 full-resolution comparisons show the 30 m branch loss corrected. At 51 m, a few left-side pine tips briefly look unsupported as fine branches taper earlier. Both versions show that gap by 54 m. No new major discontinuity appeared through 58.5 m.

## Findings and disposition

- F9 from Review150. Check the arm part assigned to every tote carrier before measuring the curl.
- F10 from Review150. Exercise both near and middle detail for the tee, shirt, hoodie, knit and both jackets. The red controls on the first two had missed the strap by 6.8 and 5.8 mm.
- F11 from Carry144. Keep a loose thumb. Finger contact is visible in the side view, though this grip does not model pressure or the weight of a load.
- F12 from Leaf142. Keep the middle branches of the sparse tree until 56 m. The earlier transition lost an entire fork. Other trees still thin at 24–30 m.

## Verification

A minute each at seeds 1 and 31 produced 36,020 tote poses. The largest drift of the carrying hand relative to the handle was 0.01 mm, including when the other hand went in a pocket. Compare `tmp/delivery/toteCams143-nape141` and `toteCams143-fit146` at `p95-1.6--45.png`. For the collar compare `p154-1.35--60.png` in `gripPack146-tote144` and `gripPack146-deep148`. The focused run passed 84 checks. All twelve park pairs used the same paused times and cameras.

At `b1ff0a1`, step 705 of seed 31 in Chrome, an elbow on the steps clears the shirt beside it by 5 mm. The neighbours can still touch in later frames. Across 705,796 sampled bare-arm poses in Node, none bent as far as 145°. The deepest bend with long sleeves was 149°. At `791cb77`, measuring the edge of the hair at the back of the head over a four-pixel span gave a 95th percentile deviation of 3 px, down from 10.5 px. The ear check at `20d2c7e` casts 540 rays over both sides of ten heads at three drawing distances.

The floor reflection at `dd1befc` skips 28 to 67 draws in three Great Hall views. Across two of these views and the Roman Court, all three final pictures matched exactly. Only the view at the doors differed in the raw reflection. One blue value changed by 0.00000191. The two suites passed ten tests.

At `96bb6af` the two changes requested in review passed with 88 checks in 15 files. The hands of six visitors in different outfits reached the straps to within 1.95 mm at both distances. The check of the arms selected for the canvas grip covers all ten carriers.

At `bf977be` nine of the 165 visitors got a different face or haircut, using the same 161 parts. All three new checks failed first. The second run passed 85. Cast148 read ten pairs including the two silver heads sitting together and the visitor in glasses. At `bc38abf` the lower lip caught the light in two of the eight comparisons read by Complexion148. The change is small during a vowel. The focused run passed 93 checks. At `3c2b796` a visitor raising an arm at step 305 of seed 31 had six pixels of skin through the cuff at the middle distance. The revised sleeve had none. The focused run passed 90 checks.

The last two fixes ran together against `96bb6af` in `tmp/delivery/two153.log`. The three new cases failed before and all 111 checks in 19 files passed after. At `6f7188f`, step 1273 of seed 1, the sharpest change in direction on the front of the child's knee dropped from 58° to 37°. In the six knees measured in the three saved poses there were no crossings between separate rows of skin. A crease is still visible in shadow behind the knee. Compare `guest27-1273-0.png` in `tmp/delivery/sit146/check-leg146` and `check-bend152`.

At `a09bbdc` the folded collar stays behind the hair in all twelve combinations of pose and detail. The least clearance at the 90 places on each nape is 1.5 mm. All eight pairs were checked by Cast148. Compare `p64-1.23--170.png` and `p119-1.34-172.png` in `tmp/delivery/cast148/round151` and `clear152`. A small notch in the neighbouring brown sleeve at the left in the picture of visitor 118 remains.

## Round outcome

Keep the fitted handles and the revised elbows, cuffs, knees and hair. The cases exercise contacts on the intended visitors. They do not preclude overlaps on other turns. The gallery with 111 pictures passed link and keyboard checks in Chrome at widths 1600, 768 and 390 in `visual153.log`. The full test and cost runs are separate from these comparisons.
