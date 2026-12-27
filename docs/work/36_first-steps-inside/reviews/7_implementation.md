# Review 7: implementation

## Target

Met on main at `8094b1b1fb18537dcdd97f887eaa8314be1b172f..ac8888040cacf11cca2716f58c237fd0738b42af`. The committed changes to the galleries, case shadows, visitor behaviour and architecture. Excludes the pending light trace and further paintings.

## Reviewers and coverage

Independent local reviewer checkglass inspected the exact committed range and callers without inheriting earlier discussion. The refusal of permission to send private code to the two outside reviewers in round 5 still applies.

## Reports

### Independent code reviewer

**Approve.** No blocking regression found in the committed range `8094b1b1..ac888804`.

One documentation correction remains. `docs/design/spec.md:366` lists 180 introductions and 999 wall cards. The two open music balconies lost their introductions, and Gallery 521 gained a hanging. The revised count in `src/model/closure.test.ts:167` is 178 introductions, 1,000 wall cards and ten sloping labels, totaling 1,188.

I traced the crypt entrances, vault and stair underside, the balcony and court edges, gallery placement and sightlines, label ordering, case shadows, light texture packing and crowd behavior. The revised tests check physical clearances, both directions of travel, all 46 treads, label support and content, texture boundaries and probe addresses independently of the updated counts. I found no weakened acceptance threshold.

This was a static review of the specified commits and callers. I sampled generated records and did not run the generators, gates or browser checks.

## Findings and disposition

- F7 accepted. The two restored balconies no longer need introductions. Update the inventory of printed pieces.

## Verification

In e1ffc1c the specification accounts for all 1,188 pieces. The 1,178 vertical pieces have backing and clear the side returns, trim and frames. The ten angled labels are on their own two supports. All 65 tests in the last focused run passed. The document checks confirmed relative paths and the combined count of works.

## Round outcome

F7 closed. F6 closed at 7b3b24c. The trace with 224 rays and six bounces includes the walls, balconies and 984 lamps. The survey of all 2,332 pedestals found the same 80 reached by the beam or within 35 cm. All 79 focused tests passed. The separate visual review follows the lighting checks.
