# Review 3: implementation

## Target

The review covered the staged rendering and collection changes in `met` on `2419732bce7c102591fb7a60f564e3a340b91784`, tree `6e1dd3f1fc2f7b70c47669913c87a5b5ca7df256`. Both lanes received the same code and scope. Claude could not authenticate. Codex checked the renderer, controls, collection, catalogue sources and test coverage.

### Exact recovery

Start with the files of `4c8875b2c70f4d82153a7b36475ffcbc2f1e56ff`. The following Node module reconstructs the two reviewed inputs in memory. Each map contains every difference from that commit. A null value means the file was absent. The coordinator checked both the path lists and the file contents against the two Git trees.

```js
import { execFileSync } from 'node:child_process';
const revision = '4c8875b2c70f4d82153a7b36475ffcbc2f1e56ff';
const read = (path) => execFileSync('git', ['show', revision + ':' + path], { encoding: 'utf8' });
const files = new Map();
function restore(path, index, count, ...rows) {
  const text = files.get(path) ?? read(path);
  const lines = text.split('\n');
  lines.splice(index, count, ...rows);
  files.set(path, lines.join('\n'));
}
files.set('src/viewer/environment.test.ts', null);
restore('src/viewer/environment.ts', 141, 1, "  const reflections = renderer.extensions.has('EXT_color_buffer_float');");
restore('src/viewer/environment.ts', 124, 5);
const round4 = new Map(files);
restore("docs/design/spec.md", 268, 1, "- **Rendered detail.** `tests/e2e/lighting.spec.ts` reads the contact shadow over a picture frame, including after a resize, compares it with the direct renderer, and measures Gallery 600's wall colour, floor grain and painting detail. Unit tests cover the shared finish program, seeded tile, bouquet and sculpture solids, fountain arcs, sampled works and their source digests.");
restore("docs/design/spec.md", 92, 1, "The uncut viewer draws the sun, sky, step lights, reflections and hemisphere fill into a multisampled linear colour buffer with depth on GPUs that support it. The contact shading pass reads the current frame's depth, estimates how much of the hemisphere is blocked by nearby surfaces, and darkens creases before ACES tone mapping and sRGB output. It has no frame history. Cut views use the direct renderer so the flat cap colour and its depth test stay exact. The direct renderer is also the fallback without four-sample float colour and depth support, or above 3,840 × 2,160 drawing-buffer pixels in area. This limits the extra buffers to roughly 500 MiB. Contact shadows use only visible depth and fade out in the distance.");
restore("src/model/collection/sculptures.test.ts", 62, 6);
restore("src/model/collection/sculptures.ts", 188, 1, "  carve(b, [[0, 0, 0, rx, rz], [24, 0, 0, rx, rz], [33, 0, 0, rx - 8, rz - 8]], 32);");
restore("src/model/collection/sculptures.ts", 133, 1, "      [361, 120, -39, 44, 43], [445, 99, -28, 44, 44]], 18, 4);");
restore("src/model/collection/sculptures.ts", 102, 1, "    ], [11, 15, 14, 16, 19, 17, 18, 16, 11], 8);");
restore("src/model/collection/sculptures.ts", 96, 1, "  for (let i = 0; i < 3; i++) {");
restore("src/model/collection/sculptures.ts", 94, 1, "  carve(b, [...hem, [437, -15, 3, 115, 87], [507, -22, -6, 110, 82], [548, -23, -7, 102, 77], [588, -16, -4, 84, 60]], 36, 9);");
restore("src/model/collection/sculptures.ts", 82, 3, "    [464, -22, -6, 77, 57], [507, -26, -9, 100, 72], [552, -21, -5, 93, 69],", "    [598, -14, -3, 80, 56], [641, -8, -5, 84, 61], [687, 1, -9, 99, 72],", "    [728, 9, -7, 109, 77], [760, 13, -8, 119, 67], [781, 15, -12, 106, 58],");
restore("src/model/collection/sculptures.ts", 69, 7, "    [29, 0, -2, 46, 53], [47, 0, -4, 40, 47], [60, 0, -5, 23, 32],", "  ], 20);", "  carve(b, [[-22, 0, 50, 8, 5], [-17, 0, 55, 10, 13], [-9, 0, 54, 7, 10], [12, 0, 49, 6, 5]], 8);", "  for (const s of [-1, 1]) limb(b, [s * 43, -17, -3], [s * 45, 10, -6], [4, 9, 9, 5], 8);", "  carve(b, [[-23, 0, -32, 32, 23], [4, 0, -21, 50, 41], [25, 0, -4, 51, 61],", "    [43, 0, -6, 53, 57], [60, 0, -9, 41, 46], [72, 0, -9, 23, 26], [76, 0, -9, 9, 11]], 24, 7);", "  if (bun) carve(b, [[11, 0, -69, 16, 16], [32, 0, -70, 35, 31], [52, 0, -66, 30, 24], [63, 0, -59, 15, 12]], 16, 5);");
restore("src/model/collection/sculptures.ts", 66, 1, "    [-51, 0, 28, 12, 19], [-45, 0, 19, 24, 34], [-39, 0, 12, 32, 38],");
restore("src/model/collection/sculptures.ts", 58, 1, "  carve(b, [[-30, 0, 33, 31, 73], [-19, 0, 34, 32, 75], [-8, 0, 15, 28, 51], [11, 0, 0, 20, 24]], 12);");
restore("src/model/collection/sculptures.ts", 56, 1, "  carve(b, [[y - 28, x, z, 14, 14], [y - 13, x, z, 29, 30], [y + 7, x, z, 31, 32], [y + 22, x, z, 23, 25], [y + 30, x, z, 11, 11]], 10);");
restore("src/model/collection/sculptures.ts", 53, 2, "  limb(b, hip, knee, [42, 57, 56, 51, 47, 39, 33, 30], 12);", "  limb(b, knee, ankle, [31, 32, 38, 36, 28, 22, 18, 20]);");
restore("src/model/collection/sculptures.ts", 48, 2, "  carve(b, [[y - 22, x, z, 9, 9], [y - 12, x, z, 20, 20], [y, x, z, 23, 23], [y + 13, x, z, 19, 19], [y + 22, x, z, 8, 8]], 8);", "  limb(b, wrist, fingers, [14, 20, 19, 16, 8], 8);");
restore("src/model/collection/sculptures.ts", 45, 2, "  limb(b, shoulder, elbow, [23, 39, 36, 31, 32, 27, 22]);", "  limb(b, elbow, wrist, [22, 28, 26, 21, 17, 15]);");
restore("src/model/collection/sculptures.ts", 39, 1, "function limb(b: MeshBuilder, start: V3, end: V3, radii: readonly number[], sides = 10): void {");
restore("src/model/collection/sculptures.ts", 17, 1, "function carve(b: MeshBuilder, profile: readonly Section[], sides = 16, pleats = 0): void {");
restore("src/viewer/contact-shading.ts", 179, 11, "    renderer.setRenderTarget(this.room);", "    renderer.render(scene, camera);", "    renderer.setRenderTarget(this.contact);", "    this.estimate.render(renderer);", "    renderer.setRenderTarget(null);");
restore("src/viewer/contact-shading.ts", 168, 2, "    if (width * height > MAX_PIXELS) {");
restore("src/viewer/contact-shading.ts", 162, 1, "      uniforms: { ...uniforms, roomLight: { value: this.room.texture }, contact: { value: this.contact.texture } },");
restore("src/viewer/contact-shading.ts", 151, 1);
restore("src/viewer/contact-shading.ts", 149, 1, "  private readonly contact = new WebGLRenderTarget(1, 1, { ...filtered, depthBuffer: false });");
restore("src/viewer/contact-shading.ts", 144, 1, "// 62 bytes per drawing-buffer pixel. Keep this below 512 MiB even on a Retina display.");
restore("src/viewer/contact-shading.ts", 121, 7);
restore("src/viewer/contact-shading.ts", 116, 2, "    if (texture(roomDepth, uv).r < 1.) {");
restore("src/viewer/contact-shading.ts", 81, 1);
restore("src/viewer/contact-shading.ts", 59, 1, "    const int count = 24;");
restore("src/viewer/contact-shading.ts", 5, 1, "import { DepthTexture, HalfFloatType, NearestFilter, ShaderMaterial, Vector2, Vector4, WebGLRenderTarget } from 'three';");
restore("src/viewer/environment.ts", 144, 1, "  scene.add(new HemisphereLight(new Color('#cfdfff'), new Color('#8a7f6d'), 0.75));");
restore("src/viewer/environment.ts", 134, 9, "  const pmrem = new PMREMGenerator(renderer);", "  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;", "  scene.environmentIntensity = 0.35;", "  pmrem.dispose();");
restore("tests/e2e/lighting.spec.ts", 85, 39);
const round3 = new Map(files);
```

## Reviewers and coverage

- Tree mutation audit: PASS (git status and git diff HEAD unchanged)
- **claude** (ABSTAIN): effort=max · cost=$0.0000 · notes: result is_error=true (success); expected 1 model in modelUsage, got 0 (none)
- **codex** (KEEP): model `gpt-6.2-sol` · effort=max

## Reports

### claude (ABSTAIN)

Abstained: result is_error=true (success); expected 1 model in modelUsage, got 0 (none).

### codex (KEEP)

**Changes requested.** I verified that the staged index matches the requested tree.

- **P2 — Contact shading exposes the workspace horizon.** The composite applies ACES after the ground has faded to the fog colour. At full haze, that turns `#d3dbe2` into approximately `#d3d6d8`. The adjacent sky keeps `#d3dbe2`, revealing the ground’s edge. [contact-shading.ts:116](../../../../src/viewer/contact-shading.ts#L116), [environment.ts:130](../../../../src/viewer/environment.ts#L130)
- **P2 — The no-float fallback still uses a half-float framebuffer.** The viewer generates environment reflections before checking contact-shading support. On WebGL2 without renderable half-float colour, that step can issue incomplete-framebuffer errors and lose reflections. The fallback test simulates missing four-sample support only. [viewer.ts:66](../../../../src/viewer/viewer.ts#L66), [PMREMGenerator.js:295](../../../../node_modules/three/src/extras/PMREMGenerator.js#L295), [lighting.spec.ts:34](../../../../tests/e2e/lighting.spec.ts#L34)

All 20 sample digests match the cached images and the catalogue’s public-domain entries. The original API responses were absent from that cache. The 17 sculpture forms use the existing placement and tag path, with look and click coverage. Section caps still draw directly against canvas depth. The bouquet and fountain tests check urn clearance and jet landings. Browser and timing verification remain with the owner. [samples.test.ts:67](../../../../src/model/collection/samples.test.ts#L67), [place.ts:142](../../../../src/model/collection/place.ts#L142), [labels.test.ts:55](../../../../src/model/collection/labels.test.ts#L55), [viewer.ts:123](../../../../src/viewer/viewer.ts#L123), [flowers.test.ts:37](../../../../src/model/hunt/flowers.test.ts#L37), [site.test.ts:174](../../../../src/model/site/site.test.ts#L174)

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F1 | [Ground and sky disagree in full haze.](#codex-keep) | Accepted. Tone mapping had changed the final fog colour. | Blend haze in output colour space. [Round 4](4_implementation.md) checked the fix. |
| F2 | [Reflections still allocate a half-float target on unsupported GPUs.](#codex-keep) | Accepted. The reflection pass runs before contact shading. | Check renderable formats independently. [Round 4](4_implementation.md) checked this case and identified F4. |
| F3 | The Roman wing exceeded the triangle cap. The integration gate found this during review. | Accepted. The assembled wing reached 520,673 triangles against a limit of 500,000. | Use fewer segments and profile rings. Add an individual limit for the new Roman figures. [Round 4](4_implementation.md) checked the geometry. |

## Verification

Pre/post `git --no-optional-locks status --porcelain` and `git diff HEAD` matched with zero mutations.

The new Chrome checks in `tests/e2e/lighting.spec.ts` first reproduced F1 with RGB (211, 214, 216) against (211, 219, 226), and F2 with two unsupported allocations. They passed after repair along with the frame shadow, resize, fallback and Gallery 600 checks. The MMW gate and the sculpture tests passed at 493,565 triangles for the wing. The 20 grids regenerated identically from the cached public-domain source images.

## Round outcome

Changes requested. F1–F3 went to [round 4](4_implementation.md). Claude gave no verdict.
