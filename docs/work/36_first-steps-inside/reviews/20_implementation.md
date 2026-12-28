# Review 20: implementation

## Target

The failed browser checks at `68bccc9af8befa34cfe1bb3d6eac963bb29c4528` and the corrections through `ac8b2aa75b82161c610bfb4633696d8010345808`. The changes are confined to the six files under `tests/e2e/` and `src/walk/walk-lock.test.ts`. They follow the malformed door case in [review 19](19_implementation.md).

## Reviewers and coverage

Two local reviewers inspected the failed section and walk checks at the first revision. A third reviewed the combined change, first before the hint checks shared the time allowed for a page to open, then on the committed revision. The local patch for that first review is `tmp/delivery/reviewed111.txt`. The base is `68bccc9af8befa34cfe1bb3d6eac963bb29c4528`. The reader can also reconstruct that version by removing the timeout parameter from the two walking functions and from the callback passed to `open`, with both calls to `walking` using 15,000 ms. None of these reviewers ran the gates. They read the source and the first two examined the failure traces.

## Reports

### viewreset110

**Review of `68bccc9`** — The section-cut failure is a visitor arrival race. Cell 336 covers the doors and upper steps. Its luminance fell from 159.19 to 155.90 as visitors appeared and the north door opened. The other changes were confined to the plaza. The earlier one-shade opening discrepancy occurred without visitors.

Move the existing crowd readiness and stable-frame checks from `layout.spec.ts:186–194` into `helpers.still()`. Keep all thresholds unchanged. Rerun the layout and menu tests, checking that the crowd’s step and digest remain fixed through the cut.

I inspected the recorded frames and source. No edits or test runs.

### status110

The walk prompt appeared correctly from 11.474 through 16.602 seconds. It had expired by 17.259 seconds, before the page reported ready at 17.921 seconds. The test began looking at 18.447 seconds.

I recommend checking the visible prompt as soon as walking starts, alongside the existing readiness wait, then keeping the pointer and movement assertions. This preserves the six-second hint and all time limits. I sent the proposed change to the parent. No files changed or tests run.

### checkback111

Reviewed `68bccc9af8befa34cfe1bb3d6eac963bb29c4528` to the working tree across all seven requested files (+74/−27), against the design spec, query parser, frame loop and walk state.

No blocking findings. Invalid door values still warn. Both seeds check closed first-frame leaves and specific final states against rendered angles. Explicit door overrides and real pointer and keyboard checks remain intact. The shared wait preserves layout assertions and strengthens the menu comparison with crowd identity. Hint checks now run alongside readiness, with a separate six-second expiry test.

Low risk of false failures under load in `intro.spec.ts:133` and `mouse-look.spec.ts:121`. The 15-second `walking()` timeout now starts during loading, before `open()`’s 20-second scaled deadline. Consider sharing that deadline for these two entry checks. Static review only.

### checkback111 at the final revision

Static review of `ac8b2aa75b82161c610bfb4633696d8010345808` confirms the timing finding is resolved. The only change since review passes `open()`’s throttle-scaled 20-second timeout to both walk-at-load checks, preserving the 15-second default elsewhere and all assertions.

## Findings and disposition

- F20a (viewreset110) accepted. `still` now checks that the clock is held, the sky and eye have settled, the visitors have arrived and the page has stopped drawing. After turning off the section cut the test checks the same step and crowd digest before comparing the original cells with the original limit.
- F20b (status110, checkback111) accepted. The six seconds start on entering walk mode. Look for the hint when walking starts, while the existing readiness timer runs. During loading both observations use that same 20 s times the CPU throttle. After loading, preparing a walk still has 15 s. The ordinary tests of the pointer, input and the name remain. The unit test lets 359 sixtieths of a second pass with no input, then another two.

## Verification

At `68bccc9`, `verify89.log` and `nav89.json` under `tmp/delivery/` locate the cut, hint and door failures. The first version of the repair passed 20 unit tests, strict type checking, targeted lint and nine browser tests (`back110.log`). These included four door checks, both sizes of the walk title, layout, the cut and real mouse input. After sharing the readiness deadline the three affected browser checks passed again beside type checking and lint (`again111.log`). The two commits are `645774b499908bd75d8b798ab251ad7e46473d6e` and `ac8b2aa75b82161c610bfb4633696d8010345808`. No change to the page.

## Round outcome

Keep the repairs. The staircase and gallery timeouts remain separate performance questions.
