/**
 * Where the floor, the walls and the vault of gallery 153 ask for the traced light (src/viewer/light/field-shader.ts). Its probes stand 2.2 m apart. A slab at the
 * foot of a wall, or a pilaster's foot in a corner, can lie nearer to a probe of the next room than to one of its own, and a coffer's side nearer to one in the sky
 * over the thin vault: each then took on that other light, as a pale blue patch. So each asks from a place a step inside the room. The probes also end at Y 15.9,
 * under the vault's crown, and over their last whole step the light of the open air comes in, as a pale crescent on the end walls: nothing asks from higher than that.
 */
import { ShaderChunk } from 'three';

import { CENTRE, HALFWIDTH } from './jaharis-plan.js';

/** How far in from a long wall the floor's and the walls' places lie, metres. */
const IN = 0.65;
/** The foot of the probes' last step (src/viewer/light/field-shape.ts), less a hand. */
const HEAD = 13.6;
/** The vault's places lie on an arc in the open room under it, 10.3 to 11.3 m up, so that every side of a coffer shares the light that comes up from below. */
const ARC = { y: 8.135, r: 3.14 };

/** In from both long walls, but not in a doorway, where the next room's light does come in. */
const offWalls = /* glsl */ `
  vec3 offWalls(vec3 p) {
    float off = p.z - (${CENTRE.toFixed(4)});
    float wall = smoothstep(.8, 1.3, abs(mod(p.x + 72.725, 10.8) - 5.4));
    return vec3(p.xy, p.z + wall * (clamp(off, ${(IN - HALFWIDTH).toFixed(4)}, ${(HALFWIDTH - IN).toFixed(4)}) - off));
  }
`;

/** The floor. Its stone also lies in rooms north of the hall, at x over 0, which ask from where they are. */
export const floorAsks = /* glsl */ `${offWalls}
  vec3 insideGallery(vec3 p) {
    return p.x > 0. ? p : offWalls(p);
  }
`;

/** The vault, and the walls and columns under it. */
export const vaultAsks = /* glsl */ `${offWalls}
  vec3 insideGallery(vec3 p) {
    if (jaharisPart != 2) return offWalls(vec3(p.x, min(p.y, ${HEAD.toFixed(4)}), p.z));
    vec2 arm = vec2(p.y - ${ARC.y.toFixed(4)}, p.z - (${CENTRE.toFixed(4)}));
    arm *= ${ARC.r.toFixed(4)} / max(length(arm), ${ARC.r.toFixed(4)});
    return vec3(p.x, ${ARC.y.toFixed(4)} + arm.x, ${CENTRE.toFixed(4)} + arm.y);
  }
`;

/**
 * Holds a fragment's place and normal within its own face. Past the edge of a face seen edge on, as at the arris of a flute, the normal would turn on towards the
 * bright court behind, which drew broken white lines down the columns.
 */
export function heldInside(shader: { vertexShader: string; fragmentShader: string }): void {
  const held = (source: string): string => source.replaceAll(/varying vec3 (vNormal|vViewPosition);/g, 'centroid varying vec3 $1;');
  shader.vertexShader = held(shader.vertexShader.replace('#include <normal_pars_vertex>', ShaderChunk.normal_pars_vertex));
  shader.fragmentShader = held(shader.fragmentShader.replace('#include <normal_pars_fragment>', ShaderChunk.normal_pars_fragment));
}

/** Puts one of them before the call that reads the field. */
export function asksInside(fragment: string, place: string): string {
  const begin = ShaderChunk.lights_fragment_begin.replace('getLightProbeGridIrradiance( probeWorldPos,', 'getLightProbeGridIrradiance( insideGallery( probeWorldPos ),');
  return fragment.replace('void main() {', place + 'void main() {').replace('#include <lights_fragment_begin>', begin);
}
