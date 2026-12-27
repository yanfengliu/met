# Review 6: implementation

## Target

Met at `41cd4bc..8094b1b1fb18537dcdd97f887eaa8314be1b172f`. Performance on entry, picking, construction of the city and park, the upper Roman court and American Wing, labels, the café and the Bolton window.

## Reviewers and coverage

An independent reviewer in this session read the committed diff and its callers locally without the earlier discussion. The restriction on sending source to external reviewers from round 5 still applies. This is a static review.

## Reports

### Independent code reviewer

**Verdict — REQUEST CHANGES**

I reviewed the committed diff `41cd4bc..8094b1b` independently. Two issues need attention before acceptance.

1. **High risk — Gallery 707 has an unguarded drop.** The rear glass ends at X 88.8, leaving about 1.4 m between the balcony edge and the step wall (`src/model/roche-north/engelhard.ts:138–150`, `american.ts:113,180–187`). At floor Y 10.01, walking toward decreasing X from X 89.6, Z −137.55 appears to allow a fall to the café. `court-positions.test.ts:55–61` probes the straight rails only. Add a glass return and a walk regression across this corner, preserving stair access.

2. **Medium risk — The offline lighting still represents the previous geometry.** New balcony slabs, walls, glass and Roman gallery backing change light paths (`engelhard.ts:138–169`, `src/model/mmw/roman-upper.ts:31–42`). No light field data changed. Regenerate it with the final geometry and run `npm run light -- --check` per `docs/design/spec.md:119`. Also recheck sunlight on newly placed pedestals. `src/model/galleries/pedestal.test.ts:37–39` detects obsolete IDs but cannot detect missing ones.

I found no additional blocking issue in mirror restoration, light packing, picking, construction reuse, captions, Roman openings, stair connections, window geometry, interaction or procedural determinism. This was a static review. I did not independently run the walk, inspect rendered views, measure performance or execute tests.

## Findings and disposition

- F5, finding 1, accepted. At Z −137.39 the walker fell from the height of the balcony to the floor of the café. The return and corner post in 27ffc6f close the 1.4 m gap. The stair remains accessible.
- F6, finding 2, accepted. The field still contains the earlier walls and lamps. Repeat the full trace with the new geometry and check the list of pedestals reached by the sun before delivery.

## Verification

At 8094b1b the return was absent from the guard check. A walker starting at X 89.68, Z −137.39 ended 5.9 m below its start. On the tree committed in 27ffc6f and 128d3ea the same walker stopped on the balcony. Type checking, scoped lint and 135 tests passed. Both sides of the corner were inspected in Chrome. Changing the balcony leaves the earlier light and timing results out of date.

## Round outcome

F5 closed. See [review 7](7_implementation.md) for the new trace, the pedestal check and resolution of F6.
