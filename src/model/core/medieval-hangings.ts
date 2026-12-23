/**
 * What hangs on the Medieval Sculpture Hall's walls, after docs/research/interior-images.md #P8 and #72: a wide dark hanging on each end wall of its aisles,
 * from 2.0 m up to 5.65 m, and tall tapestries along the aisles; two gilt altarpieces of many panels on the west wall either side of the doorway, behind the
 * choir screen; and high on the east wall, over the balcony, a copy of a gold-ground mosaic of three half figures 6 m wide. None is a likeness of a work: a
 * shader paints a meadow of flowers round a shield, striped cloth sown with roses, great curling leaves, and saints on gold, from numbers alone, so nothing
 * is fetched and nothing is drawn beforehand.
 */
import { MeshStandardMaterial } from 'three';
import type { BufferGeometry } from 'three';

import { grainTile } from '../finish-grain.js';
import { sheet } from '../lib/index.js';
import { Pen, tone } from '../mmw/armor-mesh.js';
import { reflects } from '../reflects.js';
import { L1, VAUX_HALL_EAST_Z, VAUX_HALL_WEST_Z } from './constants.js';
import { INTERIOR } from './layout.js';
import { MIDDLES } from './medieval-dims.js';
import { placed } from './shapes.js';

type Kind = 'meadow' | 'roses' | 'leaves' | 'altar' | 'mosaic' | 'verdure';
interface Hanging { readonly kind: Kind; readonly w: number; readonly h: number; readonly foot: number; readonly x: number; readonly z: number; readonly facing: number }
const NUMBER: Readonly<Record<Kind, number>> = { meadow: 0, roses: 1, leaves: 2, altar: 3, mosaic: 4, verdure: 5 };

/** The aisles' plaster faces, where their linings stand (./medieval-ends.ts). */
const WALL = INTERIOR.a[2] - 0.032;
const [EAST, NORTH, SOUTH] = [0, Math.PI / 2, -Math.PI / 2];
const cloth = (kind: 'meadow' | 'roses' | 'verdure', bay: number, side: 1 | -1, w: number, h: number): Hanging => ({ kind, w, h, foot: 5.4 - h, x: side * WALL, z: MIDDLES[bay] ?? 0, facing: side > 0 ? SOUTH : NORTH });
/** #72 and #P8 agree on the foot and the top within 10 cm; the pier hides the ends, which reach at least from 8.4 to 12.4 m off the axis. */
const atEnd = (side: 1 | -1, end: 'west' | 'east'): Hanging => ({ kind: 'leaves', w: 5, h: 3.65, foot: 2, x: side * 10.8, z: end === 'west' ? VAUX_HALL_WEST_Z : VAUX_HALL_EAST_Z, facing: end === 'west' ? EAST : Math.PI });
export const HANGINGS: readonly Hanging[] = [
  cloth('meadow', 0, -1, 4.7, 4.1), cloth('roses', 1, -1, 3.6, 3.5), cloth('verdure', 4, -1, 4.9, 4.2), cloth('meadow', 5, -1, 3.8, 3.6),
  cloth('verdure', 0, 1, 4.6, 4.1), cloth('roses', 4, 1, 3.7, 3.6), cloth('meadow', 5, 1, 4.9, 4.2),
  atEnd(-1, 'west'), atEnd(1, 'west'), atEnd(-1, 'east'), atEnd(1, 'east'),
  { kind: 'altar', w: 1.9, h: 2.45, foot: 1.12, x: -3.7, z: VAUX_HALL_WEST_Z, facing: EAST }, { kind: 'altar', w: 1.85, h: 2.5, foot: 1.12, x: 3.7, z: VAUX_HALL_WEST_Z, facing: EAST },
  { kind: 'mosaic', w: 6, h: 4.1, foot: 9.65, x: -0.05, z: VAUX_HALL_EAST_Z, facing: Math.PI },
];

/** A hanging's number is the uv's x in eights, so a point's own place in metres from the middle of its foot is what is left. */
const STRIDE = 8;
const number = (v: number): string => v.toFixed(3);

const painting = /* glsl */ `
  varying vec2 vHung;
  const vec3 HUNG[${String(HANGINGS.length)}] = vec3[](${HANGINGS.map(({ kind, w, h }) => `vec3(${number(w)}, ${number(h)}, ${number(NUMBER[kind])})`).join(', ')});
  const vec3 DYES[7] = vec3[](vec3(.3, .05, .035), vec3(.06, .1, .19), vec3(.4, .27, .1), vec3(.5, .42, .3), vec3(.07, .12, .06), vec3(.17, .07, .035), vec3(.26, .06, .08));
  const vec3 GOLD = vec3(.46, .31, .11);

  float chance(vec2 at) {
    vec3 q = fract(at.xyx * vec3(.1031, .103, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float under(float edge, float v, float soft) { return 1. - smoothstep(edge - soft, edge + soft, v); }
  vec3 dyed(float seed) { return DYES[int(mod(floor(seed * 97.), 7.))]; }
  void lay(inout vec3 ground, vec3 colour, float cover) { ground = mix(ground, colour, clamp(cover, 0., 1.)); }

  // A robed figure one unit high, its feet at the origin, laid on the ground: gown, open mantle with its folds, hands, face, hair and a halo or a hat.
  void robed(inout vec3 ground, vec2 p, float seed, float halo, float soft) {
    if (abs(p.x) > .3 || p.y < -.05 || p.y > 1.1) return;
    float turn = seed - .5;
    p.x -= .16 * turn * p.y * p.y;
    float y = clamp(p.y, 0., .86);
    float half1 = mix(.2, .095, smoothstep(.0, .56, y)) + .045 * smoothstep(.56, .74, y) - .1 * smoothstep(.77, .86, y) + .035 * under(.09, abs(y - .6), .05);
    vec3 gown = dyed(seed), mantle = dyed(fract(seed * 7.31 + .37));
    if (halo > 0.) lay(ground, GOLD * 1.25, under(.098, length(p - vec2(0., .92)), soft) - .45 * under(.088, length(p - vec2(0., .92)), soft));
    lay(ground, vec3(.12, .06, .025), under(1., length((p - vec2(0., .92)) / vec2(.058, .066)), soft * 14.));
    float open1 = .02 + .1 * smoothstep(.75, 0., y) * (.6 + .8 * fract(seed * 3.7));
    vec3 dress = mix(gown, mantle, smoothstep(-soft, soft, abs(p.x + .03 * sin(6. * y + 9. * seed)) - open1));
    float fold = sin(p.x / half1 * 8. + 2.5 * sin(4. * y + 11. * seed));
    dress *= 1. + .42 * fold * under(.016, soft, .012) * smoothstep(.74, .4, y);
    dress = mix(dress, GOLD, .8 * under(.007, abs(abs(p.x + .03 * sin(6. * y + 9. * seed)) - open1), soft) * step(y, .74));
    lay(ground, dress, under(half1, abs(p.x), soft) * step(0., p.y) * under(.85, p.y, soft));
    lay(ground, vec3(.42, .25, .14), under(1., length((p - vec2(.02 * sign(turn), .63)) / vec2(.034, .02)), soft * 30.));
    vec2 look = p - vec2(.008 * sign(turn), .905);
    vec3 skin = vec3(.45, .29, .17) * (1. - .6 * under(.007, length(vec2(abs(look.x) - .015, look.y - .012)), soft) - .4 * under(.005, length(look * vec2(.45, 1.) + vec2(0., .024)), soft));
    lay(ground, skin, under(1., length(look / vec2(.037, .05)), soft * 18.));
    if (halo <= 0.) lay(ground, dyed(fract(seed * 5.9)), under(1., length((p - vec2(-.02 * sign(turn), .975)) / vec2(.085, .034)), soft * 14.));
  }

  // Flowers scattered one to a cell, each a ring of petals round a heart, with leaves behind.
  void sown(inout vec3 ground, vec2 p, float cell, float size, float soft, vec3 leaf) {
    vec2 id = floor(p / cell);
    vec2 q = (fract(p / cell) - .5) * cell - .32 * cell * (vec2(chance(id), chance(id + 7.7)) - .5);
    float r = length(q), a = atan(q.y, q.x);
    float kept = under(.3 * size, soft, .2 * size);
    lay(ground, leaf, .8 * kept * under(size * (.98 + .36 * sin(3. * a + 6. * chance(id + 2.))), r, soft));
    lay(ground, mix(vec3(.62, .5, .36), DYES[0] * 1.3, step(.5, chance(id + 4.4))), kept * under(size * (.62 + .16 * cos(5. * a)), r, soft));
    lay(ground, GOLD, kept * under(size * .22, r, soft));
  }

  // Small plants on a dark ground, two layers of them, a cell to each: a fan of leaves and three blossoms.
  void meadow(inout vec3 ground, vec2 p, float cell, float soft) {
    for (int k = 0; k < 2; k++) {
      vec2 at = p / cell + .5 * float(k);
      at.x += .5 * mod(floor(at.y), 2.);
      vec2 id = floor(at) + 31. * float(k);
      vec2 jog = vec2(chance(id), chance(id + 3.7)) - .5;
      vec2 q = (fract(at) - .5 - vec2(.1, .22) * jog) * cell;
      float own = chance(id + 9.1), s = cell * (.72 + .24 * own);
      vec2 b = q + vec2(0., .38 * s);
      float r = length(b), a = atan(b.x, b.y + 1e-5);
      vec3 leaf = mix(vec3(.05, .085, .04), vec3(.115, .12, .05), chance(id + 5.3));
      lay(ground, leaf * (.7 + .6 * r / s), under(s * (.27 + .19 * cos((5. + floor(3. * own)) * a + 2. * jog.x)) * step(abs(a), 1.75), r, soft));
      vec3 bloom = own < .32 ? DYES[0] : own < .58 ? DYES[3] : own < .78 ? DYES[2] : own < .9 ? DYES[6] : vec3(.13, .17, .25);
      for (float i = -1.; i < 1.5; i += 1.) {
        vec2 f = q - s * vec2(.27 * i + .1 * jog.y, .3 - .17 * abs(i) + .1 * jog.x);
        float turn = atan(f.y, f.x + 1e-5), far1 = length(f);
        lay(ground, bloom * (.8 + 2. * far1 / s), under(s * (.095 + .028 * cos(5. * turn + 6. * own)), far1, soft));
        lay(ground, own < .78 ? GOLD : DYES[3], under(s * .035, far1, soft));
      }
    }
  }

  // The border of a tapestry: flowers and fruit on a brown ground between two lines.
  vec3 bordered(vec3 c, vec2 p, float w, float h, float soft) {
    vec2 rim = vec2(.5 * w - abs(p.x), min(p.y, h - p.y));
    float edge = min(rim.x, rim.y);
    if (edge >= .3) return c;
    vec3 b = vec3(.055, .032, .022);
    meadow(b, vec2(rim.x < rim.y ? p.y + 5. : p.x, edge - .01), .27, soft);
    lay(b, GOLD * .8, under(.011, abs(edge - .285), soft) + under(.009, abs(edge - .035), soft));
    return b;
  }

  // A quartered shield half a metre wide in a wreath.
  void arms(inout vec3 ground, vec2 p, float soft) {
    float r = length(p), a = atan(p.y, p.x + 1e-5);
    lay(ground, vec3(.12, .14, .055) * (.6 + .8 * abs(fract(a * 5.25 + 5. * r) - .5)), under(.075 + .015 * sin(24. * a), abs(r - .57), soft));
    lay(ground, DYES[0], under(.03, length(vec2(abs(fract(a * .955 + .5) - .5) / .955 * .57, r - .57)), soft));
    float low = clamp(-(p.y + .02) / .34, 0., 1.);
    float half1 = .25 * sqrt(1. - low * low);
    float in1 = max(abs(p.x) - half1, p.y - .27);
    if (p.y < -.36) in1 = 1.;
    bool one = (p.x < 0.) == (p.y > -.02);
    vec2 q = vec2(abs(p.x) - .125, p.y > -.02 ? p.y - .12 : p.y + .15);
    vec3 field = one ? DYES[0] : DYES[1] * 1.15;
    lay(field, one ? DYES[3] : GOLD, one ? under(.036, abs(.71 * (q.x + q.y)), soft) : under(.032, length(vec2(abs(q.x) - .05, abs(q.y) - .06)), soft));
    lay(field, vec3(.03, .02, .02), under(.005, min(abs(p.x), abs(p.y + .02)), soft));
    lay(ground, GOLD, under(.014, in1, soft));
    lay(ground, field, under(0., in1, soft));
  }

  vec3 flowered(vec2 p, float w, float h, float soft) {
    vec3 c = vec3(.026, .042, .046);
    meadow(c, p, .24, soft);
    vec2 q = p - vec2(0., .52 * h);
    if (length(q) < .7) { lay(c, vec3(.03, .045, .045), under(.55, length(q), soft)); arms(c, q, soft); }
    return bordered(c, p, w, h, soft);
  }

  // Great leaves that curl over one another, each ribbed and lit along its edge.
  vec3 leaves(vec2 p, float w, float h, float seed, float soft) {
    vec3 c = vec3(.022, .036, .038);
    for (int k = 0; k < 4; k++) {
      float cell = .95 - .14 * float(k);
      vec2 at = p + vec2(.37, .53) * (float(k) + seed), id = floor(at / cell);
      vec2 q = (fract(at / cell) - .5) * cell - .2 * cell * (vec2(chance(id), chance(id + 3.1)) - .5);
      float r = length(q), a = atan(q.y, q.x + 1e-5) + 6.28 * chance(id + 8.) + 2.6 * r / cell;
      float lobe = cell * (.33 + .1 * cos(3. * a) + .045 * cos(11. * a) + .015 * cos(23. * a));
      vec3 green = mix(vec3(.045, .1, .095), vec3(.16, .16, .06), chance(id + 5.));
      green *= .55 + .75 * smoothstep(.25 * lobe, lobe, r) - .3 * under(.12, abs(sin(5.5 * a)), .1) + .25 * under(.1, abs(sin(1.5 * a + 1.57)), .08);
      lay(c, vec3(.014, .02, .022), under(lobe + .018, r, soft));
      lay(c, green, under(lobe, r, soft));
    }
    sown(c, p, .62, .075, soft, vec3(.07, .1, .04));
    return bordered(c, p, w, h, soft);
  }

  vec3 roses(vec2 p, float w, float h, float seed, float soft) {
    float band = mod(floor((p.x + 9.) / .46), 3.);
    vec3 c = band < .5 ? vec3(.44, .37, .26) : band < 1.5 ? vec3(.25, .05, .035) : vec3(.075, .115, .06);
    float bough = abs(fract((p.x + .1 * sin(2.3 * p.y + 5. * seed)) / .46) - .5) * .46;
    lay(c, vec3(.05, .085, .03), .9 * under(.014, bough, soft));
    sown(c, p + vec2(0., .1 * seed), .23, .064, soft, vec3(.06, .1, .035));
    return bordered(c, p, w, h, soft);
  }

  // Panels in a gilt frame, taller in the middle: three rows of small ones on each side, a great one in the middle under a lesser, a row at the foot; saints
  // on gold under arches, all brown with old varnish.
  vec3 altar(vec2 p, float w, float h, float seed, float soft) {
    float centre = .2 * w, wing = .15 * w, foot = .32;
    bool aside = abs(p.x) > centre, low = p.y < foot;
    float column = aside ? 1. + min(1., floor((abs(p.x) - centre) / wing)) : 0.;
    float side = (h - .4 - foot) / 3.;
    float row = floor((p.y - foot) / side);
    vec2 room = low ? vec2(w / 7., foot) : aside ? vec2(wing, side) : vec2(2. * centre, row < 2. ? 2. * side : h - foot - 2. * side);
    vec2 q = low ? vec2((fract(p.x / w * 7. + .5) - .5) * room.x, p.y) : vec2(aside ? abs(p.x) - centre - wing * (column - .5) : p.x, aside ? p.y - foot - row * side : p.y - foot - (row < 2. ? 0. : 2. * side));
    float own = low ? 9. + floor(p.x / w * 7. + .5) : row + 5. * column * sign(p.x);
    vec3 c = mix(vec3(.05, .055, .035), GOLD * .7, smoothstep(.35, .75, q.y / room.y + .25 * (chance(vec2(own, seed)) - .5)));
    float many = low ? 1. : aside ? 2. : row < 2. ? 4. : 3.;
    for (float k = 0.; k < many; k += 1.) {
      float each = chance(vec2(k + 3. * own, seed));
      float high = room.y * (low ? .74 : aside ? .7 : row < 2. ? .56 : .62);
      robed(c, (q - vec2((k - .5 * (many - 1.)) * room.x / (many + .1), .025 + .07 * room.y * mod(k, 2.))) / high, each, .8, soft / high);
    }
    // Each stands under a cusped arch.
    float arch = room.y - .035 - .22 * room.x * (1. - cos(6.28318 * q.x / room.x)) - .012 * abs(sin(18.85 * q.x / room.x));
    lay(c, GOLD * (.42 + .3 * abs(sin(70. * q.x) * sin(70. * q.y)) * under(.006, soft, .004)), smoothstep(arch - soft, arch + soft, q.y));
    float bar = min(.5 * room.x - abs(q.x), min(q.y, room.y - q.y));
    lay(c, GOLD * (.35 + 26. * max(bar, 0.)), under(.017, bar, soft));
    return c * vec3(.62, .55, .45);
  }

  vec3 mosaic(vec2 p, float w, float h, float soft) {
    vec2 tile = floor(p / .035);
    vec3 c = vec3(.5, .37, .17) * (.8 + .4 * chance(tile) * under(.02, soft, .015));
    lay(c, vec3(.26, .21, .12), under(.05, min(.5 * w - abs(p.x), h - p.y), soft));
    for (float k = -1.; k < 1.5; k += 1.) {
      vec2 q = p - vec2(k * 1.95, k == 0. ? .25 : 0.);
      q.x += k * .12 * (q.y - 2.4);
      vec2 head = q - vec2(0., 2.95);
      float ring = length(head);
      lay(c, GOLD * 1.35, under(.62, ring, soft));
      lay(c, vec3(.25, .05, .03), under(.02, abs(ring - .62), soft));
      if (k == 0.) lay(c, vec3(.3, .16, .06), under(.62, ring, soft) * under(.06, min(abs(head.x), abs(head.y)), soft));
      float shoulder = 2.5 - 1.1 * pow(abs(q.x), 1.9);
      vec3 robe = k < 0. ? vec3(.12, .14, .2) : k > 0. ? vec3(.24, .21, .14) : vec3(.12, .17, .25);
      robe = mix(robe, vec3(.42, .3, .15), k == 0. ? under(.25, abs(q.x + .1 - .1 * q.y), soft) : 0.);
      robe *= 1. + .35 * sin(9. * q.x + 3. * q.y + 2. * sin(3. * q.y));
      lay(c, robe, under(shoulder, q.y, soft) * under(.92, abs(q.x), soft));
      lay(c, k < 0. ? robe * .8 : vec3(.12, .06, .03), under(1., length(head / vec2(.36, .45)), soft * 2.));
      vec3 skin = vec3(.47, .34, .21) * (1. - .55 * under(.035, length(vec2(abs(head.x) - .09, (head.y - .03) * 1.6)), soft) - .3 * under(.02, abs(head.x - .01), soft) * step(-.12, head.y) * step(head.y, .06) - .4 * under(.05, length(vec2(head.x, (head.y + .2) * 3.)), soft));
      lay(c, skin, under(1., length((head + vec2(0., .06)) / vec2(.23, .33)), soft * 3.));
    }
    // What the mosaic has lost is plain plaster.
    float lost = p.y - .9 - .5 * sin(1.7 * p.x + 1.) - .22 * sin(5.1 * p.x);
    lay(c, vec3(.52, .5, .45), under(0., lost, soft + .01));
    return c;
  }

  vec3 hung(vec2 at, vec2 across, float wool) {
    int k = int(floor(at.x / ${String(STRIDE)}.));
    if (k < 0 || k >= ${String(HANGINGS.length)}) return vec3(.09, .05, .025);
    vec3 own = HUNG[k];
    vec2 p = vec2(at.x - ${String(STRIDE)}. * float(k) - 4., at.y);
    float soft = max(.0008, .6 * max(across.x, across.y)), seed = float(k) * 1.7 + 2.;
    if (abs(p.x) > .5 * own.x + .004 || p.y < -.004 || p.y > own.y + .004) return vec3(.09, .05, .025);
    if (own.z > 2.5 && own.z < 3.5) return altar(p, own.x, own.y, seed, soft);
    if (own.z > 3.5 && own.z < 4.5) return mosaic(p, own.x, own.y, soft);
    vec3 c = own.z < .5 ? flowered(p, own.x, own.y, soft) : own.z < 1.5 ? roses(p, own.x, own.y, seed, soft) : leaves(p, own.x, own.y, seed, soft);
    // The end walls' are nearly black (#P8). Wool woven sideways: its ribs lie level, 2.4 mm apart.
    float rib = .16 * sin(2618. * p.y) * under(.0007, soft, .0005);
    return c * (own.z < 4.5 && own.z > 1.5 ? .5 : 1.) * (1. + .55 * (wool - .5) + rib);
  }
`;

export const hangings = (() => {
  const material = reflects(new MeshStandardMaterial({ name: 'core.hallHangings', roughness: 0.92 }), [0.09, 0.08, 0.05]);
  material.onBeforeCompile = (shader) => {
    shader.uniforms['finishGrain'] = { value: grainTile() };
    shader.vertexShader = `varying vec2 vHung;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHung = uv;')}`;
    shader.fragmentShader = `uniform sampler2D finishGrain;\n${painting}${shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = hung(vHung, fwidth(vHung), texture(finishGrain, vHung * vec2(1.7, 4.1)).r);`)}`;
  };
  material.customProgramCacheKey = () => 'met-hall-hangings';
  return material;
})();

/** Every hanging in one mesh, in world metres. */
export function hallHangings(): BufferGeometry {
  const pen = new Pen().use(tone('#ffffff'));
  HANGINGS.forEach(({ kind, w, h, foot, x, z, facing }, k) => {
    const place = (u: number, v: number): readonly [number, number] => [STRIDE * k + 4 + u, v];
    pen.with(placed(x, L1 + foot, z, facing), () => {
      if (kind !== 'altar' && kind !== 'mosaic') {
        // A cloth hung by its upper edge bellies a little toward its foot.
        const across = 10;
        const out = (i: number, j: number): number => 0.05 + (j === 0 ? 1 : 0.35) * 0.022 * Math.sin(1.9 * i + k) + (j === 0 ? 0.03 : 0);
        pen.skin(across, 1, (i, j) => [w * (i / across - 0.5), h * j, out(i, j)], false, (i, j) => place(w * (i / across - 0.5), h * j));
        for (const s of [-1, 1]) {
          const i = s < 0 ? 0 : across;
          pen.skin(1, 1, (a, j) => [(s * w) / 2, h * j, s * (a - 0.5) > 0 ? 0 : out(i, j)]);
        }
        pen.box(-w / 2, h, 0, w / 2, h + 0.012, 0.07, 'z');
        return;
      }
      const deep = kind === 'altar' ? 0.16 : 0.06;
      const front = (x0: number, x1: number, y0: number, y1: number): void => { pen.skin(1, 1, (i, j) => [i === 0 ? x0 : x1, j === 0 ? y0 : y1, deep], false, (i, j) => place(i === 0 ? x0 : x1, j === 0 ? y0 : y1)); };
      const shoulder = kind === 'altar' ? h - 0.4 : h;
      const centre = 0.2 * w;
      front(-w / 2, w / 2, 0, shoulder);
      pen.box(-w / 2, 0, 0, w / 2, shoulder, deep, 'zZ');
      if (kind !== 'altar') return;
      front(-centre, centre, shoulder, h);
      pen.box(-centre, shoulder, 0, centre, h, deep, 'zZy');
      // Pinnacles on its posts, and the table it stands on.
      for (const s of [-1, 1]) for (const [u, y] of [[s * (w / 2 - 0.03), shoulder], [s * (centre - 0.03), h]] as const) pen.with(placed(u, y, deep / 2), () => { pen.lathe([[0.03, 0], [0.03, 0.09], [0, 0.2]], 4, 30); });
      pen.box(-w / 2 - 0.12, -0.1, 0, w / 2 + 0.12, 0, 0.62, 'z');
      pen.box(-w / 2 - 0.02, -foot, 0, w / 2 + 0.02, -0.1, 0.5, 'zyY');
    });
  });
  const geometry = sheet(pen.stone());
  geometry.deleteAttribute('color');
  return geometry;
}
