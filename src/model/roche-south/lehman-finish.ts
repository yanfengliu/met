/**
 * The materials of the Lehman Wing's fit-out: coursed limestone, stained band stone, paving, cloth, velvet, carpet, carved wood, oak planks, gilding, bronze
 * and lit glass. The geometry (lehman-fit.ts) says which each face is, what colour it has and where on it a point lies, in metres along and up, so a
 * pattern follows a wall at any angle. A wall also knows the two pictures or wall-washing spots beside a point: the listed lamps (lehman-lamps.ts) carry the
 * light into the traced field, whose probes stand further apart than the pictures, and the shader shares it out into the pool each picture hangs in, the
 * soft shadow under its frame (interior-images.md #30) and the scallop a spot draws on a bare wall.
 */
import { Color, MeshStandardMaterial } from 'three';
import type { BufferGeometry } from 'three';

import { grainTile } from '../finish-grain.js';
import { FINISH } from './lehman-codes.js';
import { frontFunctions, frontSurface } from './lehman-front-surface.js';
import type { Skin } from './lehman-run.js';
import { pictureFunctions, wovenFunctions } from './lehman-painted.js';
import { CARPET_SPOTS, functions, helpers, pictureSurface, surface, wovenSurface } from './lehman-surface.js';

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
    return getLightProbeGridIrradiance(q, n) * fitSky;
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

/** A white material that draws a fit-out's geometry, each vertex in its own colour, with the finishes of `drawn` after the helpers they need. */
function fitted(name: string, needs: string, drawn: string): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, color: new Color(1, 1, 1), roughness: 0.85, metalness: 0, vertexColors: true });
  material.customProgramCacheKey = () => `met-${name}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms['fitGrain'] = { value: grainTile() };
    if (needs === functions) {
      // Uniform bounds let the driver keep loops for the carpet lights and each ivy layer's three rows of three leaves.
      shader.uniforms['fitSpots'] = { value: CARPET_SPOTS };
      shader.uniforms['fitSpread'] = { value: 2 };
    }
    shader.vertexShader = attributes + varying + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vFinish = make.xw;
  vPlace = make.yz;
  vLampA = lampA;
  vLampB = lampB;
  vInward = inward;
`);
    shader.fragmentShader = varying + needs + shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + around)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + drawn)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(fitRough, .12, 1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = clamp(fitMetal, 0., 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - fitTilt);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= fitShine;\nmaterial.specularColorBlended *= fitShine;\nmaterial.specularF90 *= fitShine;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fitGlow * diffuseColor.rgb;');
  };
  return material;
}

/**
 * The rooms' material; the tapestries' and the painted ware's; the canvases' whose records hold no image; and the old west front's, whose stones and brick are
 * its own. They are one kind of surface and could be one material, but Direct3D's compiler takes far longer over a long program than over its parts: 12 to 15 s
 * of a processor for all the finishes in one, 1 to 3 s for each of these (2026-12-24).
 */
export const fitOut = fitted('lehmanFitOut', functions, surface);
const woven = fitted('lehmanWoven', helpers + wovenFunctions, wovenSurface);
const pictured = fitted('lehmanPictured', helpers + pictureFunctions, pictureSurface);
export const frontFitOut = fitted('vauxWestFront', frontFunctions, frontSurface);

/** What each of the two smaller materials draws. */
const DRAWN: readonly (readonly [MeshStandardMaterial, ReadonlySet<number>])[] = [
  [woven, new Set([FINISH.tapestry, FINISH.maiolica, FINISH.cloth])],
  [pictured, new Set([FINISH.canvas, FINISH.paint])],
];
/** The material that draws a work's form: the first that has every finish on it, and has one that the rooms' material lacks. */
export function finishOf(form: BufferGeometry): MeshStandardMaterial {
  const make = form.getAttribute('make');
  const codes = new Set(Array.from({ length: make.count }, (_, i) => make.getX(i)));
  if (![FINISH.tapestry, FINISH.maiolica, FINISH.canvas].some((code) => codes.has(code))) return fitOut;
  const own = DRAWN.find(([, finishes]) => [...codes].every((code) => finishes.has(code)));
  if (!own) throw new Error(`Lehman Wing: no one material draws a form with the finishes ${[...codes].join(', ')} (lehman-codes.ts).`);
  return own[0];
}

/** Every piece in these materials carries a colour of its own, white where it has none to add: a batch with colours and one without take a program each. */
export const PLAIN = [1, 1, 1] as const;

/** The pale blue of the sign over the court in #30. */
export const SIGN_BLUE = '#b6cdd3';

/** The wing's stones, woods and cloths (true reflectances). Read by eye from interior-images.md #30 and #170 unless marked a choice. */
export const SKIN = Object.freeze({
  /** Warm grey limestone of the two ring walls (#30), a little warmer than the palette's facade stone. */
  stone: skin('ashlar', '#c0b9a9'),
  /** The paler stone at the head and the foot of the picture wall, stained brown in places (#30). */
  band: skin('band', '#c4b79e'),
  line: skin('wood', '#85694a'),
  /** Cream cloth of the ring's picture wall (#30). */
  cream: skin('cloth', '#f0dcb4', 1),
  /** Neutral under the lobby's blue daylight (exterior-images.md #62). */
  border: skin('paving', '#cdc4b1'),
  carpet: skin('carpet', '#8d8672'),
  board: skin('paint', '#8f7350'),
  /** The dark behind the boards' ends. */
  dusk: skin('paint', '#29241f'),
  bronze: skin('bronze', '#6c5030'),
  ceiling: skin('paint', '#ece6d8'),
  /** The long cloths that hang in the ring's openings, in loose folds. */
  shade: skin('cloth', '#6e6e6e', 3),
});
