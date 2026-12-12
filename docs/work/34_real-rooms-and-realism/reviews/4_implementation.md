# Review 4: implementation

## Target

Codex checked F1–F3 in `met` on `2419732bce7c102591fb7a60f564e3a340b91784`, from `6e1dd3f1fc2f7b70c47669913c87a5b5ca7df256` to `9cbcbc07da0bcd45b7887bc3e59ab444c2e576a6`. See the `round4` map in [exact recovery](3_implementation.md#exact-recovery).

## Reviewers and coverage

- Tree mutation audit: PASS (git status and git diff HEAD unchanged)
- **codex** (KEEP): model `gpt-6.2-sol` · effort=max

## Reports

### codex (KEEP)

**Approval withheld.** The staged index matches `9cbcbc07`. The three original failures are addressed, and F2 introduces a material regression.

- **F1.** The contact pass blends haze after ACES and sRGB conversion, so fully hazed ground reaches the sky’s horizon colour. Scene fog is restored for direct rendering. [contact-shading.ts:121](../../../../src/viewer/contact-shading.ts#L121) · [contact-shading.ts:188](../../../../src/viewer/contact-shading.ts#L188)
- **F2.** PMREM is skipped when neither extension is available. The guard also removes working reflections and raises hemisphere fill on WebGL2 implementations that render `RGBA16F` through `EXT_color_buffer_half_float` alone. Three already enables that extension. The regression test masks both extensions together, so it misses this case. [environment.ts:137](../../../../src/viewer/environment.ts#L137) · [WebGLExtensions.js:36](../../../../node_modules/three/src/renderers/webgl/WebGLExtensions.js#L36) · [lighting.spec.ts:110](../../../../tests/e2e/lighting.spec.ts#L110)
- **F3.** Lower tessellation preserves the pose assignments and capped construction. The reported 493,565 triangles satisfy the existing 500,000 limit. [sculptures.ts:25](../../../../src/model/collection/sculptures.ts#L25) · [sculptures.ts:201](../../../../src/model/collection/sculptures.ts#L201) · [mmw.test.ts:162](../../../../src/model/mmw/mmw.test.ts#L162)

This was a read-only source check. The test results and triangle count are as reported.

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F1 | [Fog colour at the ground edge.](#codex-keep) | Fixed. The sky and fog agree after tone mapping. | The Chrome horizon check passes. |
| F2 | [Reflection allocation when neither format is supported.](#codex-keep) | Fixed. With both extensions disabled the viewer skips PMREM. | The Chrome allocation check passes. |
| F3 | [Geometry budget for the Roman wing.](#codex-keep) | Fixed. The wing is within budget with all seven poses retained across the two courts. | The wing and individual sculpture tests pass. |
| F4 | [A GPU with only the half-float extension loses reflections.](#codex-keep) | Accepted. PMREM needs a renderable half-float target. Either extension provides one. | Accept either extension and exercise the combinations in the unit suite. [Round 5](5_implementation.md) checked this change. |

## Verification

Pre/post `git --no-optional-locks status --porcelain` and `git diff HEAD` matched with zero mutations.

The browser tests reproduced the two original renderer failures, then passed. A separate unit test now exercises the supported and unsupported combinations, including half-float alone.

## Round outcome

F1–F3 resolved. Approval withheld for F4, sent to [round 5](5_implementation.md).
