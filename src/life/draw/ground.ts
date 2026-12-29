/**
 * The dark that people leave on what they stand and sit on, close by, where no shadow map is fine enough. Their shoes and bodies hide part of the sky, which takes from the soft light,
 * and shoes and shins keep the sun off the ground beside them, which takes from the sun's: a map of a whole plaza leaves out whatever is lower than a hand's breadth or thinner than one.
 * So the material is three's own lit one, asked how much of the light at that place is soft and how much the sun's. What it draws multiplies what is there.
 * In the hall most light comes down from its three domes, and a person keeps a part of each one's from the floor: two or three soft shadows, which lead away from the domes.
 */
import { BufferAttribute, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshStandardMaterial, OneFactor, SrcColorFactor, ZeroFactor } from 'three';
import { NAVE_MID_Z } from '../../model/hunt/dims.js';
import { BAYS, SPRING } from '../../model/hunt/hall-dims.js';
import { GLOBES } from '../../model/hunt/lamps.js';
import type { Ankle, Shoe } from '../rig/gait.js';

/** Marks for each person at most: the feet's, one for each tread they stand on, the body's, its shadows under the domes, and that of a seat or a knee on the floor. */
export const MARKS = 5;
/** Numbers for each mark, four for each of these. */
const FIELDS = ['aAt', 'aEdge', 'aWhat', 'aFootL', 'aLegL', 'aFootR', 'aLegR', 'aTilt', 'aSoleL', 'aSoleR', 'aToes'] as const;
const ROW = FIELDS.length * 4;
/** What a mark is of. */
const FEET = 0, STANDS = 1, SITS = 2, DOMES = 3;
/** Metres the dark of a foot, a standing body and a seat reaches. */
const NEAR = 0.36, ROUND = 1.5, SEAT = 0.75, LONG = 2.2;
/**
 * The share of the floor's light that a dome gives it: `EVEN` stands for all the rest, in the units of the domes' own, height over distance cubed. Fitted to P1 (interior-images.md),
 * where the floor half a metre into someone's shadow keeps 0.57 to 0.76 of the light beside it, and has 0.6 at a shoe's edge.
 */
const EVEN = 0.0024;
/** Metres up to which the shadow of a seated body is drawn here. The widest map looks for the sun from 14 cm over the ground on (src/viewer/light/sun-shadows.ts, OFF_SURFACE). */
const LOW = 0.17;

/** The ground round a mark: where it is flat, x from and to and z from and to, for a mark would hang over the edge of its tread; how much it rises for each metre along x and z; and how high over it a mat lies that the mark must not end up under. */
export interface Spread {
  readonly flat: [number, number, number, number];
  readonly tilt: [number, number];
  over: number;
}

/** The three places on the sole that can touch the ground. Keep the shin on the
 * ankle while the foot turns on its heel or ball (rig/gait.ts). Distances
 * along the shoe are from the ankle, heights from the world's zero. */
export class Leg {
  x = 0;
  z = 0;
  sin = 0;
  cos = 1;
  sole = 0;
  kneeX = 0;
  kneeY = 0;
  kneeZ = 0;
  heel = 0;
  heelY = 0;
  ball = 0;
  ballY = 0;
  toe = 0;
  toeY = 0;
  baseX = 0;
  baseZ = 0;

  place(ankle: Ankle, shoe: Shoe): void {
    const { x, y, z, yaw, pitch, toes } = ankle, { high, heel, ball } = shoe;
    this.x = x;
    this.z = z;
    this.sin = Math.sin(yaw);
    this.cos = Math.cos(yaw);
    this.sole = y - high;
    const c = Math.cos(pitch), s = Math.sin(pitch), along = high * s, below = y - high * c;
    this.heel = along - heel * c;
    this.heelY = below - heel * s;
    this.ball = along + ball * c;
    this.ballY = below + ball * s;
    // The rounded end of the mark is centred 40 mm past the ball on a 300 mm shoe.
    const pad = ball * (40 / 135);
    this.toe = this.ball + pad * Math.cos(pitch + toes);
    this.toeY = this.ballY + pad * Math.sin(pitch + toes);
    // Follow the tread where the planted foot would stand flat. At the edge
    // of the step the tilted ankle can be over the next tread already.
    const back = pitch > 0 ? this.heel + heel : this.ball - ball;
    this.baseX = x + this.sin * back;
    this.baseZ = z + this.cos * back;
  }
}

const FRAGMENT = /* glsl */ `
varying vec2 vOff;
flat varying float vReach;
flat varying vec4 vWhat, vFootL, vLegL, vFootR, vLegR, vSoleL, vSoleR, vToes;
/** Across the shoe and along it, from the ankle. */
vec2 toShoe(vec4 foot) {
  vec2 q = vOff - foot.xy;
  return vec2(q.x * foot.w - q.y * foot.z, q.x * foot.z + q.y * foot.w);
}
float capsule(vec2 q, float half_, float r) { return length(vec2(q.x, max(0., abs(q.y) - half_))) - r; }
/** Share of the sky, as a level floor sees it, that a wall hides, or the side of a post between two heights, or a disc overhead. */
float wall(float s, float high) { return 0.5 * (1. - s / sqrt(s * s + high * high)); }
float post(float s, float r, float low, float high) { return asin(r / sqrt(s * s + r * r)) / PI * (high * high / (high * high + s * s) - low * low / (low * low + s * s + 1e-6)); }
float disc(float s, float r, float high) {
  float a = high * high + s * s, b = r * r;
  return 0.5 * (1. - (a - b) / sqrt((a + b) * (a + b) - 4. * b * s * s));
}
/** The ring of globes round a dome's eye, and what a round post \`r\` thick keeps of its light \`d\` away from the line to its middle, where that ring looks \`b\` wide. */
const vec3 DOME[3] = vec3[3](${BAYS.map(({ x }) => `vec3(${x.toFixed(3)}, ${(SPRING + GLOBES.y).toFixed(3)}, ${NAVE_MID_Z.toFixed(3)})`).join(', ')});
float before(float d, float r, float b) { return smoothstep(-1., 1., (r - d) / b) - smoothstep(-1., 1., (-r - d) / b); }
/** What of a dome's light a standing body keeps from the floor: its trunk with the arms and its head, each between two heights, and its legs, each from its foot up to the hip. \`dome\` is seen from between the feet. */
float shaded(vec3 dome, float size, float wide) {
  float flat_ = max(.05, length(dome.xz)), slope = dome.y / flat_, softer = sqrt(1. + 1. / (slope * slope)) * ${GLOBES.r.toFixed(2)} / length(dome);
  vec2 way = dome.xz / flat_;
  float behind = -dot(vOff, way), most = 0., legs = 0.;
  for (int i = 0; i < 2; i++) {
    vec3 part = i == 0 ? vec3(.86, 1.38, .2) : vec3(1.5, 1.6, .095);
    float t = clamp(behind, part.x * size / slope, part.y * size / slope);
    most = max(most, before(length(vOff + way * t), part.z * wide, .015 + t * slope * softer));
    vec2 foot = i == 0 ? vFootL.xy : vFootR.xy, hip = -way * .84 * size / slope - .7 * foot;
    float up = clamp(dot(vOff - foot, hip) / dot(hip, hip), 0., 1.);
    legs += before(length(vOff - foot - up * hip), mix(.036, .085, up) * wide, .015 + up * .84 * size * softer);
  }
  return max(most, min(1., legs));
}
/** A sole holds the offsets and heights of the heel and ball. Toes turn about the ball. */
float skyless(vec4 foot, vec4 leg, vec4 sole, vec2 toe, float size, float thick) {
  vec2 q = toShoe(foot);
  float h = mix(sole.y, sole.w, clamp((q.y - sole.x) / max(.001, sole.z - sole.x), 0., 1.));
  h = mix(h, toe.y, clamp((q.y - sole.z) / max(.001, toe.x - sole.z), 0., 1.));
  if (h < -.05) return 0.;
  float down = 1. - smoothstep(.02, .2, h), s = length(vOff - foot.xy);
  // Round the heel inside the back of the shoe.
  float start = mix(sole.x, sole.z, .17);
  q.y -= .5 * (start + toe.x);
  float shoe = .8 * wall(max(0., capsule(q, .5 * (toe.x - start), .045 * size)), .06) * (1. - smoothstep(.55, 1., length(q) / ${NEAR.toFixed(2)}));
  return 1. - (1. - shoe * down) * (1. - post(s, thick, max(0., leg.x), .8 * size) * (1. - smoothstep(.35, .95, s)));
}
/** Distance to a projected section of a sole, squared. */
float onSole(vec2 a, vec2 b) {
  vec2 d = b - a;
  vec2 off = a + d * clamp(-dot(a, d) / max(1e-7, dot(d, d)), 0., 1.);
  return dot(off, off);
}
/** The shoe's shadow follows its bent sole. The shin still runs from ankle to knee. */
float hidden(vec4 foot, vec4 leg, vec4 sole, vec2 toe, float size, float thick, vec2 aside, float fine) {
  float least = 1.;
  vec2 turned = vec2(aside.x * foot.w - aside.y * foot.z, aside.x * foot.z + aside.y * foot.w);
  vec2 q = toShoe(foot), heel = mix(sole.xy, sole.zw, .17);
  if (min(min(sole.y, sole.w), toe.y) > -.05) for (int i = 0; i < 4; i++) {
    float up = .03 * float(i);
    vec2 fromHeel = q - vec2(0., heel.x) + turned * max(0., heel.y + up);
    vec2 fromBall = q - vec2(0., sole.z) + turned * max(0., sole.w + up);
    vec2 fromToes = q - vec2(0., toe.x) + turned * max(0., toe.y + up);
    least = min(least, sqrt(min(onSole(fromHeel, fromBall), onSole(fromBall, fromToes))) - .045 * size * (1. - 3. * up));
  }
  // Clip both ends of the shin to the receiving tread. A kneeling
  // visitor can have the knee below the ankle, or level with it.
  float shoeCover = 1. - smoothstep(-fine, fine, least);
  float low = leg.x + 0.06, tall = leg.z - low;
  if (max(low, leg.z) <= 0.) return shoeCover;
  float from = low < 0. ? -low / tall : 0., until = leg.z < 0. ? -low / tall : 1.;
  vec2 a = vOff - foot.xy + aside * low, b = aside * tall - (vec2(leg.y, leg.w) - foot.xy);
  a += b * from;
  b *= until - from;
  float up = clamp(-dot(a, b) / max(1e-6, dot(b, b)), 0., 1.), blur = fine + 0.03 * up;
  return max(shoeCover, 1. - smoothstep(-blur, blur, length(a + b * up) - thick));
}
`;

const DARK = /* glsl */ `
float dark, sunless = 0.;
float size = vWhat.w;
if (vWhat.y == ${DOMES.toFixed(1)}) {
  vec3 seen[3], given;
  for (int i = 0; i < 3; i++) {
    seen[i] = DOME[i] - vLegL.xyz;
    given[i] = seen[i].y / pow(length(seen[i]), 3.);
  }
  given /= given.x + given.y + given.z + ${EVEN.toFixed(4)};
  dark = given.x * shaded(seen[0], size, vWhat.z) + given.y * shaded(seen[1], size, vWhat.z) + given.z * shaded(seen[2], size, vWhat.z);
  dark *= 1. - smoothstep(0.7, 1., length(vOff) / vReach);
} else if (vWhat.y == ${FEET.toFixed(1)}) dark = 1. - (1. - skyless(vFootL, vLegL, vSoleL, vToes.xy, size, vWhat.z)) * (1. - skyless(vFootR, vLegR, vSoleR, vToes.zw, size, vWhat.z));
else {
  float s = length(vOff);
  dark = vWhat.y == ${STANDS.toFixed(1)} ? disc(s, vWhat.z, 0.8 * size) + post(s, vWhat.z, 0.8 * size, 1.65 * size) : wall(max(0., capsule(toShoe(vFootL), 0.1, vWhat.z)), 0.5);
  dark *= 1. - smoothstep(0.55, 1., s / vReach);
}
#if NUM_DIR_LIGHTS > 0
  vec3 sun = inverseTransformDirection(directionalLights[0].direction, viewMatrix);
  if (vWhat.y != ${STANDS.toFixed(1)} && vWhat.y != ${DOMES.toFixed(1)} && sun.y > 0.1) {
    vec2 aside = sun.xz / sun.y;
    float fine = 0.004 + 0.5 * (length(dFdx(vOff)) + length(dFdy(vOff)));
    if (vWhat.y == ${FEET.toFixed(1)}) sunless = max(hidden(vFootL, vLegL, vSoleL, vToes.xy, size, vWhat.z, aside, fine), hidden(vFootR, vLegR, vSoleR, vToes.zw, size, vWhat.z, aside, fine));
    else for (int i = 0; i < 4; i++) {
      vec2 turned = vec2(aside.x * vFootL.w - aside.y * vFootL.z, aside.x * vFootL.z + aside.y * vFootL.w);
      sunless = max(sunless, 1. - smoothstep(-fine, fine, capsule(toShoe(vFootL) + turned * ${LOW.toFixed(2)} * float(i) / 3., 0.1, vWhat.z)));
    }
    sunless *= 1. - smoothstep(0.9, 1., max(abs(vOff.x), abs(vOff.y)) / vReach);
  }
#endif
vec3 soft = reflectedLight.indirectDiffuse, softly = clamp(soft / max(vec3(1e-5), soft + reflectedLight.directDiffuse), 0., 1.);
vec3 left = 1. - vWhat.x * (dark * softly + sunless * (1. - softly));
#ifdef TONE_MAPPING
  left = pow(left, vec3(0.45));
#endif
gl_FragColor = vec4(left, 1.);
`;

function material(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0, transparent: true, depthWrite: false });
  m.name = 'visitors-ground';
  m.blending = CustomBlending;
  m.blendSrc = m.blendSrcAlpha = ZeroFactor;
  m.blendDst = SrcColorFactor;
  m.blendDstAlpha = OneFactor;
  m.polygonOffset = true;
  m.polygonOffsetFactor = -1;
  m.polygonOffsetUnits = -4;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 ${FIELDS.join(', ')};\nvarying vec2 vOff;\nflat varying float vReach;\nflat varying vec4 vWhat, vFootL, vLegL, vFootR, vLegR, vSoleL, vSoleR, vToes;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3(clamp(aAt.x + position.x * aAt.w, aEdge.x, aEdge.y), aAt.y + 0.003 + aTilt.z, clamp(aAt.z + position.z * aAt.w, aEdge.z, aEdge.w));
        vOff = transformed.xz - aAt.xz;
        transformed.y += dot(vOff, aTilt.xy);
        vReach = aAt.w;
        vWhat = aWhat;
        vFootL = aFootL;
        vLegL = aLegL;
        vFootR = aFootR;
        vLegR = aLegR;
        vSoleL = aSoleL;
        vSoleR = aSoleR;
        vToes = aToes;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${FRAGMENT}`)
      .replace('#include <opaque_fragment>', DARK)
      .replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '').replace('#include <fog_fragment>', '');
  };
  m.customProgramCacheKey = () => 'visitors-ground';
  return m;
}

export class Ground {
  readonly mesh: Mesh<InstancedBufferGeometry, MeshStandardMaterial>;
  /** Everyone's marks, kept until they are laid afresh; how many each has; and who shows in this picture. */
  private readonly rows: Float32Array;
  private readonly many: Uint8Array;
  private readonly shown: Int32Array;
  private readonly buffers: readonly InstancedBufferAttribute[];
  private who = 0;
  private people = 0;
  private count = 0;

  constructor(people: number) {
    const g = new InstancedBufferGeometry(), most = people * MARKS;
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.rows = new Float32Array(most * ROW);
    this.many = new Uint8Array(people);
    this.shown = new Int32Array(people);
    this.buffers = FIELDS.map((name) => {
      const b = new InstancedBufferAttribute(new Float32Array(most * 4), 4);
      b.setUsage(DynamicDrawUsage);
      g.setAttribute(name, b);
      return b;
    });
    g.instanceCount = 0;
    this.mesh = new Mesh(g, material());
    this.mesh.name = 'visitors-ground';
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    // Before glass and water, which it must not darken.
    this.mesh.renderOrder = -1;
  }

  clear(): void {
    this.people = this.count = 0;
  }

  /** What is laid next is this person's, and all they have. */
  of(person: number): void {
    this.who = person;
    this.many[person] = 0;
    this.shown[this.people++] = person;
  }

  /** Shows this person's marks as they were last laid. */
  again(person: number): void {
    this.shown[this.people++] = person;
  }

  /** Under someone's feet, on the ground at `x`, `y`, `z`: both legs, whether or not they stand on this very tread. `thick`: half a shin's thickness, clothes and all. */
  feet(x: number, y: number, z: number, legs: readonly [Leg, Leg], thick: number, size: number, strength: number, on: Spread): void {
    // Far enough for the knees' shadows under a sun 35 degrees up.
    const o = this.mark(x, y, z, 0.2 + 0.5 * Math.hypot(legs[0].x - legs[1].x, legs[0].z - legs[1].z) + 1.45 * (Math.max(legs[0].kneeY, legs[1].kneeY) - y), strength, FEET, thick, size, on);
    if (o < 0) return;
    const { rows } = this;
    for (const k of [0, 1] as const) {
      const l = legs[k], at = o + 12 + k * 8;
      rows[at] = l.x - x;
      rows[at + 1] = l.z - z;
      rows[at + 2] = l.sin;
      rows[at + 3] = l.cos;
      rows[at + 4] = l.sole - y;
      rows[at + 5] = l.kneeX - x;
      rows[at + 6] = l.kneeY - y;
      rows[at + 7] = l.kneeZ - z;
      const base = y + (l.x - x) * on.tilt[0] + (l.z - z) * on.tilt[1];
      const rise = l.sin * on.tilt[0] + l.cos * on.tilt[1], sole = o + 32 + k * 4, toe = o + 40 + k * 2;
      rows[sole] = l.heel;
      rows[sole + 1] = l.heelY - base - l.heel * rise;
      rows[sole + 2] = l.ball;
      rows[sole + 3] = l.ballY - base - l.ball * rise;
      rows[toe] = l.toe;
      rows[toe + 1] = l.toeY - base - l.toe * rise;
    }
  }

  /** Under and round a standing body, from the hips up a post as thick as `radius`; its legs go with the feet. */
  stands(x: number, y: number, z: number, radius: number, size: number, strength: number, on: Spread): void {
    this.mark(x, y, z, ROUND, strength, STANDS, radius, size, on);
  }

  /** The shadows of a body on these legs under the hall's domes. `wide`: how much broader than most it is. */
  domes(x: number, y: number, z: number, legs: readonly [Leg, Leg], wide: number, size: number, strength: number, on: Spread): void {
    const o = this.mark(x, y, z, LONG, strength, DOMES, wide, size, on);
    if (o < 0) return;
    this.rows[o + 12] = legs[0].x - x;
    this.rows[o + 13] = legs[0].z - z;
    this.rows[o + 16] = x;
    this.rows[o + 17] = y;
    this.rows[o + 18] = z;
    this.rows[o + 20] = legs[1].x - x;
    this.rows[o + 21] = legs[1].z - z;
  }

  /** Round someone who sits facing `yaw`. */
  sits(x: number, y: number, z: number, yaw: number, radius: number, strength: number, on: Spread): void {
    const o = this.mark(x, y, z, SEAT, strength, SITS, radius, 1, on);
    if (o < 0) return;
    this.rows[o + 12] = this.rows[o + 13] = 0;
    this.rows[o + 14] = Math.sin(yaw);
    this.rows[o + 15] = Math.cos(yaw);
  }

  private mark(x: number, y: number, z: number, reach: number, strength: number, what: number, radius: number, size: number, on: Spread): number {
    const { rows, many, who } = this, had = many[who] ?? 0;
    if (strength <= 0.004 || had >= MARKS) return -1;
    many[who] = had + 1;
    const o = (who * MARKS + had) * ROW;
    rows[o] = x;
    rows[o + 1] = y;
    rows[o + 2] = z;
    rows[o + 3] = reach;
    for (const c of [0, 1, 2, 3] as const) rows[o + 4 + c] = on.flat[c];
    rows[o + 8] = strength;
    rows[o + 9] = what;
    rows[o + 10] = radius;
    rows[o + 11] = size;
    // A second tread can put a foot here one frame and a body here the next. Keep a fresh pose independent of the previous marks.
    if (what !== FEET) rows.fill(0, o + 12, o + ROW);
    rows[o + 28] = on.tilt[0];
    rows[o + 29] = on.tilt[1];
    rows[o + 30] = on.over;
    return o;
  }

  /** Hands what was added since `clear` to the graphics card. */
  update(): void {
    const { rows, many, shown, buffers, mesh } = this;
    let count = 0;
    for (let n = 0; n < this.people; n++) for (let k = 0, i = shown[n] ?? 0; k < (many[i] ?? 0); k++, count++) for (let f = 0, o = (i * MARKS + k) * ROW; f < buffers.length; f++) {
      const to = buffers[f]?.array;
      if (to !== undefined) for (let c = 0; c < 4; c++) to[count * 4 + c] = rows[o + f * 4 + c] ?? 0;
    }
    this.count = count;
    buffers.forEach((b) => {
      b.clearUpdateRanges();
      b.addUpdateRange(0, count * 4);
      b.needsUpdate = true;
    });
    mesh.geometry.instanceCount = count;
    mesh.visible = count > 0;
  }

  get marks(): number {
    return this.count;
  }
}
