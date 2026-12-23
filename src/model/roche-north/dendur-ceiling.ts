/**
 * The hung ceiling over the Temple of Dendur (P4; interior-images.md #13, #16, #38 and #39): one level of satin glass, grey-green and dimmer than the leaning glass
 * wall, in strong bars that run east and west with finer ones between them, a dark grille along its south edge, and white track heads under the strong bars. The finer
 * bars are three centimetres wide, less than a pixel from most of the floor, so the glass's shader draws them and they never break into dots.
 */
import { Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit } from '../../build/types.js';
import { laylight, palette } from '../palette.js';
import { CEILING_BARS, CEILING_NORTH_X, SPOTS, SPOT_Y } from './dendur-lamps.js';
import { laid } from './dendur-laid.js';
import { BACK_WALL_Z, DENDUR_CEILING_Y, SACKLER_BLOCK, TEMPLE_CORNER } from './plan.js';
import { boxAt } from './shapes.js';

/** The finer bars' spacing: eleven of them stand in the 9.1 m that P4 and #13 show together; and half the width of one, which with its shade takes four centimetres. */
const PANE = 0.845;
const FINE = 0.02;
/** How far the dark grille along the south wall keeps the glass from it (#39). */
const GRILLE = 0.6;

/**
 * The satin glass: each pane a little lighter or darker than the next, grained along its length, the day over it brighter toward the glass wall (P4). Its own glow is
 * low: in #39 and #16 the ceiling is darker than the walls, and in P4 and #13, one and a half times as bright as the back wall, most of its light is the hall's.
 */
const panes = laylight('rn-dendurCeiling', 0.1);
panes.color.set('#a4aaa9');
panes.emissive.set('#dfe4ea');
/** What it gives off by itself, for the water that mirrors it (./dendur-pool.ts). */
export const CEILING_GLOW: readonly number[] = panes.emissive.toArray().map((v) => v * panes.emissiveIntensity);
panes.customProgramCacheKey = () => 'met-dendur-ceiling';
panes.onBeforeCompile = (shader) => {
  shader.vertexShader = `varying vec2 vPane;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
  vec4 paneAt = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    paneAt = instanceMatrix * paneAt;
  #endif
  vPane = (modelMatrix * paneAt).xz;`);
  shader.fragmentShader = `varying vec2 vPane;\n${shader.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  vec2 paneCell = floor(vec2((vPane.x - ${TEMPLE_CORNER.x.toFixed(3)} - .2) / 1.93, vPane.y / ${PANE.toFixed(3)}));
  float paneTone = fract(sin(dot(paneCell, vec2(12.9898, 78.233))) * 43758.5453);
  float paneDrift = sin(vPane.x * .43 + 1.3) * sin(vPane.y * .31) + .5 * sin(vPane.x * 1.1 - vPane.y * .7);
  // How much of the pixel a finer bar covers.
  float barPitch = max(length(vec2(dFdx(vPane.y), dFdy(vPane.y))), 1e-4);
  float barFar = abs(fract(vPane.y / ${PANE.toFixed(3)} + .5) - .5) * ${PANE.toFixed(3)};
  float paneBar = clamp((min(${FINE.toFixed(3)}, barFar + .5 * barPitch) - max(-${FINE.toFixed(3)}, barFar - .5 * barPitch)) / barPitch, 0., 1.);
  diffuseColor.rgb *= 1. - .45 * paneBar;
  totalEmissiveRadiance *= (1. - paneBar) * (.93 + .1 * paneTone + .05 * paneDrift) * (.86 + .28 * smoothstep(124., 146., vPane.x));`);
};

/** Grey-painted bars. */
const bar = new MeshStandardMaterial({ name: 'rn-dendurCeilingBar', color: '#a3a8a3', roughness: 0.5 });
bar.userData['castShadow'] = false;
/** White track heads and their lit lenses. */
const head = new MeshStandardMaterial({ name: 'rn-dendurSpot', color: '#dcdcd6', roughness: 0.45 });
const lens = new MeshStandardMaterial({ name: 'rn-dendurSpotLens', color: '#fff4e0', roughness: 0.3, emissive: '#ffe2b4', emissiveIntensity: 3 });

/** Rings of a can round its beam, which runs along +Z from the middle of the lens: radius and place along it, from the front back. */
function can(key: string, rings: readonly (readonly [radius: number, z: number])[], sides: number): BufferGeometry {
  return laid(key, (b) => {
    const spots = rings.map(([r, z]) => Array.from({ length: sides }, (_, i) => [r * Math.cos((2 * Math.PI * i) / sides), r * Math.sin((2 * Math.PI * i) / sides), z] as const));
    b.loft(spots, [], { tint: [1, 1, 1] });
  });
}

export function addCeiling(kit: Kit): void {
  const { minX, minZ, maxZ } = SACKLER_BLOCK;
  const y = DENDUR_CEILING_Y;
  const [x0, x1] = [minX + GRILLE, CEILING_NORTH_X];
  boxAt(kit, panes, [x0, y + 0.004, minZ + 0.5], [x1, y + 0.03, maxZ]);
  for (const u of CEILING_BARS) boxAt(kit, bar, [TEMPLE_CORNER.x + u - 0.032, y - 0.085, minZ + 0.5], [TEMPLE_CORNER.x + u + 0.032, y, maxZ]);
  // Its two edges: a frame up past the glass on the north, the dark grille on the south.
  boxAt(kit, bar, [x1 + 0.004, y - 0.085, minZ + 0.5], [x1 + 0.09, y + 0.42, maxZ]);
  boxAt(kit, palette.metalDark, [minX + 0.02, y - 0.12, minZ + 0.5], [x0 - 0.004, y + 0.03, maxZ]);
  // Over the glass, unseen, a gutter along the leaning back wall (a choice): the sun that the roof lets in on the wall up there would else show in the crack beside the glass.
  boxAt(kit, palette.metalDark, [minX, y + 0.28, BACK_WALL_Z - 1.5], [x1, y + 0.33, BACK_WALL_Z - 0.1]);
  // The track heads: a can on a stem from its bar, turned on what it lights.
  const body = can('dendur-spot', [[0.07, 0.03], [0.078, 0.03], [0.078, 0.0], [0.062, -0.06], [0.056, -0.17], [0.03, -0.2]], 8);
  const glow = can('dendur-spot-lens', [[0.05, 0.038], [0.066, 0.034], [0.066, 0.022]], 8);
  for (const { x, z, aim } of SPOTS) {
    const at = new Vector3(x, SPOT_Y, z);
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(...aim).sub(at).normalize());
    const m = new Matrix4().compose(at, turn, new Vector3(1, 1, 1));
    kit.add(body, head, m);
    kit.add(glow, lens, m);
    boxAt(kit, head, [x - 0.012, SPOT_Y + 0.03, z - 0.012], [x + 0.012, y - 0.086, z + 0.012]);
  }
}
