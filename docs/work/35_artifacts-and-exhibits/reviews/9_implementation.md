# Review 9: implementation

## Target

The museum pass from `65c2e08530da8dd0e50124b665522f71b32d62c3` through `d8554401fc0fdb4bcb59cfeb19fb36166a6d253a`, including the corrected shader in `0436bd5042312266af9e741323d670ffe2af42ec`. The reviewer checked the worktree fix before the commit. Its blob is `a585e9347aa2dbb5ebae13faf1bf0ac252f0ce1d`.

## Reviewers and coverage

A fresh independent reviewer agent read the implementations and callers. The generated colour payload, the later regression test for the fix, the gallery tool and running the page were outside this static review. The two CLI lanes in round 8 gave no verdict.

## Reports

### Independent reviewer agent (verbatim)

**Approve with the reviewed correction.** Reviewed `65c2e085..d8554401` and the `relief.ts` worktree correction `14c3b1f..a585e93`.

The original shader reversed horizontal bevel lighting on Dendur’s north wall and mirrored jambs. The surface normal is in world coordinates (`src/model/finishes.ts:25`), so the horizontal tangent reverses on the opposite wall. The correction applies the projection’s direction to the horizontal slope alone (`src/model/roche-north/relief.ts:28,49,58,65,109`). This resolves the finding.

No other significant issues surfaced in the artwork, picking, walk, determinism or maintenance paths. This was a static review. I excluded the generated study payload and did not independently verify rendered pixels or runtime budgets.

## Findings and disposition

F8 from the independent reviewer was accepted. Each mirrored projection now gives the sign of its own horizontal texture coordinate. Applying it to the horizontal difference alone keeps the light on the same side of an incised stroke around the building.

## Verification

The reviewer checked the change once. The coordinator ran `npx vitest run src/model/roche-north/relief.test.ts` on the corrected source. The test checks the inserted shader text for the direction of each projection and where that sign enters the normal. The gallery worker checked both sides of the temple and the gate jambs in the rendered scene. The plan records the full gate results.

## Round outcome

Approved with F8 resolved. The limits on coverage are listed above.
