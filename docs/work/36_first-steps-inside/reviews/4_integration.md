# Review 4: integration

## Target

The Met browser and geometry repairs in `a8e6dff..6066d179fe35f00fd4755ea1d3480327e35081ee`, including the Gallery 822 view, sight and closure tests, the restored roof, and tests of the menus, lighting, floors, detail and walking controls.

## Reviewers and coverage

An independent Codex reviewer with no earlier discussion inspected the committed source after the two command-line reviewers abstained. Static review only. The generated placement numbers and image comparisons stayed with the integrator.

## Reports

### Independent code reviewer

The optimized down-ray formula matches the installed Three.js Ray.intersectTriangle branch term by term. Guard, edge fallback, normalized facing, sight ranking and fixed-axis projections remain equivalent. The gallery generator keeps support, body clearance, 6 m picking and the Gallery 822 center-click and walk assertions.

One small coverage gap at src/model/hunt/hunt.test.ts:113–115. The three test X coordinates (-22, 30, 35) exercise two of the three restored lead slabs. Dropping just the cross-hall slab from src/model/hunt/roof.ts:24,38 leaves every new probe unchanged. Add one independent point at (0, 20.475, -63) in a 20.45–20.50 skin, ideally restricted to palette.roofLead, and verify that excluding only the central slab fails. No runtime defect found. The historical comment src/viewer/floors.ts:68 still says the lower Grand flight is cut, although the new controls are correct.

## Findings and disposition

- F3 accepted. At e96ec37 the test requires lead on all three roofs and checks the central 9.4 m by 4 m of the cross hall. It keeps the three original test patches under the office views.
- F4 accepted. The Main floor comment now identifies the upper flight.

## Verification

In a separate source snapshot at 6066d17 with the new check, excluding only the slab across X zero failed the assertion for the cross hall. Restoring the centre slab passed. The Hunt test and the floors file passed ESLint.

## Round outcome

The additional test covers the sheet the camera checks missed. No runtime change was required.
