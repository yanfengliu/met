/**
 * What the seated king's two lamps (./lamps.ts, KING_LAMPS) give a place, in GLSL, for the three kinds of things they shine on: his own stone (./hall-king-surface.ts), his
 * base, platform and rail, and the hall's floor round them (./hall-gleam.ts). The traced light (src/viewer/light/) is kept at places .8 m apart, which holds what a room gives a
 * dark stone as a whole but no beam, no shadow of a rail and no bright point for a polish to show. The shadows are those P1 shows: of the platform on the floor, of the rail
 * and the two labels on both, and his own; he stands in them as five rounded bodies and two boxes.
 */
import { Color } from 'three';

import { LAMP_GAIN } from '../lamp-gain.js';
import { MAIN, NAVE_MID_Z } from './dims.js';
import { KING, SPRING } from './hall-dims.js';
import { LEVEL, PLATFORM_HIGH } from './hall-king-light.js';
import { SEAT } from './hall-king-seat.js';
import { GLOBES, KING_LAMPS } from './lamps.js';

const n = (v: number): string => v.toFixed(4);
const v3 = (v: readonly number[]): string => `vec3(${v.map(n).join(', ')})`;
const v4 = (v: readonly number[]): string => `vec4(${v.map(n).join(', ')})`;

/** His platform, its rail and the labels on it, in his own metres: half its width, its two ends, its top, the rail's middle line and top, and half the rail's thickness. */
export const PLATFORM = { half: KING.half, back: KING.back - KING.north, front: KING.back - KING.south, top: PLATFORM_HIGH - LEVEL, in: 0.014, rail: 0.275, thick: 0.014 } as const;
/** The base under his block and his feet, of the same stone's colour: half its width and its front. */
export const BASE = { half: 0.52, front: 1.93 } as const;
/** The labels: how far in from the side their middles stand and at what height, half their width along the side, half their height, and how far they lean. */
export const CARD = { x: PLATFORM.half - 0.01 - 0.125 * Math.cos((54 * Math.PI) / 180), y: PLATFORM.rail + 0.125 * Math.sin((54 * Math.PI) / 180), z: -0.27, wide: 0.22, high: 0.125, lean: (54 * Math.PI) / 180 } as const;

/** Each lamp's place, the middle of its beam, and the light on a square metre one metre from it in that middle, in the page's units, as scripts/light/lamp-light.ts reckons it. */
const LAMPS = KING_LAMPS.map(({ x, y, z, colour, lumens, aim, angle }) => {
  const hue = new Color(colour), [tx, ty, tz] = aim ?? [x, y - 1, z], long = Math.hypot(tx - x, ty - y, tz - z), cone = Math.cos(angle ?? 0);
  const strength = (2.5 * lumens * LAMP_GAIN) / (2 * Math.PI * (1 - cone) * 10_000 * (0.2126 * hue.r + 0.7152 * hue.g + 0.0722 * hue.b));
  return { at: [x, y, z], axis: [(tx - x) / long, (ty - y) / long, (tz - z) / long], narrow: 1 / (1 - cone), light: [hue.r, hue.g, hue.b].map((c) => c * strength) };
});
const [FRONT, REAR] = LAMPS;
const either = (what: (lamp: (typeof LAMPS)[number]) => string): string => (FRONT && REAR ? `(k == 0 ? ${what(FRONT)} : ${what(REAR)})` : '');
/** Half a lamp's width over its distance: how far a shadow's edge spreads in a metre. */
const SOFT = (KING_LAMPS[0].radius / 25).toFixed(4);

/** An eye as a polish mirrors it: its glass by day and its ring of globes in one, and its half width; the middle dome's and the north one's. */
const EYE = { light: [0.74, 0.7, 0.64], r: 2.7 } as const;
const EYES = [0, 17.345].map((x) => [x, SPRING + GLOBES.y + 0.2, NAVE_MID_Z]);

/** His head, the cloth's wings beside his neck, his shoulders, his trunk, his lap and his shins as rounded bodies: their middles and half sizes. */
const BODIES = [[[0, 2.74, 0.36], [0.3, 0.27, 0.31]], [[0, 2.5, 0.4], [0.4, 0.26, 0.27]], [[0, 2.12, 0.36], [0.55, 0.32, 0.25]], [[0, 1.55, 0.4], [0.4, 0.5, 0.25]], [[0, 1.2, 1.05], [0.34, 0.17, 0.56]], [[0, 0.7, 1.4], [0.32, 0.56, 0.17]]] as const;

export const kingFunctions = /* glsl */ `
  // The hall's place in the king's own metres, x to his left, y from his level, z forward, and a direction there by the same axes.
  vec3 kingOwn(vec3 p) { return vec3(p.z - ${n(NAVE_MID_Z)}, p.y - ${n(MAIN + LEVEL)}, ${n(KING.back)} - p.x); }
  vec3 kingTurned(vec3 w) { return vec3(w.zy, -w.x); }

  // The light of his front (0) or rear lamp (1) on a square to it at p, and in w the way there.
  vec3 kingLamp(int k, vec3 p, out vec3 w) {
    vec3 to = ${either((lamp) => v3(lamp.at))} - p;
    float far = length(to);
    w = to / far;
    float left = 1. - min(1., (1. + dot(w, ${either((lamp) => v3(lamp.axis))})) * ${either((lamp) => n(lamp.narrow))});
    return ${either((lamp) => v3(lamp.light))} * (left * sqrt(left) / (far * far));
  }

  // What of the light along w gets past a box: half its width, its back, its front and its top.
  float kingBox(vec3 k, vec3 w, vec4 b) {
    float t = clamp((.5 * (b.y + b.z) - k.z) / (abs(w.z) < .01 ? .01 : w.z), 0., max(0., (b.w - k.y) / w.y));
    vec2 at = k.xz + w.xz * t;
    float soft = .003 + ${SOFT} * t;
    vec2 within = smoothstep(-soft, soft, vec2(b.x - abs(at.x), min(at.y - b.y, b.z - at.y)));
    return 1. - within.x * within.y * step(k.y, b.w - .002);
  }

  // The same past a rounded body: its middle and its half sizes. What lies on the body itself keeps its light.
  float kingBody(vec3 k, vec3 w, vec3 at, vec3 size) {
    vec3 from = (k - at) / size, up = w / size;
    float t = -dot(from, up) / dot(up, up);
    float soft = .02 + ${SOFT} * max(t, 0.) / size.z;
    return mix(1., smoothstep(1. - soft, 1. + soft, length(from + up * t)), smoothstep(.1, .22, t));
  }

  float kingHimself(vec3 k, vec3 w) {
    return ${BODIES.map(([at, size]) => `kingBody(k, w, ${v3(at)}, ${v3(size)})`).reduce((a, b) => `min(${a}, ${b})`)};
  }

  // The same past everything that stands on the platform, and past the platform: for the platform, the base and the floor.
  float kingShade(vec3 k, vec3 w) {
    float left = min(kingBox(k, w, ${v4([BASE.half, 0, BASE.front, SEAT.foot])}), kingBox(k, w, ${v4([SEAT.half, 0, SEAT.front, SEAT.high])}));
    left = min(left, min(kingBox(k, w, ${v4([SEAT.half, 0, SEAT.deep, SEAT.back])}), kingBox(k, w, ${v4([PLATFORM.half, PLATFORM.back, PLATFORM.front, PLATFORM.top])})));
    // His arms and trunk, square from the shoulders down.
    left = min(left, min(kingHimself(k, w), kingBox(k, w, vec4(.53, .17, .58, 2.12))));
    // The rail: a bar as thick as its shadow's edge is wide throws only a part of a shadow.
    float t = (${n(PLATFORM.rail - PLATFORM.thick)} - k.y) / w.y;
    if (t > .02) {
      vec2 at = k.xz + w.xz * t;
      vec2 off = abs(at - vec2(0., ${n((PLATFORM.back + PLATFORM.front) / 2)})) - vec2(${n(PLATFORM.half - PLATFORM.in)}, ${n((PLATFORM.front - PLATFORM.back) / 2 - PLATFORM.in)});
      float edge = max(off.x, off.y) > 0. ? length(max(off, 0.)) : -max(off.x, off.y);
      float soft = ${SOFT} * t;
      left *= 1. - min(1., ${n(PLATFORM.thick)} / soft) * (1. - smoothstep(max(0., ${n(PLATFORM.thick)} - soft), ${n(PLATFORM.thick)} + soft, edge));
      // The label on that side, a board that leans in over the platform.
      float side = k.x < 0. ? -1. : 1.;
      vec3 q = vec3(k.x * side, k.yz) - ${v3([CARD.x, CARD.y, CARD.z])}, l = vec3(w.x * side, w.yz);
      vec2 face = vec2(${n(Math.sin(CARD.lean))}, ${n(Math.cos(CARD.lean))});
      float u = -dot(q.xy, face) / dot(l.xy, face);
      vec3 hit = q + l * u;
      float blur = .002 + ${SOFT} * max(u, 0.);
      vec2 on = smoothstep(-blur, blur, vec2(${n(CARD.wide)}, ${n(CARD.high)}) - abs(vec2(hit.z, dot(hit.xy, vec2(-face.y, face.x)))));
      if (u > .02) left *= 1. - on.x * on.y;
    }
    return left;
  }

  // What his polish does to all it mirrors: the oils of centuries on it are yellow (P2, where the columns beside him are white).
  const vec3 KING_WAX = vec3(1.06, .92, .64);

  // What of the light that the room's average gives a polish comes from the way it mirrors: the end walls and the screens before them are dim, the vaults and the floor are not.
  float kingRoom(vec3 mirrored) { return mix(.28, 1., smoothstep(.12, .75, abs(mirrored.y))); }

  // What a polish of the roughness a (squared) that faces along n mirrors of the two domes' eyes toward the eye v; open is the share of each that is not hidden.
  vec3 kingEyes(vec3 p, vec3 n, vec3 v, float a, vec2 open) {
    vec3 seen = reflect(-v, n), sum = vec3(0.);
    float nv = max(dot(n, v), .02);
    for (int k = 0; k < 2; k++) {
      vec3 l = (k == 0 ? ${v3(EYES[0] ?? [])} : ${v3(EYES[1] ?? [])}) - p;
      // The point of the disc nearest to where the mirrored ray meets its plane stands for the whole of it.
      vec2 miss = seen.xz * (l.y / max(seen.y, .05)) - l.xz;
      l.xz += miss * min(1., ${n(EYE.r)} / max(length(miss), 1e-3));
      float d = length(l);
      l /= d;
      vec3 h = normalize(l + v);
      float nl = max(dot(n, l), 0.);
      float wide = min(1., a + ${n(EYE.r / 2)} / d);
      float lobe = a * a / (PI * pow2(pow2(max(dot(n, h), 0.)) * (a * a - 1.) + 1.)) * pow2(a / wide);
      float hidden = .5 / max(nl * sqrt(nv * nv * (1. - a * a) + a * a) + nv * sqrt(nl * nl * (1. - a * a) + a * a), 1e-4);
      float solid = ${n(Math.PI * EYE.r ** 2)} * l.y / (d * d);
      sum += ${v3(EYE.light)} * min(1., solid * lobe * hidden * nl) * (.045 + .955 * pow(1. - max(dot(v, h), 0.), 5.)) * (k == 0 ? open.x : open.y);
    }
    return sum;
  }
`;

/** GLSL that adds both lamps at `place`, in the world: `open(k, way)` names what is left of each there. */
export const kingLamps = (place: string, open: (lamp: string, way: string) => string): string => /* glsl */ `
  for (int k = 0; k < 2; k++) {
    vec3 way;
    vec3 given = kingLamp(k, ${place}, way);
    IncidentLight lamp;
    lamp.visible = true;
    lamp.direction = (viewMatrix * vec4(way, 0.)).xyz;
    lamp.color = given * ${open('k', 'way')};
    RE_Direct(lamp, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  }
`;

/** Where the lamps' beams meet the floor: how far north and how far south along the nave, and how far to either side. */
const POOL = KING_LAMPS.reduce<readonly [number, number, number]>(([north, south, side], { x, y, aim, angle }) => {
  const [tx, ty] = aim ?? [x, y - 1], lean = Math.atan2(tx - x, y - ty), open = angle ?? 0, high = y - MAIN;
  return [Math.max(north, x + high * Math.tan(lean + open)), Math.min(south, x + high * Math.tan(lean - open)), Math.max(side, (Math.hypot(tx - x, y - ty) + 1) * Math.tan(open))];
}, [KING.north, KING.south, KING.half]);
/** Whether `place` is on the platform or on the floor round it, where the lamps shine. */
export const inThePool = (place: string): string =>
  `all(lessThan(abs(${place} - ${v3([(POOL[0] + POOL[1]) / 2, MAIN + 2, NAVE_MID_Z])}), ${v3([(POOL[0] - POOL[1]) / 2 + 0.2, 2.05, POOL[2] + 0.2])}))`;
