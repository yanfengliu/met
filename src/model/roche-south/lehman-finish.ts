/**
 * One material for the Lehman Wing's fit-out: coursed limestone, stained band stone, paving, cloth, velvet, carpet, carved wood, oak planks, gilding, bronze
 * and lit glass. The geometry (lehman-fit.ts) says which each face is, what colour it has and where on it a point lies, in metres along and up, so a
 * pattern follows a wall at any angle. A wall also knows the two pictures or wall-washing spots beside a point: the listed lamps (lehman-lamps.ts) carry the
 * light into the traced field, whose probes stand further apart than the pictures, and the shader shares it out into the pool each picture hangs in, the
 * soft shadow under its frame (interior-images.md #30) and the scallop a spot draws on a bare wall.
 */
import { Color, MeshStandardMaterial } from 'three';

import { grainTile } from '../finish-grain.js';
import { FINISH } from './lehman-codes.js';
import type { Skin } from './lehman-run.js';
import { functions, surface } from './lehman-surface.js';

/** The same wood with its grain running up. */
export const standing = (own: Skin): Skin => (own.code === FINISH.wood ? { ...own, seed: (own.seed ?? 0) + 20 } : own);

/** A finish in a colour given as it reflects, sRGB. */
export function skin(kind: keyof typeof FINISH, colour: string, seed = 0): Skin {
  const c = new Color(colour);
  return { code: FINISH[kind], rgb: [c.r, c.g, c.b], seed };
}

const varying = /* glsl */ `
  flat varying vec2 vFinish;
  varying vec2 vPlace;
  varying vec4 vLampA;
  varying vec4 vLampB;
  varying vec2 vInward;
`;

/**
 * The traced field's probes stand further apart than a wall is thick, and at the wing's 45° walls the one beyond the wall is often the nearest. So a face
 * asks for its light this much further out in the room it looks into, metres; the page's own step is 0.375 m here. A room's own faces also ask nearer its
 * middle (lehman-fit.ts, `within`).
 */
const OUT = 0.4;
const around = /* glsl */ `
#ifdef USE_LIGHT_PROBES_GRID
  vec3 fitAround(vec3 p, vec3 n) {
    vec3 q = p + ${OUT.toFixed(2)} * n;
    q.xz += vInward;
    // The link's flat ceiling, and the wall over its edge up to the ring's slope, have the day close over them: up there the light is asked for lower down,
    // where the room's own probes are.
    float past = q.z + 147.1 - .2145 * (abs(q.x) - 18.32);
    if (q.y > 9.5 && abs(q.x) + abs(q.z + 150.785) > 14.4 && (past > -.12 && q.y < 11.8 || past > -.7 && abs(n.y) < .3)) q.y = 9.5;
    return getLightProbeGridIrradiance(q, n);
  }
  #define getLightProbeGridIrradiance fitAround
#endif
`;

const attributes = /* glsl */ `
  attribute vec4 make;
  attribute vec4 lampA;
  attribute vec4 lampB;
  attribute vec2 inward;
`;

/** The fit-out's one material: white, with each vertex's own colour. */
export const fitOut = new MeshStandardMaterial({ name: 'lehmanFitOut', color: new Color(1, 1, 1), roughness: 0.85, metalness: 0, vertexColors: true });
fitOut.customProgramCacheKey = () => 'met-lehman-fit-out';
fitOut.onBeforeCompile = (shader) => {
  shader.uniforms['fitGrain'] = { value: grainTile() };
  shader.vertexShader = attributes + varying + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vFinish = make.xw;
  vPlace = make.yz;
  vLampA = lampA;
  vLampB = lampB;
  vInward = inward;
`);
  shader.fragmentShader = varying + functions + shader.fragmentShader
    .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + around)
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + surface)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(fitRough, .12, 1.);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = clamp(fitMetal, 0., 1.);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - fitTilt);')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= fitShine;\nmaterial.specularColorBlended *= fitShine;\nmaterial.specularF90 *= fitShine;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fitGlow * diffuseColor.rgb;');
};

/** The pale blue of the sign over the court in #30. */
export const SIGN_BLUE = '#b6cdd3';

/** The wing's stones, woods and cloths (true reflectances). Read by eye from interior-images.md #30 and #170 unless marked a choice. */
export const SKIN = Object.freeze({
  /** Warm grey limestone of the two ring walls (#30), a little warmer than the palette's facade stone. */
  stone: skin('ashlar', '#c1b6ac'),
  /** The paler stone at the head and the foot of the picture wall, stained brown in places (#30). */
  band: skin('band', '#c4b79e'),
  line: skin('wood', '#85694a'),
  /** Cream cloth of the ring's picture wall (#30). */
  cream: skin('cloth', '#f0dcb4', 1),
  border: skin('paving', '#d3cdbf'),
  carpet: skin('carpet', '#8d8672'),
  board: skin('paint', '#8f7350'),
  /** The dark behind the boards' ends. */
  dusk: skin('paint', '#29241f'),
  bronze: skin('bronze', '#6c5030'),
  ceiling: skin('paint', '#ece6d8'),
  /** The long cloths that hang in the ring's openings, in loose folds. */
  shade: skin('cloth', '#6e6e6e', 3),
});
