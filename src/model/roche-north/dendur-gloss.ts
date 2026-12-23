/**
 * What the granite underfoot in the temple's hall mirrors of the things that stand on it: the temple, the dais under it and the gate's two piers. The light field knows only
 * how bright each side of a place is (src/viewer/light/field-shader.ts), so a floor seen along its length would shine with the glass wall's light even where the dark
 * temple stands between; in P4 the dais beside the temple is as dark as its walls, and bright only where it mirrors the glass. Each thing is a plain block that covers
 * its share of what the stone sees, with soft edges, as honed stone blurs them, and gives back the light the field holds before its face.
 * Limits: people and whatever else stands there are not mirrored.
 */
import type { MeshStandardMaterial } from 'three';

import { DAIS, DAIS_TOP_Y, GATE_HEIGHT, GATE_WIDTH, GATE_X, GATE_Y, GATE_Z, TEMPLE_CORNER, TEMPLE_HEIGHT, TEMPLE_WIDTH, TEMPLE_Y } from './plan.js';

const f = (v: number): string => v.toFixed(3);
const vec4 = (...v: readonly [number, number, number, number]): string => `vec4(${v.map(f).join(', ')})`;
/** The gate's piers, from its middle out and from its middle east and west; and the walls of the temple half-way up, where they lean 0.12 m in. */
const [pier, half, lean] = [0.83, GATE_WIDTH / 2, 0.12];
const [pierWest, pierEast] = [GATE_Z - 1.75, GATE_Z + 1.55];

const mirrored = /* glsl */ `
#ifdef USE_LIGHT_PROBES_GRID
  // One block, from its foot (low x, low z, high x, high z) up to "top", as the stone at "p" sees it toward "d". It takes its share of "bare", what is still open.
  void glossBlock(vec3 p, vec3 d, vec4 foot, float top, vec3 stone, inout float bare, inout vec3 seen) {
    float level = max(length(d.xz), 1e-3);
    vec2 way = normalize(d.xz + 1e-4);
    vec4 rel = foot - p.xzxz;
    // Its four corners: how far ahead each lies, and how far to one side for each metre ahead.
    vec4 ahead = way.x * rel.xzxz + way.y * rel.yyww;
    float last = max(max(ahead.x, ahead.y), max(ahead.z, ahead.w));
    if (last < .05 || bare < .02) return;
    vec4 aside = (way.x * rel.yyww - way.y * rel.xzxz) / max(ahead, .1);
    float within = min(max(max(aside.x, aside.y), max(aside.z, aside.w)), -min(min(aside.x, aside.y), min(aside.z, aside.w)));
    vec2 near = min(rel.xy / way, rel.zw / way);
    float from = clamp(max(near.x, near.y), .05, last);
    float covers = smoothstep(-.09, .09, within) * smoothstep(-.14, .14, (top - p.y) / from - d.y / level);
    if (covers < .01) return;
    // The face it meets, one running into the other at a corner as the stone blurs them.
    float turned = smoothstep(-.3, .3, (near.x - near.y) / max(from, .5));
    vec3 side = normalize(vec3(-sign(way.x) * turned, 0., -sign(way.y) * (1. - turned)));
    vec3 at = vec3(p.x + way.x * from, min(p.y + from * d.y / level, top), p.z + way.y * from);
    seen += bare * covers * stone * RECIPROCAL_PI * getLightProbeGridIrradiance(at + .4 * side, side);
    bare *= 1. - covers;
  }
  void glossGate(vec3 p, vec3 d, inout float bare, inout vec3 seen) {
    glossBlock(p, d, ${vec4(GATE_X - half, pierWest, GATE_X - pier, pierEast)}, ${f(GATE_Y + GATE_HEIGHT)}, vec3(.48, .345, .265), bare, seen);
    glossBlock(p, d, ${vec4(GATE_X + pier, pierWest, GATE_X + half, pierEast)}, ${f(GATE_Y + GATE_HEIGHT)}, vec3(.48, .345, .265), bare, seen);
  }
  // In place of the field's own answer to what the stone mirrors: the blocks from the nearest on, and between them that answer.
  vec3 glossSeen(vec3 picture, float intensity, vec3 d, float metal) {
    vec3 open = fieldMirrored(picture, intensity, d, metal);
    vec3 p = vBuildingPosition;
    if (vBuildingNormal.y < .9) return open;
    vec3 seen = vec3(0.);
    float bare = 1.;
    bool east = p.z > ${f(GATE_Z)};
    d.y = max(d.y, .01);
    if (east) glossGate(p, d, bare, seen);
    if (p.y < ${f(DAIS_TOP_Y - 0.05)}) glossBlock(p, d, ${vec4(DAIS.minX, DAIS.minZ, DAIS.maxX, DAIS.maxZ)}, ${f(DAIS_TOP_Y)}, vec3(.17, .135, .11), bare, seen);
    glossBlock(p, d, ${vec4(TEMPLE_CORNER.x + lean, TEMPLE_CORNER.z - 12.4, TEMPLE_CORNER.x + TEMPLE_WIDTH - lean, TEMPLE_CORNER.z - lean)}, ${f(TEMPLE_Y + TEMPLE_HEIGHT)}, vec3(.32, .225, .175), bare, seen);
    if (!east) glossGate(p, d, bare, seen);
    return seen + bare * open;
  }
#endif
`;

/** Lets `floor`, a stone dressed by ./dendur-surface.ts, mirror what stands on it wherever it lies flat. */
export function mirroring<T extends MeshStandardMaterial>(floor: T): T {
  const dress = floor.onBeforeCompile.bind(floor);
  const key = floor.customProgramCacheKey();
  floor.customProgramCacheKey = () => `${key}-mirroring`;
  floor.onBeforeCompile = (shader, renderer) => {
    dress(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${mirrored}\nvoid main() {`)
      // three turns the reflection map's picture into this place's light with this call.
      .replace('#include <lights_fragment_maps>', '#define fieldMirrored glossSeen\n#include <lights_fragment_maps>\n#undef fieldMirrored');
  };
  return floor;
}
