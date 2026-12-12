# Review 2: implementation

## Target

F0 and the related build repairs on `0abd8976810596fa46054ed445df82a931b67efe`. The staged tree was `0734ddd77a2d963d44efaff01d012ef2ed800450`. Use the `repaired` inputs in [round 1](1_implementation.md) with `6df073c416751d88e41209fe1c37454bba898eab` to recover this tree. After review, browser testing led to two further changes outside F0. The gallery picker now follows the exterior presets so Tab and Enter still select the first preset. The local server omits inline source maps for generated data alone.

## Reviewers and coverage

- Tree mutation audit: PASS (git status and git diff HEAD unchanged)
- **codex** (KEEP): model `gpt-6.2-sol` · effort=max

## Reports

### codex (KEEP)

**F0 is fixed in `0734ddd`.** The numbered-gallery step sets `requiresCompleteBuilding`. Solo selection omits it while keeping the requested chapter and `site`, and the viewer builds its timeline from that selection. [src/model/galleries/steps.ts:65](../../../../src/model/galleries/steps.ts#L65), [src/build/select.ts:16](../../../../src/build/select.ts#L16), [src/main.ts:62](../../../../src/main.ts#L62)

The unit check derives the expected omission independently of the flag for every chapter and checks the full sequence. The browser check opens the exact failing URL and verifies that the plaza chapter remains, the display step and gallery picker are absent, and startup is clean. [src/build/sequence.test.ts:99](../../../../src/build/sequence.test.ts#L99), [tests/e2e/gallery.spec.ts:59](../../../../tests/e2e/gallery.spec.ts#L59)

Coordinate rounding preserves `facing`, and the supplied comparison confirmed all 13,241 Float32 display matrices were identical. Production chunking groups the same statically imported data for independent caching without changing step selection. The reported largest chunk is 943 kB. Verification here was source-only. [scripts/met-place-run.ts:15](../../../../scripts/met-place-run.ts#L15), [vite.config.ts:30](../../../../vite.config.ts#L30)

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F0 | The numbered displays relied on missing chapters. | Fixed. The complete model still contains every gallery display. | The selector and the actual chapter URL are covered. The browser test for Tab and Enter failed at the next stage and passed after moving the new control. |

## Verification

Rebuilding generated a total of 4,026 new displays, including the walk-in room, and 355 gallery visits. Shorter decimal coordinates left all 13,241 Float32 display matrices unchanged. The sampler reused all 1,225 matching grids without writing a file. The largest production JavaScript file is under 943 kB. The review reports use repository-relative links.

On the delivered code, `npm run verify` passed with 789 unit tests and 95 Chrome tests. Five Windows-only checks were skipped. Concurrent work pushed two door readings and some unit timings over budget during verification. The separate `npm run budgets` run passed all checks, including 2,648 ms to ready, 59 ms to build the collision world and 12.12 ms with GPU synchronization through the open entrance. The closest walking render took 16.57 ms against the 16.7 ms limit. Walking and route tests passed three consecutive runs each at normal speed and at fourfold slowdown. The two unthrottled route budgets were skipped in each slowed run. The original and repaired sources were recovered byte for byte, including regeneration of the original placement file.

## Round outcome

The available reviewer confirmed F0 is fixed. No further material findings were raised. Claude remained unavailable.
