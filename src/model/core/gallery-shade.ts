/**
 * Soft shade that the light field's probes, 2.2 m apart in these rooms, are too coarse to hold: on the wall under each frame, which keeps the laylight's steep
 * light off it (interior-images.md #143: just under the Aristotle's frame the wall is 0.4 as light as farther down, and the shade is gone 0.4 m under it; #42:
 * under the Triumph's deep frame it is under a tenth as light for 5 cm), and on the floor under the benches and round what stands there. The walls also carry the two thin wires each picture hangs by, from the wall's top to behind its
 * frame (interior-images.md #42, #141 and #142): as pieces a few millimetres wide they would flicker. All is worked out from where those things are
 * (gallery-hang.ts) and drawn by the walls' and the floors' own materials, so nothing is laid over them.
 */
import { DataTexture, LinearFilter, NearestFilter, RGBAFormat, RGFormat, RedFormat } from 'three';
import type { MeshStandardMaterial, Texture } from 'three';

import { texelsOf } from '../prepared.js';
import { textureUniform } from '../texture-uniform.js';
import { L2 } from './constants.js';
import { CABLE, PLAN, RISE, STEP, WIRE, mapsIn, shadeMaps, type Casters, type ShadeMap } from './gallery-shade-maps.js';

/** The maps' name for the page's helpers (../prepared.ts). */
export const SHADE = 'gallery-shade';

/** These materials are made before the rooms; the step that builds the rooms tells what is in them (galleries.ts). Until then there is no shade. */
let casters: () => Casters = () => ({ hung: [], standing: [] });
export function shadeOf(what: () => Casters): void {
  casters = what;
}

/** How far down the wall the hard shade of a frame reaches: a wide picture's (#42) and any other's (E, for a frame a third as deep). */
const DEEP = { wide: 0.07, other: 0.025 } as const;

type Maps = Readonly<Record<'hangRows' | 'hangFeet' | 'hangWires' | 'standShade', DataTexture>>;
let maps: Maps | undefined;
function mapsOf(): Maps {
  if (maps !== undefined) return maps;
  const { ground, rows, feet, wires } = mapsIn(texelsOf(SHADE, () => shadeMaps(casters())));
  return (maps = { hangRows: table(rows, false), hangFeet: table(feet, true), hangWires: table(wires, false), standShade: table(ground, true) });
}

function table({ texels, width, height }: ShadeMap, smooth: boolean): DataTexture {
  const texture = new DataTexture(texels, width, height, [RedFormat, RGFormat, RGBAFormat][Math.floor(texels.length / (width * height) / 2)]);
  texture.minFilter = texture.magFilter = smooth ? LinearFilter : NearestFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

/** Half a wire's width and half a cable's, in steps. */
const HALF = [WIRE, CABLE].map(({ width }) => (width / 2 / STEP).toFixed(4)).join(', ');

const DECLARED = /* glsl */ `
uniform sampler2D hangRows;
uniform sampler2D hangFeet;
uniform sampler2D hangWires;
uniform sampler2D standShade;
// What a surface of these rooms sends back at a place \`at\` in the world, facing \`n\`: its paint, on a wall with the wires before it, by the light left there.
vec3 roomShade(vec3 paint, vec3 at, vec3 n, float footprint) {
  vec2 plan = at.xz - vec2(${PLAN.x.toFixed(1)}, ${PLAN.z.toFixed(1)});
  float up = at.y - ${L2.toFixed(3)};
  if (n.y > .9) return up < .05 ? paint * textureLod(standShade, plan / vec2(${PLAN.width.toFixed(1)}, ${PLAN.depth.toFixed(1)}), 0.).r : paint;
  bool run = abs(n.z) > abs(n.x);
  int side = run ? (n.z > 0. ? 2 : 3) : (n.x > 0. ? 0 : 1);
  float row = texelFetch(hangRows, ivec2(int((run ? plan.y : plan.x) / ${STEP.toFixed(3)}), side), 0).r * 255.;
  float along = run ? plan.x : plan.y;
  vec4 feet = textureLod(hangFeet, vec2(along / ${PLAN.width.toFixed(1)}, (row + .5) / float(textureSize(hangFeet, 0).y)), 0.);
  vec2 drop = feet.rb * ${RISE.toFixed(2)} - up;
  // The wires of this step and the next, as much of each as the pixel holds.
  float x = along / ${STEP.toFixed(3)};
  float home = floor(x - .5);
  float reach = .5 * max(footprint, .0004) / ${STEP.toFixed(3)};
  float held = 0.;
  float cable = 0.;
  for (int k = 0; k < 2; k++) {
    vec2 wire = texelFetch(hangWires, ivec2(int(home) + k, int(row + .5)), 0).rg;
    float thick = mix(${HALF}, wire.g);
    float gap = home + float(k) + wire.r - x;
    float cover = clamp(gap + reach, -thick, thick) - clamp(gap - reach, -thick, thick);
    if (wire.r > 0.) held = max(held, .5 * cover / reach);
    cable = max(cable, wire.g);
  }
  // Right under a frame no light comes from overhead, as far down the wall as the frame is deep.
  float deep = mix(${DEEP.other.toFixed(3)}, ${DEEP.wide.toFixed(3)}, cable);
  // Past a frame's ends the shade starts lower the farther out it lies, so no edge shows there.
  vec2 shade = feet.ga * mix(smoothstep(0., .09, drop), step(-.01, drop), smoothstep(.6, 1., feet.ga))
    * max(.5 * exp(-pow(max(drop, 0.) / .19, vec2(1.2))), mix(.6, .85, cable) * (1. - smoothstep(.5 * deep, deep, drop)));
  // They end behind the picture they carry.
  float foot = max(feet.r * step(.5, feet.g), feet.b * step(.5, feet.a)) * ${RISE.toFixed(2)};
  held *= step(.02, foot) * step(foot, up);
  return mix(paint, vec3(mix(${WIRE.colour.toFixed(2)}, ${CABLE.colour.toFixed(2)}, cable)), clamp(held, 0., 1.)) * (1. - max(shade.x, shade.y));
}
`;

/** Gives a program the shade's maps. */
const uniformsFor = (material: MeshStandardMaterial): Readonly<Record<keyof Maps, { readonly value: Texture }>> => ({
  hangRows: textureUniform(material, () => mapsOf().hangRows),
  hangFeet: textureUniform(material, () => mapsOf().hangFeet),
  hangWires: textureUniform(material, () => mapsOf().hangWires),
  standShade: textureUniform(material, () => mapsOf().standShade),
});

/** Lets a material of these rooms take the shade. `at` and `normal` are the names its fragment shader has for the world place and the way the surface faces. */
export function shaded<T extends MeshStandardMaterial>(material: T, at = 'vBuildingPosition', normal = 'vBuildingNormal'): T {
  const before = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  const uniforms = uniformsFor(material);
  material.customProgramCacheKey = () => `${key}-shaded`;
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${DECLARED}\nvoid main() {`)
      .replace('#include <roughnessmap_fragment>', `diffuseColor.rgb = roomShade(diffuseColor.rgb, ${at}, ${normal}, length(fwidth(${at}.xz)));\n#include <roughnessmap_fragment>`);
  };
  return material;
}
