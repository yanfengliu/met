/**
 * The banners of the Arms and Armor Court: seven a side over the cases, each a cloth 1.85 m square hung by a sleeve from a pole that stands out from the
 * wall, falling in soft upright folds (docs/research/interior-images.md #P7, #77, #78 and #104). Their coats are ./armor-heraldry.ts's, painted once on
 * one canvas, four by four; the hall's banners are painted there too.
 */
import { CanvasTexture, DoubleSide, LinearMipmapLinearFilter, Matrix4, MeshStandardMaterial, SRGBColorSpace } from 'three';
import type { BufferGeometry } from 'three';

import { grainTile } from '../finish-grain.js';
import { seededRandom } from '../lib/organic.js';
import { sheet } from '../lib/index.js';
import { reflects } from '../reflects.js';
import { textureUniform } from '../texture-uniform.js';
import { AXIS_Z, WALL_HALF } from './armor-dims.js';
import { COATS } from './armor-heraldry.js';
import type { Patch } from './armor-heraldry.js';
import { CLOTH, POLE_RISE, POLE_Y } from './armor-ironwork.js';
import { Pen, tone } from './armor-mesh.js';
import type { P2, P3 } from './armor-mesh.js';

const SIDE = 4;
/** Texels to a coat: 4.8 mm each on the court's cloths, which nobody can come nearer than 4 m to. */
const CELL = 384;

function paint(pen: CanvasRenderingContext2D, { colour, ring, chequer }: Patch): void {
  pen.beginPath();
  for (const [x, y] of ring) pen.lineTo(x, y);
  pen.fillStyle = colour;
  pen.fill();
  if (chequer === undefined) return;
  pen.save();
  pen.clip();
  pen.fillStyle = chequer.colour;
  const n = Math.ceil(100 / chequer.cell);
  for (let j = 0; j < n; j += 1) for (let i = 1 - (j % 2); i < n; i += 2) pen.fillRect(i * chequer.cell, j * chequer.cell, chequer.cell, chequer.cell);
  pen.restore();
}

function painted(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE * CELL;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) throw new Error('No 2D canvas to paint the banners on.');
  COATS.forEach((coat, k) => {
    pen.setTransform(CELL / 100, 0, 0, CELL / 100, (k % SIDE) * CELL, Math.floor(k / SIDE) * CELL);
    for (const patch of coat()) paint(pen, patch);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = false;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return texture;
}

/** Dyed cloth, seen from both sides; its uv is the coat's number twice over plus the place across it, and the place down it. */
function heraldCloth(): MeshStandardMaterial {
  const material = reflects(new MeshStandardMaterial({ name: 'mmwHeraldCloth', roughness: 0.88, side: DoubleSide }), [0.36, 0.27, 0.23]);
  const coats = textureUniform(material, painted);
  material.onBeforeCompile = (shader) => {
    shader.uniforms['coats'] = coats;
    shader.uniforms['finishGrain'] = { value: grainTile() };
    shader.vertexShader = 'varying vec2 vCloth;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = uv;');
    shader.fragmentShader = 'varying vec2 vCloth;\nuniform sampler2D coats;\nuniform sampler2D finishGrain;\n' + shader.fragmentShader.replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
      float coat = floor(vCloth.x * .5 + .25);
      vec2 cloth = vec2(vCloth.x - 2. * coat, vCloth.y);
      vec2 clothX = dFdx(vCloth), clothY = dFdy(vCloth);
      float thread = max(length(clothX), length(clothY));
      vec2 kept = clamp(cloth, vec2(.7 * thread + .002), vec2(1. - .7 * thread - .002));
      vec3 dye = textureGrad(coats, (kept + vec2(mod(coat, ${String(SIDE)}.), floor(coat / ${String(SIDE)}.))) / ${String(SIDE)}., clothX / ${String(SIDE)}., clothY / ${String(SIDE)}.).rgb;
      vec4 weave = texture(finishGrain, cloth * vec2(3.1, 2.3) + coat * .37);
      // A turned hem 25 mm wide inside a line of stitching.
      float hem = min(min(cloth.x, 1. - cloth.x), min(cloth.y, 1. - cloth.y));
      float lap = 1. - smoothstep(.0135 - thread, .0135 + thread, hem);
      float stitch = (1. - smoothstep(.0012, .0012 + thread, abs(hem - .0125))) * min(1., .0024 / thread);
      diffuseColor.rgb = dye * (1. + .1 * (weave.r - .5) + .1 * (weave.b - .5) - .08 * lap - .25 * stitch);`);
  };
  material.customProgramCacheKey = () => 'met-herald-cloth';
  return material;
}
export const heraldry = heraldCloth();

/** The west wall's seven from the south, then the east wall's: 4.475 m apart about the middle door, over the cases and the doors by turns. */
const XS: readonly number[] = [-3, -2, -1, 0, 1, 2, 3].map((k) => 74.875 + 4.475 * k);
/** Each banner's frame: its wall's plate, out along +Z. */
export const POLES: readonly Matrix4[] = [
  ...XS.map((x) => new Matrix4().setPosition(x, POLE_Y, AXIS_Z - WALL_HALF)),
  ...XS.map((x) => new Matrix4().makeRotationY(Math.PI).setPosition(x, POLE_Y, AXIS_Z + WALL_HALF)),
];

/** One hung cloth of coat `coat`: `from`..`to` out along the pole, `drop` long, its folds its own, drawn in `across` by `down` faces. */
export function hang(pen: Pen, coat: number, { from, to, drop }: { readonly from: number; readonly to: number; readonly drop: number }, rise: number, [across, down]: readonly [number, number] = [26, 5]): void {
  const random = seededRandom(7100 + coat);
  const [a, b, c] = [random(), random(), random()];
  const [fa, fb, fc] = [1.2 + 0.9 * random(), 2.7 + 1.1 * random(), 5 + 1.5 * random()];
  const lean = 0.05 * (random() - 0.5);
  const wave = (f: number, p: number): number[] => Array.from({ length: across + 1 }, (_, i) => Math.sin(2 * Math.PI * ((f * i) / across + p)));
  // The folds are the same all the way down, but for one that slants: a column's sines are taken once.
  const [broad, late, middle, ahead, fine] = [wave(fa, a), wave(fa, a + 0.2), wave(fb, b), wave(fb, b + 0.25), wave(fc, c)];
  let row = -1, deep = 0, cos = 1, sin = 0;
  pen.skin(across, down, (i, j): P3 => {
    const u = i / across, v = j / down;
    // So are a row's depth and slant.
    if (j !== row) {
      row = j;
      deep = 0.008 + 0.046 * v ** 0.8;
      cos = Math.cos(0.24 * Math.PI * v);
      sin = Math.sin(0.24 * Math.PI * v);
    }
    const fold = 0.9 * (broad[i] ?? 0) + 0.5 * ((middle[i] ?? 0) * cos + (ahead[i] ?? 0) * sin) + 0.22 * (fine[i] ?? 0);
    const out = from + (to - from) * (u + 0.012 * v * (1 - 2 * u));
    return [deep * fold + lean * v, out * rise - drop * v * (1 + 0.012 * (late[i] ?? 0) + 0.006 * (middle[i] ?? 0)), out];
  }, false, (i, j): P2 => [2 * coat + i / across, j / down]);
  // The sleeve round the pole.
  pen.skin(5, 1, (i, j): P3 => {
    const angle = (2 * Math.PI * i) / 5;
    const out = j === 0 ? from : to;
    return [0.026 * Math.sin(angle), out * rise + 0.026 * Math.cos(angle), out];
  }, false, (_i, j): P2 => [2 * coat + j, 0.006]);
}

export function bannerCloths(): BufferGeometry {
  const pen = new Pen().use(tone('#ffffff'));
  POLES.forEach((at, k) => {
    pen.at(at);
    hang(pen, k, CLOTH, POLE_RISE);
  });
  const geometry = sheet(pen.stone());
  geometry.deleteAttribute('color');
  return geometry;
}
