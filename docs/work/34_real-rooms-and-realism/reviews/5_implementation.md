# Review 5: implementation

## Target

Codex checked the F4 repair on `2419732bce7c102591fb7a60f564e3a340b91784` from `9cbcbc07da0bcd45b7887bc3e59ab444c2e576a6` to `af798e0bca4396759f59a3c603698284d5f7ba0e` in `met`. The latter is the tree of `4c8875b2c70f4d82153a7b36475ffcbc2f1e56ff`. The only changes since [round 4](4_implementation.md) are `src/viewer/environment.ts` and `src/viewer/environment.test.ts`.

## Reviewers and coverage

- Tree mutation audit: PASS (git status and git diff HEAD unchanged)
- **codex** (KEEP): model `gpt-6.2-sol` · effort=max

## Reports

### codex (KEEP)

**Approved. F4 is fixed.** Either extension alone enables PMREM. With neither, the hemisphere light retains its 1.95 fallback intensity. [environment.ts:127](../../../../src/viewer/environment.ts#L127), [PMREM branch](../../../../src/viewer/environment.ts#L142), [fallback](../../../../src/viewer/environment.ts#L150)

The test covers either extension alone, both together, half-float plus texture sampling, sampling alone, and no extensions. [environment.test.ts:9](../../../../src/viewer/environment.test.ts#L9)

Three.js queries the half-float extension, and PMREM uses a half-float RGBA target. [WebGLExtensions.js:36](../../../../node_modules/three/src/renderers/webgl/WebGLExtensions.js#L36), [PMREMGenerator.js:295](../../../../node_modules/three/src/extras/PMREMGenerator.js#L295)

Verified by source inspection only.

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F4 | [Half-float rendering support.](#codex-keep) | Fixed. Either renderable colour extension preserves reflections. Texture sampling support alone is insufficient. | The extension combinations in `environment.test.ts` and the no-float Chrome test pass. |

## Verification

Pre/post `git --no-optional-locks status --porcelain` and `git diff HEAD` matched with zero mutations.

The coordinator ran the extension test together with the revised materials and sculpture checks. `npm run verify` passed with 803 unit tests and 100 Chrome tests. Four unit tests and one browser test require Windows. The walking and route suites passed three times each at 1× and 4×. The two unthrottled route timing tests skipped on each slowed run. Concurrent builds disrupted earlier timing runs. In a quieter interval `npm run budgets` passed the unit checks and all seven Chrome checks with the original limits. The model was ready in 2,061 ms. The longest measured GPU-synchronised mean on a walk was 16.49 ms on the plaza.

## Round outcome

Approved for the requested F4 check. No open findings from this rendering review.
