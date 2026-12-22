/** The sunk relief is projected in the temple's own metres. A scene crosses courses, including
 * staggered ashlar joints. The stone, its chips and the marks of the chisel stay fixed together.
 * Reference and limitations in docs/research/dendur.md. */
import { MeshStandardMaterial } from 'three';

import { surfaced } from '../finishes.js';
import { COLUMN_X, COLUMN_Z, GATE_DEPTH, GATE_Y, GATE_Z, TEMPLE_AXIS_X, TEMPLE_Y, TEMPLE_Z, TEMPLE_LENGTH, TEMPLE_WIDTH } from './plan.js';
import { reliefDrawing } from './relief-drawing.js';

const metres = (v: number): string => v.toFixed(5);

const projection = /* glsl */ `
  uniform sampler2D sunkRelief;
  // Return the centre of a sample in the drawing in pixels. Coordinates run down from its top.
  void carving(vec3 world, vec3 n, out vec2 mark, out float uSign) {
    vec3 q = world - vec3(${metres(TEMPLE_AXIS_X)}, ${metres(TEMPLE_Y)}, ${metres(TEMPLE_Z)});
    mark = vec2(-1.);
    uSign = 1.;
    float gate = world.z - ${metres(GATE_Z)};
    if (abs(gate) < 3.) {
      float y = world.y - ${metres(GATE_Y)};
      float x = q.x * sign(gate);
      if (abs(gate) < ${metres(GATE_DEPTH / 2 - .02)} || abs(n.z) < .6 || abs(x) > 2.24) return;
      // Across the lintel below the cavetto, and again on the curved stone above it.
      if (y > 5.23 && y < 6.06 && abs(x) < 2.1) mark = vec2(1024. + x * 486., 800. + (6.06 - y) * 475.);
      if (y > 6.83 && y < 7.87) mark = vec2(1024. + x * 451., 800. + (7.87 - y) * 370.);
      if (y < 5.18 && y > .19 && abs(x) > 1.04 && abs(x) < 2.12) {
        uSign = sign(x);
        mark = vec2(10. + (abs(x) - 1.04) * 455., 1474. + mod(5.18 - y, 2.5) * 226.);
      }
      return;
    }
    float y = q.y;
    const float halfWidth = ${metres(TEMPLE_WIDTH / 2)};
    const float halfLength = ${metres(TEMPLE_LENGTH / 2)};
    // Unroll a continuous register about each shaft. A band of lotus flowers opens around each bell.
    vec2 stalk = vec2(q.x - sign(q.x) * ${metres(COLUMN_X)}, q.z - ${metres(COLUMN_Z)});
    if (length(stalk) < (y > 3.35 ? .685 : .407) && abs(n.y) < .85 && y > .17 && y < 4.18) {
      float t = atan(stalk.x, stalk.y) / 6.2831853 + .5;
      if (y > 3.38) mark = vec2(2048. * t, 1200. + (4.18 - y) * 315.);
      else if (y < 1.) mark = vec2(2048. * t, 1200. + (1. - y) * 302.);
      else if (y < 3.15) mark = vec2(1024. * t, 6. + (3.15 - y) * 360.);
      return;
    }
    if (q.z > halfLength - .21 && n.z > .53) {
      if (y > 5.422 && y < 6.22 && abs(q.x) < 2.67) mark = vec2(1024. + q.x * 382., 801. + (6.22 - y) * 482.);
      if (y > 4.54 && y < 5.167 && abs(q.x) < 1.89) mark = vec2(1024. + q.x * 538., 801. + (5.167 - y) * 617.);
      if (abs(q.x) > 2.037 && abs(q.x) < 2.962 && y > .2 && y < 5.12) {
        uSign = sign(q.x);
        mark = vec2(514. + (abs(q.x) - 2.037) * 546., 1474. + mod(5.12 - y, 2.46) * 230.);
      }
      return;
    }
    if (abs(q.x) < halfWidth - .12 || abs(n.x) < .9 || y < .14 || abs(q.z) > halfLength - .16) return;
    float z = q.z;
    bool south = q.x < 0.;
    // The drawing runs toward +Z on both walls. On the north it runs to the viewer's left.
    uSign = south ? 1. : -1.;
    if (south && z > .12 && z < 1.78) {
      // Serpent on either jamb of the side door and two winged disks on the lintel.
      if (y > 4.58) return;
      if (y > 3.43) mark = vec2((z - .12) * 570., 1476. + (4.58 - y) * 477.);
      else if (y > 2.91) mark = vec2(1024. + (z - .95) * 1190., 802. + mod(3.43 - y, .26) * 1450.);
      else {
        uSign = sign(z - .95);
        mark = vec2(1000. + abs(z - .95) * 520., 1476. + (2.91 - y) * 201.);
      }
      return;
    }
    if (y < .84) {
      mark = vec2(mod(z + 6.25, 4.) * 512., 1200. + (.84 - y) * 365.);
      return;
    }
    bool upper = y > 2.84;
    bool porch = z > 1.78;
    float top = porch ? 5.11 : 4.58;
    if (y > top) return;
    float panel = porch ? 2. + (z - 1.78) / 4.31 : (z + 6.09) * 2. / (south ? 6.21 : 7.87);
    float v = upper ? (top - y) / (top - 2.84) : (2.84 - y) / 2.;
    mark = vec2((upper ? 1024. : 0.) + 6. + 1012. * fract(panel), 6. + 786. * v);
  }
`;

/** The red channel describes a section through a cut. The normal follows both bevels, with a little
 * ambient darkening inside. Read at the footprint of the surface, not across an atlas seam. */
const shade = /* glsl */ `
  vec3 face = normalize(vBuildingNormal);
  vec2 mark;
  float uSign;
  carving(p, face, mark, uSign);
  vec2 stoneUV = (abs(face.x) > abs(face.z) ? p.zy : p.xy);
  vec3 grit = texture(finishGrain, stoneUV * 1.82).rgb - .5;
  float wear = texture(finishGrain, stoneUV * .237 + .7).r - .5;
  float pit = smoothstep(.21, .42, grit.r + grit.g * .21) * smoothstep(.02, .32, grit.b);
  diffuseColor.rgb *= vec3(1. + .42 * wear + .37 * grit.b - .56 * pit);
  float span = max(length(dFdx(p)), length(dFdy(p)));
  float stepPx = clamp(.75 * max(length(dFdx(mark)), length(dFdy(mark))), 1., 23.);
  if (mark.x >= 0. && span < .085) {
    vec2 at = (mark + 1.7 * grit.rg + vec2(.6 * wear, wear)) / 2048.;
    float lod = log2(stepPx);
    vec2 delta = vec2(stepPx / 2048., 0.);
    float h = textureLod(sunkRelief, at, lod).r;
    float dx = textureLod(sunkRelief, at + delta, lod).r - textureLod(sunkRelief, at - delta, lod).r;
    float dy = textureLod(sunkRelief, at + delta.yx, lod).r - textureLod(sunkRelief, at - delta.yx, lod).r;
    vec3 tangent = normalize(cross(vec3(0., 1., 0.), face));
    vec3 up = cross(face, tangent);
    float strength = clamp(.79 + .92 * wear + .5 * grit.r, .16, 1.) * (1. - smoothstep(.024, .085, span));
    float slope = strength * 1.36 / sqrt(stepPx);
    normal = normalize(normal + mat3(viewMatrix) * (dy * up - dx * uSign * tangent) * slope);
    diffuseColor.rgb *= 1. - strength * (.47 * (1. - h) + .11 * (1. - h) * (1. - h));
  }
`;

/** Keep the extra sampler and the normal calculation on Dendur alone. */
export const templeStone = surfaced(new MeshStandardMaterial({ name: 'sandstone', color: '#a68b68', roughness: .88 }), 'sandstone');
const stoneFinish = templeStone.onBeforeCompile.bind(templeStone);
templeStone.customProgramCacheKey = () => 'met-dendur-relief';
templeStone.onBeforeCompile = (shader, renderer) => {
  stoneFinish(shader, renderer);
  shader.uniforms['sunkRelief'] = { value: reliefDrawing() };
  shader.fragmentShader = projection + shader.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + shade);
};
