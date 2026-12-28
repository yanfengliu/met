# Review 9: implementation

## Target

The museum on main at `896a9545682213c194d72a3cd662c6e246b8ad55..8fbe2b3172b7d6b314a6e0e624480db0ce987fbc`. Clip the roof garden, show the column in 160 and sharpen the painting and label checks.

## Reviewers and coverage

A fresh local reviewer (review49) inspected the committed changes, callers and renders without the earlier discussion. See [review 5](5_implementation.md) for the boundary on the outside services.

## Reports

### Independent code reviewer

**Approve** `896a9545682213c194d72a3cd662c6e246b8ad55..8fbe2b3172b7d6b314a6e0e624480db0ce987fbc`. No blocking regression, weakened gate or new runtime network dependency found.

Two minor coverage gaps remain.

- `src/planting/seedling.test.ts:12–16,27–29` compares both Avenue instances without a cut and omits the clipping-plane count from the program signature. Dropping `cut` from the precompile call at `src/viewer/viewer.ts:134` would escape this test. Pass a `SectionCut` to both instances and compare plane counts, including the Cantor variant.
- `src/model/galleries/painted/subjects.test.ts:34–56` verifies all 62 atlas entries, but removing the `490567` drawing at `cubist-tables.ts:171` would still pass this inventory check and show a generic still life. Check the custom drawing dispatch for every credited ID, or add a subject-specific check for the pipe rim and bowl.

I inspected the exact diff, callers, design rules, existing full-resolution roof comparisons, four artwork renders, and both Gallery 160 views. The cut removes the floating trees and their shadows. The column and platform fit in both views. I independently counted 11,868 sheet pieces in 75 pairs. No browser, tests, fresh captures, or external review services were run.

## Findings and disposition

- F9a accept the need to compare the plane counts. Use the same path as the page to prepare the two instances.
- F9b accept the need to test dispatch separately from atlas membership.

## Verification

In an archive of 8fbe2b3 with the new checks, leaving off the plane in the seedling alone changed its program signature. Removing the special drawing for 490567 gave the same painting as its fallback, with none of the channels different. Both tests failed. With both restored at 3172445 and 7e59f58 all 25 checks of the two avenues, the section cut and the subjects passed. The full type check and lint on those five files passed.

## Round outcome

Approved. Both additional checks are in place. The coordinator ran the full suite at the reviewed revision, including all 186 browser tests. The next full suite will include the two new checks.
