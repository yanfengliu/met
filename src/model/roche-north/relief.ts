/**
 * The relief of the Temple of Dendur and its gate. The scenes are one drawing of heights (./dendur-scenes.ts), laid on the walls in the monuments' own metres, so a scene
 * runs on over its courses and joints as the carving does. It is a centimetre and a half deep at most and its edges are worn: it turns the normal by its own slope and
 * holds a little shade in its hollows, so it is seen by the room's light and is lost where a face turns from it, as in P4. See docs/research/dendur.md.
 */
import { MeshStandardMaterial } from 'three';

import { textureUniform } from '../texture-uniform.js';
import { REPEATS, SHEETS, SIDE, type Sheet, type SheetName } from './dendur-atlas.js';
import { CURVE } from './dendur-cornice.js';
import { ANTA_DEPTH, DOOR, FRONT_BATTER, PORCH, ROOMS, SIDE_BATTER, TORUS, WALL } from './dendur-frame.js';
import { reliefDrawing } from './dendur-laid.js';
import { dressed } from './dendur-surface.js';
import { TINT } from './dendur-tints.js';
import { GATE_WIDTH, GATE_X, GATE_Y, GATE_Z, TEMPLE_CORNER, TEMPLE_WIDTH, TEMPLE_Y } from './plan.js';
import { COLUMN } from './dendur-columns.js';

const f = (v: number): string => v.toFixed(5);
const vec = (...v: readonly number[]): string => `vec${String(v.length)}(${v.map(f).join(', ')})`;
const W = TEMPLE_WIDTH;

/**
 * GLSL that lays a sheet on a face: pixels = (metres along, metres up) * lay.xy + lay.zw, `along` measured the sheet's way or, with `way` −1, against it from `origin`,
 * the sheet `size` times as large as it is drawn and `lift` metres up.
 */
function lay(name: SheetName, way: 1 | -1 = 1, origin = 0, size = 1, lift = 0): string {
  const s: Sheet = SHEETS[name];
  const [sx, sy] = [s.w / s.width, s.h / s.tall];
  return `lay = ${vec((way * sx) / size, -sy / size, s.x + ((way * -origin) / size - s.from) * sx, s.y + (s.top + lift / size) * sy)};`;
}
/** GLSL that brings `v` back into one stretch of a sheet, `past` metres beyond its near end. */
function again({ from, to }: { readonly from: number; readonly to: number }, past: string): string {
  return `on.x = ${f(to)} - mod(${past}, ${f(to - from)});`;
}
/** The jambs' drawing runs in from their broken outer edge, and twice up them. */
const JAMB = { from: 1.93, to: 2.45, top: 2.13 } as const;

/** The middle stone of the architrave has lost its lower edge: the ragged top of the plain fill that makes it up, `u` and `y` (DT563). */
const LOSS = [[2.918, 3.854], [2.92, 3.922], [3.029, 3.882], [3.146, 3.93], [3.391, 3.924], [3.409, 3.893], [3.532, 3.904], [3.771, 3.888], [3.836, 3.869], [4.034, 3.858], [4.151, 3.93], [4.25, 4.013]] as const;

const functions = /* glsl */ `
  uniform sampler2D templeRelief;
  const vec2 LOSS[${String(LOSS.length)}] = vec2[${String(LOSS.length)}](${LOSS.map((p) => vec(...p)).join(', ')});
  float lossTop(float u) {
    float y = 0.;
    for (int i = 0; i < ${String(LOSS.length - 1)}; i++) if (u >= LOSS[i].x && u < LOSS[i + 1].x) y = mix(LOSS[i].y, LOSS[i + 1].y, (u - LOSS[i].x) / (LOSS[i + 1].x - LOSS[i].x));
    return y;
  }
  // How deep the ribbon bound round the torus is cut, "run" in hands of 21.6 cm along it and "up" from its foot to its head: three rings, and two slanting lines between.
  float ribbon(float run, float up) {
    float t = fract(run);
    float far = min(min(abs(t - .05), abs(t - .145)), abs(t - .24));
    float slant = t - .36 - .33 * up;
    return 1. - smoothstep(.008, .036, min(far, min(abs(slant), abs(slant - .1))));
  }
  // Which sheet of the drawing lies on the face at "q" (metres from the temple's corner) or "g" (from the gate's foot), and how. False where nothing is carved.
  // "on" is the point along the face and up it, "way" the direction the first runs, and "turn" how much of it a metre makes: one, but round a shaft an angle.
  bool carving(vec3 q, vec3 g, vec3 n, inout vec2 on, inout vec3 way, out float turn, out vec4 lay) {
    turn = 1.;
    lay = vec4(0.);
    if (abs(g.z) < 2.6) {
      // The gate: only its front and its back are carved, the same scenes on both.
      if (abs(n.z) < .55 || n.z * g.z < 0. || abs(g.z) < 1.42) return false;
      float a = abs(g.x);
      on = vec2(g.x, g.y);
      if (g.y < 4.327) {
        if (a > ${f(GATE_WIDTH / 2)}) return false;
        if (g.x > 0.) { ${lay('pier')} } else { ${lay('pier', -1)} }
        return true;
      }
      if (g.y < 5.068) { ${lay('lintel')} return a < 1.8; }
      // The winged disk lies over the middle of the cavetto. The disk itself is raised, and plain (./dendur-gate.ts).
      if (g.y > 5.37 && g.y < 6.17) { ${lay('wings')} return a < 1.84 && (a > .37 || g.y < 5.575); }
      return false;
    }
    // The shafts of the two columns, unrolled from the front.
    vec2 south = q.xz - ${vec(COLUMN.south, COLUMN.v)};
    vec2 north = q.xz - ${vec(COLUMN.north, COLUMN.v)};
    vec2 out2 = dot(south, south) < dot(north, north) ? south : north;
    float r = length(out2);
    // Their capitals are carved in the round and carry no scene.
    if (r < .62 && q.y > 2.95 && q.y < 3.6) return false;
    if (r < .315 && q.y < 2.95 && dot(n.xz, out2) > .9 * r) {
      on = vec2(atan(out2.x, out2.y), q.y);
      way = vec3(out2.y, 0., -out2.x) / r;
      turn = 1. / r;
      ${lay('column')}
      return q.y > ${f(SHEETS.column.top - SHEETS.column.tall + 0.01)};
    }
    if (n.z > .8 && q.z > -1.) {
      on = q.xy;
      if (q.y > 3.862 && q.y < 4.27) {
        if (q.x > 2.19 && q.x < 4.24) { ${lay('disk')} return true; }
        // The frieze's signs repeat, two to a tile.
        float cell = floor((q.x - .33) / .44);
        ${lay('signs')}
        lay.z -= (.33 + cell * .44) * lay.x;
        return q.x > .33 && q.x < ${f(W - 0.33)} && (q.x < 2.1 || q.x > 4.33);
      }
      if (q.y > 3.603 && q.y < 3.86 && abs(out2.x) < .2825) {
        ${lay('abacus')}
        lay.z -= (q.x - out2.x) * lay.x;
        return true;
      }
      float side = min(q.x, ${f(W)} - q.x);
      if (side > ${f(JAMB.from)} && side < ${f(JAMB.to)} && q.y > .22 && q.y < ${f(JAMB.top)}) {
        if (q.x < ${f(W / 2)}) { ${lay('jamb', 1, JAMB.from)} } else { ${lay('jamb', -1, W - JAMB.from)} }
        if (q.y > ${f(SHEETS.jamb.top)}) lay.w -= ${f(SHEETS.jamb.tall)} * lay.y;
        return true;
      }
      if (q.y < 3.86 && q.y > .0 && q.z > -.4 && side > ${f(SIDE_BATTER)} * q.y && side < 1.197) {
        if (q.x < ${f(W / 2)}) { ${lay('anta')} } else { ${lay('anta', -1, W)} }
        return true;
      }
      return false;
    }
    if (n.z > .5 && q.z < ${f(PORCH + 0.25)} && q.z > ${f(PORCH - 0.1)}) {
      // Across the back of the porch the lower scenes run on to the door's head. On its lintel stand the gate's, small, and on its cavetto the sun's wings (DT563).
      on = q.xy;
      if (q.y > 2.99) { ${lay('disk', 1, 0, 1, -0.914)} return q.y < 3.35 && q.x > 2.19 && q.x < 4.24; }
      if (q.y > 2.43) { ${lay('lintel', 1, W / 2, 0.6, -0.161)} return q.y < 2.865 && abs(q.x - ${f(W / 2)}) < 1.08; }
      ${again(REPEATS.lower, `${f(W)} - q.x`)}
      ${lay('lower')}
      return q.y < 2.3 && q.x > ${f(WALL + 0.03)} && q.x < 5.6;
    }
    if (n.z > .8 && q.z < ${f(ROOMS.second + 0.1)}) {
      // The wall between the two rooms, its door's lintel with small figures, and the wall at their end over its plain foot (DT563).
      on = q.xy;
      if (q.z > ${f(ROOMS.second - 0.1)} && q.y > 2.31) { ${lay('lintel', 1, W / 2, 0.6, -0.286)} return q.y < 2.74 && abs(q.x - ${f(W / 2)}) < 1.08; }
      if (q.y < 2.3) { ${again(REPEATS.lower, `${f(W)} - q.x`)} ${lay('lower')} return q.z > ${f(ROOMS.second - 0.1)} || q.y > 1.12; }
      ${again(REPEATS.upper, `${f(W)} - q.x`)}
      ${lay('upper')}
      return q.y > 2.5 && q.y < 3.9;
    }
    if (abs(n.x) < .8) return false;
    on = vec2(q.z, q.y);
    way = vec3(0., 0., 1.);
    bool outer = n.x * (q.x - ${f(W / 2)}) > 0.;
    bool northern = n.x > 0. && outer;
    if (q.z > -.02 - ${f(FRONT_BATTER)} * q.y && outer) return false;
    // The antae's inner sides are plain (DT563).
    if (!outer && q.z > ${f(-ANTA_DEPTH)} && min(q.x, ${f(W)} - q.x) > 1.1) return false;
    if (q.y < 2.312) {
      // The south wall's front half as P4 shows it, its scene again west of the door and all along the north wall; the porch's inner walls start half a scene on.
      if (q.z < -8.9) return false;
      if (!outer) { ${again(REPEATS.lower, `1.17 - q.z`)} }
      else if (northern && q.z < ${f(REPEATS.lower.from)}) { ${again(REPEATS.lower, `${f(REPEATS.lower.from)} - q.z`)} }
      else if (q.z < ${f(SHEETS.lower.from)}) { ${again(REPEATS.lower, `${f(SHEETS.lower.from)} - q.z`)} }
      ${lay('lower')}
      return true;
    }
    if (q.y > 4.272 || q.z < -9.4) return false;
    if (!outer || northern) { if (q.z < ${f(REPEATS.upper.to)}) { ${again(REPEATS.upper, `2.06 - q.z`)} } }
    else if (q.z < ${f(REPEATS.upper.from)}) { ${again(REPEATS.upper, `${f(REPEATS.upper.from)} - q.z`)} }
    ${lay('upper')}
    return true;
  }
`;

const shade = /* glsl */ `
  vec3 templeAt = vBuildingPosition - ${vec(TEMPLE_CORNER.x, TEMPLE_Y, TEMPLE_CORNER.z)};
  vec3 gateAt = vBuildingPosition - ${vec(GATE_X, GATE_Y, GATE_Z)};
  bool byGate = abs(gateAt.z) < 2.6;
  // The shafts' inner sides, from which the door's jambs broke away, are made up with plain stone, the north one's front under its capital too (DT563, #41).
  float plain = 0.;
  if (!byGate && templeAt.y > 0. && templeAt.y < 2.96) {
    bool southern = templeAt.x < ${f(W / 2)};
    vec2 off = vec2(southern ? templeAt.x - ${f(COLUMN.south)} : ${f(COLUMN.north)} - templeAt.x, templeAt.z - ${f(COLUMN.v)});
    vec2 looks = vec2(southern ? vBuildingNormal.x : -vBuildingNormal.x, vBuildingNormal.z);
    if (dot(off, off) < .1 && dot(looks, off) > .8 * length(off) * length(vBuildingNormal)) {
      float turn = atan(off.x, off.y);
      float ragged = .44 + .75 * (texture(finishGrain, vec2(southern ? .21 : .67, templeAt.y * .8)).r - .5) + .16 * (spots.r - .5);
      if (templeAt.y > 2.51) ragged = southern ? 9. : ragged - .5;
      plain = smoothstep(ragged - .012, ragged + .012, turn) * (1. - smoothstep(1.75, 1.8, turn));
      diffuseColor.rgb = mix(diffuseColor.rgb, ${vec(...TINT.f)}, plain);
      tone = mix(tone, vec3(1. + .16 * (broad.r - .5) + .1 * (spots.r - .5) + .09 * (fine.a - .5)), plain);
      slope *= 1. - .8 * plain;
    }
  }
  if (!byGate && carved && abs(templeAt.y - 4.11) < .25 && templeAt.z > -.4 && abs(templeAt.x - 3.215) < 1.04 && stoneAxis.z > .7) {
    float over = templeAt.y - lossTop(templeAt.x) + .012 * (spots.r - .5);
    plain = 1. - smoothstep(-.002, .003, over);
    // It is toned to the stone, which stands over it by its broken thickness and is cracked through beside the disk.
    tone = mix(tone, vec3(.94 + .16 * (broad.r - .5) + .1 * (spots.r - .5) + .09 * (fine.a - .5)), plain);
    slope *= 1. - .8 * plain;
    tone *= 1. - .5 * stoneLine(abs(over + .004), .011, max(pitch, .003));
    float crack = 3.4 - .11 * pow(clamp((templeAt.y - 3.93) / .43, 0., 1.), 1.6);
    tone *= 1. - .6 * (1. - plain) * stoneLine(abs(templeAt.x - crack), .008, max(pitch, .003));
  }
  if (!byGate && templeAt.y > 2.99 && templeAt.y < 3.612 && templeAt.z > -1.2) {
    vec2 off = templeAt.xz - (templeAt.x < ${f(W / 2)} ? ${vec(COLUMN.south, COLUMN.v)} : ${vec(COLUMN.north, COLUMN.v)});
    float r = length(off);
    if (r < .62) {
      // A capital's umbels: how many stand in this tier, where the first does, and how high its lip and its foot are. Each hides the room from its own bell, darkest under
      // the lip and where two meet, but for the stem that stands there (#41, DT563).
      vec4 tier = templeAt.y > 3.34 ? vec4(4., 0., 3.612, 3.34) : templeAt.y > 3.2 ? vec4(4., .7854, 3.34, 3.2) : templeAt.y > 3.112 ? vec4(8., 0., 3.2, 3.112) : vec4(16., .19635, 3.112, 3.);
      float part = 6.28319 / tier.x;
      float from = (fract((atan(-off.y, off.x) - tier.y) / part + .5) - .5) * part;
      float side = r * (.5 * part - abs(from));
      float down = tier.z - templeAt.y;
      float small = min(1., 8. / tier.x);
      float under = smoothstep(.016, .03, down) * (1. - smoothstep(.03, .05 + .1 * small, down));
      float meet = (1. - smoothstep(.012, .02 + .03 * small, side)) * smoothstep(.02, .05, down) * (tier.x > 5. ? smoothstep(.004, .009, side) : 1.);
      float behind = 1. - smoothstep(.0, .035, templeAt.y - tier.w);
      tone *= (1. - .42 * under) * (1. - .55 * meet) * (1. - .45 * behind) * mix(1.12, 1., smoothstep(.0, .02, down));
      if (tier.x < 5. && tier.z > 3.5) {
        // On each broad umbel the fine rays of two papyrus heads fan up from a drop.
        vec2 p = vec2(r * (abs(from) - .4), templeAt.y - 3.375);
        float away = length(p), ray = atan(p.x, p.y);
        tone *= 1. - .4 * step(abs(ray), .66) * smoothstep(.035, .06, away) * (1. - smoothstep(.17, .2, away)) * stoneLine((abs(fract(ray / .165) - .5) - .5) * .165 * away, .0035, max(pitch, .0015));
      }
    }
  }
  // The wall between the two rooms is one body, so its joints are drawn.
  if (!byGate && abs(templeAt.z - ${f(ROOMS.second)}) < .1 && stoneAxis.z > .7) {
    float row = floor(templeAt.y / .5);
    vec2 cell = vec2(fract(templeAt.x / 1.15 + .47 * row), fract(templeAt.y / .5));
    vec2 side = min(cell, 1. - cell) * vec2(1.15, .5);
    tone *= 1. - .6 * max(stoneLine(side.x, .014, pitch), stoneLine(side.y, .014, pitch));
  }
  if (ribbed && !broken) {
    // The palm ribs of a cavetto. The gate's leaves are ribbed in front alone, and dressed with a pick behind and at their ends.
    bool flank = stoneAxis.x > stoneAxis.z;
    bool curve = byGate ? (stoneNormal.z * gateAt.z > 0. && !flank && gateAt.y > 5.37 && gateAt.y < 6.17) : true;
    float wing = abs(gateAt.x);
    bool winged = byGate && gateAt.y < 6.01 && wing < 1.64 && gateAt.y > 5.48 + .3 * smoothstep(1.3, 1.75, wing);
    // The fillet over them is plain.
    if (winged || (!byGate && templeAt.y > ${f(TORUS.y1 + CURVE.foot + CURVE.rise - 0.004)})) slope *= .5;
    else if (curve) {
      // Rounded ribs with a sharp groove between two, lost where a pixel is as wide as one.
      float wide = byGate ? .062 : .0435;
      float t = fract((byGate ? gateAt.x : (flank ? templeAt.z : templeAt.x)) / wide) - .5;
      float groove = smoothstep(.3, .5, abs(t));
      float seen = 1. - smoothstep(.25, .7, pitch / wide);
      slope = .5 * slope + vec2(-sign(t) * groove * (1.2 - groove) * 1.9 * seen, 0.);
      tone *= 1. - .3 * groove * seen - .07 * (1. - seen);
    } else {
      vec4 marks = texture(stoneGrain, vec2(own.x + .6 * own.y, own.y - .6 * own.x) * vec2(1.9, .8));
      slope = .8 * stoneSlope(marks) + .3 * stoneSlope(fine);
      tone *= 1. - .3 * marks.b;
    }
  }
  // A slot sees less of the room than the light field tells: the south wall's side door, and the chase in the north wall.
  if (!byGate) {
    float within = min(templeAt.x, ${f(W)} - templeAt.x) - ${f(SIDE_BATTER)} * templeAt.y;
    bool door = templeAt.x < .45 && templeAt.z > ${f(DOOR.from - 0.03)} && templeAt.z < ${f(DOOR.to + 0.03)} && templeAt.y < 1.87;
    bool chase = templeAt.x > 4. && templeAt.z > -1.2 && templeAt.z < -.83 && templeAt.y < 1.62;
    if (door || chase) {
      // What light there is comes in from the front of the slot, so its sides are lit no more than the wall is.
      vec3 mouth = vec3(door ? -1. : 1., 0., 0.);
      stoneNormal = normalize(mix(stoneNormal, mouth, .8 * smoothstep(-.01, .03, within)));
      stoneHeld *= mix(1., door ? .1 : .45, smoothstep(.0, door ? .36 : .3, within));
    }
  }
  bool bound = !byGate && templeAt.y > 4.262 && templeAt.y < 4.37 && min(-templeAt.z, min(templeAt.x, ${f(W)} - templeAt.x)) < .5;
  if ((carved || (ribbed && byGate)) && pitch < .05 && plain < .5) {
    vec2 on = st;
    vec3 way = stoneAlong;
    float turn;
    vec4 lay;
    if (carving(templeAt, gateAt, normalize(vBuildingNormal), on, way, turn, lay)) {
      vec2 at = (on * lay.xy + lay.zw) / ${f(SIDE)};
      vec2 per = lay.xy / ${f(SIDE)};
      vec3 px = dFdx(vBuildingPosition), py = dFdy(vBuildingPosition);
      vec2 du = vec2(dot(px, way) * turn, px.y) * per, dv = vec2(dot(py, way) * turn, py.y) * per;
      // Worn edges: never read finer than half a centimetre, coarser where the face is more rubbed.
      float rubbed = smoothstep(.36, .74, broad.r + .3 * (spots.r - .5));
      float worn = max(1., mix(.0036, .0075, rubbed) / max(pitch, 1e-5));
      du *= worn;
      dv *= worn;
      float reach = max(.0045, pitch * .7);
      float here = textureGrad(templeRelief, at, du, dv).r;
      float along = textureGrad(templeRelief, at + vec2(reach * turn * per.x, 0.), du, dv).r;
      float up = textureGrad(templeRelief, at + vec2(0., reach * per.y), du, dv).r;
      // The same three times and more as broad: how limbs and faces swell, which the eye sees from far off when the lines are gone.
      float round = textureGrad(templeRelief, at, du * 5., dv * 5.).r;
      float broadAlong = textureGrad(templeRelief, at + vec2(3.5 * reach * turn * per.x, 0.), du * 3.5, dv * 3.5).r - textureGrad(templeRelief, at - vec2(3.5 * reach * turn * per.x, 0.), du * 3.5, dv * 3.5).r;
      float broadUp = textureGrad(templeRelief, at + vec2(0., 3.5 * reach * per.y), du * 3.5, dv * 3.5).r - textureGrad(templeRelief, at - vec2(0., 3.5 * reach * per.y), du * 3.5, dv * 3.5).r;
      // On the architrave's sides hardly a trace is left (P4), and the gate's scenes are fainter than the temple's (#13).
      float left = mix(1., .5, rubbed) * (1. - seam) * whole * (!byGate && templeAt.y > 3.87 && stoneAxis.x > stoneAxis.z ? .3 : 1.) * (byGate ? .75 : 1.);
      vec2 cut = vec2(along - here, up - here) * (.017 * left / reach) + vec2(broadAlong, broadUp) * (.026 * left / (7. * reach));
      // A side cut nearly straight down is worn to a slope.
      cut /= 1. + .9 * length(cut);
      stoneNormal = normalize(stoneNormal - cut.x * way - cut.y * vec3(0., 1., 0.));
      tone *= 1. - left * clamp(1.3 * (round - here), 0., .46);
    }
  }
  if (bound && carved) {
    // It slants toward the middle of the front from both sides, and is worn to a trace along the walls (DT563, P4).
    bool walls = stoneAxis.x > stoneAxis.z;
    float run = walls ? templeAt.z : -abs(templeAt.x - ${f(W / 2)}), up = clamp((templeAt.y - ${f(TORUS.y0)}) / ${f(TORUS.y1 - TORUS.y0)}, 0., 1.);
    float e = max(.002, .5 * pitch), seen = (walls ? .3 : 1.) * (1. - smoothstep(.006, .02, pitch));
    float rise = (ribbon((run + e) / .216, up) - ribbon((run - e) / .216, up)) * (walls || templeAt.x < ${f(W / 2)} ? 1. : -1.);
    slope.x -= .0045 * seen * rise / (2. * e);
    tone *= 1. - .42 * seen * ribbon(run / .216, up);
  }
`;

/** The stones of the temple and its gate: their colours are the stones' own (./dendur-tints.ts), so the material's is white. */
export const templeStone = dressed(new MeshStandardMaterial({ name: 'sandstone', color: '#ffffff', vertexColors: true, roughness: 0.92 }), 'sandstone', {
  key: 'relief',
  functions,
  shade,
  uniforms: (material) => ({ templeRelief: textureUniform(material, reliefDrawing) }),
});
