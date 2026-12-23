/**
 * The Sackler Wing's glass: the sloped stippled north wall and the ribbed glass roof (Aldred p. 78; Aramco World 1980); the hung ceiling between them is ./dendur-ceiling.ts.
 * Both share one bay grid along Z, from the back wall to the block line: ten bays, each a wall bay between two white structural fins
 * (six panes across, eleven up, the panes about twice as tall as wide; Verbruggen 2015 and DP244278, interior-images.md #12 and #16) and a glazed ridge (NYC orthophoto 2018: ridges about 5.4 m apart running north-south).
 * The wall stands with its foot on the block line X = SACKLER_NORTH_FACE_X and leans inward to SACKLER_GLASS_TOP_X at the roof (the coordinator's rule for sloped glass).
 */
import { Color, CustomBlending, DoubleSide, Matrix4, MeshPhysicalMaterial, MeshStandardMaterial, OneFactor, Quaternion, SrcAlphaFactor, Vector3, ZeroFactor } from 'three';

import { curtainWall, ridgeSkylight } from '../lib/index.js';
import type { Kit } from '../../build/types.js';
import { SACKLER_GLASS_TOP_Y, SACKLER_MAX_Z, SACKLER_NORTH_FACE_X } from '../frame.js';
import { laid } from './dendur-laid.js';
import { sill } from './dendur-platform.js';
import { graniteStone } from './dendur-surface.js';
import { areaMaterials } from './materials.js';
import { BACK_WALL_LEAN_DEG, BACK_WALL_Z, DENDUR_CEILING_Y, DENDUR_FLOOR_Y, SACKLER_BLOCK, SACKLER_GLASS_TOP_X, SACKLER_ROOF_Y } from './plan.js';
import { UNIT_BOX, boxAt } from './shapes.js';

/** The glass foot stands on a granite sill 0.15 m above the walkway. */
export const GLASS_FOOT_Y = DENDUR_FLOOR_Y + 0.15;
export const GLASS_RISE = SACKLER_GLASS_TOP_Y - GLASS_FOOT_Y;
const RUN = SACKLER_NORTH_FACE_X - SACKLER_GLASS_TOP_X;
/** The wall's lean from vertical, degrees: about 19° (6.2 m run over 17.7 m rise). */
export const GLASS_LEAN_DEG = (Math.atan2(RUN, GLASS_RISE) * 180) / Math.PI;
const TAN_LEAN = RUN / GLASS_RISE;
/** The back wall's face at the roof: the glass and ceiling start there, so no slot opens behind them. */
const WEST_Z = BACK_WALL_Z - (SACKLER_ROOF_Y + 0.4 - DENDUR_FLOOR_Y) * Math.tan((BACK_WALL_LEAN_DEG * Math.PI) / 180);
export const BAYS = 10;
export const BAY = (SACKLER_MAX_Z - WEST_Z) / BAYS;
/** Z of the bay lines, west to east. */
export const BAY_LINES: readonly number[] = Array.from({ length: BAYS + 1 }, (_, k) => WEST_Z + k * BAY);

/** X of the glass plane's outer face at height `y`. */
export function glassX(y: number): number {
  return SACKLER_NORTH_FACE_X - (y - GLASS_FOOT_Y) * TAN_LEAN;
}

/**
 * How many times brighter than itself the day stands in the wall, seen from the hall. The light field counts daylight that has come through glass 4.5 times over
 * (scripts/light/bake.ts), so a room and the street can be seen by one eye; drawn as it is the park would look dimmer than the walls it lights. As bright as the light
 * they give, the panes would stand 2.25 times over the day behind them. This is less: with it the sky is some three times over the back wall, as in interior-images.md #38.
 */
export const GLASS_GAIN = 1.25;

/** What the stipple on the panes throws into the hall: white dots on the glass with the day behind them, a haze that greys the park's trees (interior-images.md #13). */
const STIPPLE = [0.1, 0.112, 0.125] as const;

/** The stippled north glass: from the park a blue-grey mirror of the sky (Jfcapdet 2013), from the hall clear enough to see the park through (P4, interior-images.md #38). */
const stippledGlass = new MeshPhysicalMaterial({
  name: 'rn-stippledGlass', color: new Color('#b0b6bb'), roughness: 0.06, metalness: 0, transparent: true, opacity: 0.5, depthWrite: false, side: DoubleSide, envMapIntensity: 1.2,
  // What is behind the pane is multiplied by the alpha the shader gives, which may be over one.
  blending: CustomBlending, blendSrc: OneFactor, blendDst: SrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
});
stippledGlass.userData['sunThrough'] = 0.5;
// Drawn in one pass: in two, three.js turns the winding over for the first, and the shader would take the hall's side for the park's.
stippledGlass.forceSinglePass = true;
stippledGlass.customProgramCacheKey = () => 'met-dendur-glass';
stippledGlass.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', /* glsl */ `#include <dithering_fragment>
  gl_FragColor = gl_FrontFacing ? vec4(gl_FragColor.rgb * gl_FragColor.a, 1. - gl_FragColor.a) : vec4(gl_FragColor.rgb * .06 + vec3(${STIPPLE.join(', ')}), ${GLASS_GAIN.toFixed(3)});`);
};

/** The wall's painted steel, a light grey: its fins stand between once and twice as bright as the back wall against a sky several times brighter (P4). */
const steelwork = new MeshStandardMaterial({ name: 'rn-dendurGlassBars', color: '#dfe0dd', roughness: 0.45 });

/** Turns a part whose front faces +Z so it faces +X (north), local +X running toward world −Z. */
const NORTH = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);

/** Panes across a bay and up the wall, about twice as tall as wide. */
export const PANES = { across: 6, up: 11 } as const;

/** The sloped wall: stippled glass bay by bay behind one grid of white steel bars, a fin on every bay line, the sill and the head beam. */
export function addGlassWall(kit: Kit): void {
  const bay = curtainWall({ width: BAY, height: GLASS_RISE, cols: 1, rows: 1, mullionWidth: 0.05, mullionDepth: 0.16, slope: GLASS_LEAN_DEG });
  BAY_LINES.slice(0, -1).forEach((z0) => {
    kit.add(bay.glass, stippledGlass, new Matrix4().compose(new Vector3(SACKLER_NORTH_FACE_X - 0.03, GLASS_FOOT_Y, z0 + BAY / 2), NORTH, new Vector3(1, 1, 1)));
  });
  // Bars and fins lean with the glass: `up` runs along its slope from the foot, `inward` square to it into the hall.
  const angle = (GLASS_LEAN_DEG * Math.PI) / 180;
  const slant = Math.hypot(GLASS_RISE, RUN);
  const lean = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), angle);
  const inward = new Vector3(-Math.cos(angle), -Math.sin(angle), 0);
  const up = new Vector3(-Math.sin(angle), Math.cos(angle), 0);
  const foot = new Vector3(SACKLER_NORTH_FACE_X - 0.03, GLASS_FOOT_Y, 0);
  const steel = (at: number, z: number, into: number, size: readonly [number, number, number]): void => {
    const p = foot.clone().addScaledVector(up, at).addScaledVector(inward, into).setZ(z);
    kit.add(UNIT_BOX, steelwork, new Matrix4().compose(p, lean, new Vector3(...size)));
  };
  const [west, east] = [BAY_LINES[0] ?? WEST_Z, SACKLER_MAX_Z];
  for (let k = 0; k <= BAYS * PANES.across; k++) steel(slant / 2, Math.min(east - 0.025, Math.max(west + 0.025, west + (k * BAY) / PANES.across)), 0.065, [0.19, slant, 0.05]);
  for (let k = 0; k <= PANES.up; k++) steel(Math.min(slant - 0.026, Math.max(0.026, (k * slant) / PANES.up)), (west + east) / 2, 0.05, [0.15, 0.05, east - west]);
  BAY_LINES.forEach((z) => { steel(slant / 2, z, 0.45, [0.62, slant, 0.24]); });
  // The granite sill at the foot and the white head beam where the glass meets the roof.
  kit.add(laid('dendur-sill', (b) => { sill(b, [SACKLER_NORTH_FACE_X - 1.1, DENDUR_FLOOR_Y - 0.3, west], [SACKLER_NORTH_FACE_X, GLASS_FOOT_Y, east]); }), graniteStone, new Matrix4());
  boxAt(kit, steelwork, [SACKLER_GLASS_TOP_X - 0.9, SACKLER_GLASS_TOP_Y - 0.25, west], [SACKLER_GLASS_TOP_X + 0.15, SACKLER_GLASS_TOP_Y + 0.75, east]);
}

/** The roof: girders on the bay lines over the ceiling, a glazed ridge on every bay running north-south from the block line to the head of the glass. */
export function addRoof(kit: Kit): void {
  const x0 = SACKLER_BLOCK.minX;
  const x1 = SACKLER_GLASS_TOP_X;
  BAY_LINES.forEach((z) => { boxAt(kit, areaMaterials.whiteSteelDiffused, [x0, DENDUR_CEILING_Y + 0.35, z - 0.18], [x1, SACKLER_ROOF_Y, z + 0.18]); });
  const ridge = ridgeSkylight({ width: BAY, length: x1 - x0, pitch: 15, curbHeight: 0.3, bays: 16, bar: 0.07, barDepth: 0.1 });
  const along = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);
  BAY_LINES.slice(0, -1).forEach((z0) => {
    const m = new Matrix4().compose(new Vector3((x0 + x1) / 2, SACKLER_ROOF_Y, z0 + BAY / 2), along, new Vector3(1, 1, 1));
    kit.add(ridge.frame, areaMaterials.whiteSteelDiffused, m);
    kit.add(ridge.glass, areaMaterials.clearGlass, m);
  });
}
