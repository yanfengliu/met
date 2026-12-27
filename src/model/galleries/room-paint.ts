/** The shader's words for ./room-material.ts: where a point of a piece lies in its room, and what the room's finish draws there. All lengths are metres. */
import { ORNAMENT } from './room-ornament.js';
import { CORNICE, COVE, TEXT } from './room-table.js';
import { BENCH } from './room-types.js';

/** The lamps' tracks: how far from the walls, how far the second is from the first, from lamp to lamp, and how bright a lamp looks (a choice, by #207, #213 and #214). */
const TRACK = { wall: 1.4, next: 2.9, pitch: 1.25, glow: 5 } as const;
/**
 * What a white ceiling gives off of itself: a cove or a vault, which lamps out of sight light in the photographs (#190, #202, #205) until it is as bright as
 * the walls, and a level ceiling between its tracks. The traced light takes these ceilings for the rooms' lamps (scripts/light/scene.ts), four times as bright.
 */
const CEILING = { curved: 0.014, level: 0.004 } as const;

/**
 * Reads a piece's code (./room-table.ts) at each of its corners. What it is: 0 a wall, 1 the stone or wood that lines a doorway, 2 a floor, 3 a ceiling,
 * 4 a doorway's floor, 5 a card beside a picture, or a room's text on its wall.
 */
export const PLACE = /* glsl */ `
  #if defined(USE_INSTANCING) && defined(USE_INSTANCING_COLOR)
  {
    ivec3 code = ivec3(instanceColor * 16777216.);
    int is = code.r >> 18, kind = is & 3, marks = is >> 3, row = code.r & 511;
    int what = kind == 0 ? 5 : kind == 1 ? int((is & 4) != 0) : kind == 2 && (marks & 4) != 0 ? 4 : kind;
    vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vec3 at = (position + vec3(.5, 0., .5)) * size;
    vec4 place = modelMatrix * instanceMatrix * vec4(position, 1.);
    bool alongZ = abs(instanceMatrix[0].x) < abs(instanceMatrix[0].z);
    float ground = texelFetch(roomTable, ivec2(0, row), 0).a;
    vRoomPlace = place.xyz;
    vRoomAt = kind < 2 ? vec3(at.x, place.y - ground, alongZ ? place.z : place.x) : vec3(at.x, 0., at.z);
    vRoomPiece = vec3(size.x, size.z, instanceMatrix[3].y - ground);
    vRoomIs = ivec4(row, what + 8 * marks, code.g, code.b);
  }
  #else
    vRoomPlace = position;
    vRoomAt = vec3(0.);
    vRoomPiece = vec3(1.);
    vRoomIs = ivec4(0);
  #endif
`;

export const SHARED = /* glsl */ `
// How far the surface leans along the wall and up it, as the mouldings drawn on it do, or along the world's X and Z; and its roughness.
vec2 roomLean = vec2(0.);
vec2 roomTilt = vec2(0.);
float roomRough = .9;
// What its lamps give off.
float roomGlow = 0.;
vec4 roomRow(int column) { return texelFetch(roomTable, ivec2(column, vRoomIs.x), 0); }
float roomSeed(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
// The share of a pixel \`f\` wide round \`v\` that lies between a and b.
float roomIn(float v, float a, float b, float f) { return clamp((min(v + .5 * f, b) - max(v - .5 * f, a)) / f, 0., 1.); }
// The same for a line of half width w that comes again every s.
float roomLine(float v, float s, float w, float f) { return roomIn(abs(fract(v / s - .5) - .5) * s, -1., w, max(f, 2. * w) * .999 + .001 * f) ; }
`;

export const WALLS = /* glsl */ `
${ORNAMENT}
// Cut stone: slabs with their own tone, a cloud and flecks. \`u\` runs along the wall.
vec3 roomStone(vec3 tint, vec2 at, float slab, vec4 grain, float f) {
  float tone = roomSeed(vec2(floor(at.x / slab), floor(at.y * .7) + 3.)) - .5;
  float joint = roomIn(abs(fract(at.x / slab - .5) - .5) * slab, 0., .0016, f) * min(1., .0032 / f);
  return tint * (1. + .07 * tone + .08 * (grain.r - .5) + .06 * (grain.b - .5) - .07 * grain.g) * (1. - .45 * joint);
}
// A moulded edge between a and b, leaning from \`from\` to \`to\` along \`way\`; returns how much of the pixel it covers.
float roomMould(float v, float a, float b, float from, float to, vec2 way, float f) {
  float cover = roomIn(v, a, b, f);
  roomLean += way * cover * mix(from, to, clamp((v - a) / (b - a), 0., 1.));
  return cover;
}
vec3 roomWall(int what, int marks) {
  vec4 wall = roomRow(0), trim = roomRow(1), dado = roomRow(2), over = roomRow(3);
  int made = int(roomRow(7).z), dadoIs = made & 3, casing = (made >> 2) & 3;
  float x = vRoomAt.x, y = vRoomAt.y, u = vRoomAt.z, len = vRoomPiece.x;
  float fx = max(fwidth(u), 1e-4), fy = max(fwidth(y), 1e-4);
  vec4 grain = texture(finishGrain, vec2(u, y) * .54);
  bool stone = casing == 0;
  if (what == 1) {
    // A doorway's own faces, right through the wall: its casing's, or the plaster of a bare one.
    roomRough = stone ? .75 : casing == 2 ? .9 : .6;
    return stone ? roomStone(trim.rgb, vec2(y, u), 1.05, grain, fy) : casing == 2 ? wall.rgb : trim.rgb;
  }
  vec3 paint = wall.rgb * (1. + .05 * (grain.r - .5) + .07 * (grain.b - .5));
  float shade = 1.;
  if (over.a > 0. && casing == 1) {
    // A small cornice in the woodwork's colour, and over it the wall's upper band.
    float c = y - over.a, above = roomIn(c, 0., 99., fy);
    paint = mix(paint, over.rgb * (1. + .03 * (grain.b - .5)), above);
    paint = mix(paint, trim.rgb, roomIn(c, -.3, 0., fy));
    shade *= 1. - .3 * roomIn(c, -.33, -.3, fy) - .22 * roomIn(c, -.2, -.185, fy) - .12 * roomIn(c, 0., .03, fy);
    roomMould(c, -.3, -.25, -.9, .9, vec2(0., 1.), fy);
    roomMould(c, -.17, -.03, -.3, -1.2, vec2(0., 1.), fy);
  } else if (over.a > 0.) {
    // A thin black rail, and over it the wall's upper band.
    paint = mix(paint, roomStone(over.rgb, vec2(u, y), 1.5, grain, fx), roomIn(y, over.a, 99., fy));
    shade *= 1. - .3 * roomIn(y, over.a - .06, over.a - .028, fy);
    paint = mix(paint, vec3(.012), roomIn(y, over.a - .028, over.a, fy));
  }
  float h = dado.a, spring = roomRow(6).a;
  int ornament = made >> 5;
  if (ornament != 0 && y > h && y < spring - .25) {
    float f = max(fx, fy);
    if (ornament == 1 && len > 1.25 && y > spring - 1.18) {
      paint = roomSwag(paint, trim.rgb, vec2(x, y - spring + .74), len, f);
    } else if (ornament == 2 || ornament == 3) {
      paint = roomPaper(paint, vec2(u, y), f, ornament == 2);
    } else if (ornament == 4) {
      float upright = roomLine(x - .12, len / max(1., floor(len / 2.3 + .5)), .061, fx);
      float rail = roomIn(y, spring - 1., spring - .88, fy);
      paint = mix(paint, trim.rgb, max(upright, rail));
      shade *= 1. - .35 * roomIn(y, spring - 1.03, spring - 1., fy);
    }
  }
  if (over.a < 0. && len > .9 && y > h) {
    // Tall panels, a wide one and a narrow one in turn, their corners hollowed, each in a gilt moulding with a thin gilt line inside it.
    float n = max(1., floor(len / 1.75 + .5)), w = len / n, cut = n * w > 1.5 ? .69 * w : w, px = mod(x, w);
    vec2 span = px < cut ? vec2(0., cut) : vec2(cut, w);
    vec2 q = vec2(min(px - span.x, span.y - px) - .07, min(y - h - .13, spring - ${(CORNICE + 0.13).toFixed(2)} - y));
    float hollow = length(max(q, 0.)) - .13, e = min(min(q.x, q.y), hollow);
    bool side = q.x < q.y;
    float f = side ? fx : fy;
    vec2 way = side ? vec2(px - span.x < span.y - px ? 1. : -1., 0.) : vec2(0., y < .5 * (h + spring) ? 1. : -1.);
    float gilt = roomIn(e, 0., .032, f) + roomIn(e, .07, .079, f);
    // The carved flower where the top moulding meets the panel's centre line (#218).
    vec2 centre = vec2(px - .5 * (span.x + span.y), spring - .56 - y);
    gilt = max(gilt, roomRose(centre, .083, max(fx, fy)));
    gilt = max(gilt, roomRose((centre - vec2(0., .12)) * vec2(1., .55), .034, max(fx, fy)));
    paint = mix(paint, over.rgb * (1. + .3 * (grain.b - .5)), min(1., gilt));
    roomRough = mix(roomRough, .42, min(1., gilt));
    float near = 1. - smoothstep(.02, .06, f);
    roomMould(e, 0., .032, 1. * near, -1. * near, way, f);
    shade *= 1. - .28 * roomIn(e, -.012, 0., f) - .2 * roomIn(e, .032, .044, f);
  }
  if (h > 0. && y < h + .05) {
    float below = roomIn(y, -9., h, fy);
    if (dadoIs == 0) {
      // Slabs of stone, a dark groove along their top.
      paint = mix(paint, roomStone(dado.rgb, vec2(u, y), 1.32, grain, fx), below);
      paint = mix(paint, vec3(.02), .92 * roomIn(y, h - .026, h - .009, fy));
      roomRough = mix(roomRough, .7, below);
    } else {
      paint = mix(paint, dado.rgb * (1. + .04 * (grain.b - .5)), below);
      roomRough = mix(roomRough, .62, below);
      // The rail along its top, round, with its shade under it.
      roomMould(y, h - .045, h, -.9, .9, vec2(0., 1.), fy);
      shade *= 1. - .34 * roomIn(y, h - .068, h - .045, fy);
      if (dadoIs == 1 && len > .5) {
        // Raised panels about a metre wide, each in a sunk moulding: the field stands forward again inside it.
        float n = max(1., floor(len / .98 + .5)), w = len / n;
        float px = mod(x, w);
        vec2 in2 = vec2(min(px, w - px) - .075, min(y - trim.a - .075, h - .135 - y));
        bool side = in2.x < in2.y;
        float e = min(in2.x, in2.y), f = side ? fx : fy;
        vec2 way = side ? vec2(px < .5 * w ? 1. : -1., 0.) : vec2(0., y < .5 * h ? 1. : -1.);
        float near = 1. - smoothstep(.02, .06, f);
        roomMould(e, 0., .014, .9 * near, .5 * near, way, f);
        roomMould(e, .014, .024, -.8 * near, -.2 * near, way, f);
        roomMould(e, .05, .085, -.26 * near, -.2 * near, way, f);
        shade *= 1. - .3 * roomIn(e, .004, .018, f) - .1 * roomIn(e, .045, .053, f);
      }
    }
  }
  if (trim.a > 0.) {
    float s = trim.a, foot = roomIn(y, -9., s, fy);
    paint = mix(paint, trim.rgb, foot);
    roomRough = mix(roomRough, .55, foot);
    roomMould(y, s - .028, s, .25, 1.1, vec2(0., 1.), fy);
    shade *= 1. - .18 * roomIn(y, s - .034, s - .028, fy);
  }
  if (casing == 1 && y > spring - ${(CORNICE + 0.03).toFixed(2)}) {
    // The cornice under the ceiling's curve: a bead, a flat frieze, a row of dentils and a hollow that leans out over them.
    float c = y - (spring - ${CORNICE.toFixed(2)}), band = roomIn(c, 0., 9., fy);
    paint = mix(paint, trim.rgb, band);
    roomRough = mix(roomRough, .7, band);
    shade *= 1. - .3 * roomIn(c, -.02, 0., fy) - .16 * roomIn(c, .115, .125, fy);
    roomMould(c, 0., .03, -.9, .9, vec2(0., 1.), fy);
    float near = 1. - smoothstep(.012, .04, fx), gap = roomIn(abs(fract(u / .09) - .5) * .09, .026, 1., fx);
    shade *= 1. - .34 * gap * near * roomIn(c, .125, .172, fy) - .12 * (1. - near) * roomIn(c, .125, .172, fy);
    roomMould(c, .178, .262, -.35, -1.25, vec2(0., 1.), fy);
    shade *= 1. - .2 * roomIn(c, .262, .27, fy);
  }
  if ((made & 16) != 0 && y > spring) {
    // The lower half of a level ceiling's small cove, which leans out over the room; the ceiling has the other half.
    paint = trim.rgb;
    shade = 1.;
    roomRough = .9;
    roomLean = vec2(0., -clamp((y - spring) / ${COVE.toFixed(2)}, 0., 1.));
  }
  // The frame of a doorway: how far a point is out from its edge, round its corners as over its head.
  float out1 = (marks & 1) != 0 ? x : 1e3, out2 = (marks & 2) != 0 ? len - x : 1e3;
  float head = float((out1 < out2 ? vRoomIs.z & 511 : vRoomIs.z >> 9)) * .01;
  float side = min(out1, out2), rise = y - head;
  if ((marks & 4) != 0) { side = -1.; rise = y - vRoomPiece.z; }
  float e = max(side, rise);
  if (casing != 2 && e < .24 && min(out1, out2) < 1e2 || casing != 2 && (marks & 4) != 0 && e < .24) {
    bool above = rise > side;
    float f = above ? fy : fx;
    vec2 way = above ? vec2(0., 1.) : vec2(out1 < out2 ? 1. : -1., 0.);
    if (stone) {
      // A flat band of stone, and a dark gap round it.
      float band = roomIn(e, -9., .2, f);
      paint = mix(paint, roomStone(trim.rgb, vec2(above ? u : y, 1.), 1.05, grain, above ? fx : fy), band);
      paint = mix(paint, vec3(.03), .9 * roomIn(e, .2, .209, f));
      shade = mix(shade, 1., band);
      roomRough = mix(roomRough, .75, band);
      if (band > .5) roomLean = vec2(0.);
    } else {
      float band = roomIn(e, -9., .165, f);
      paint = mix(paint, trim.rgb, band);
      shade = mix(shade, 1., band);
      roomRough = mix(roomRough, .55, band);
      if (band > .5) roomLean = vec2(0.);
      // Two flat bands, a bead between them and a rounded outer edge.
      roomMould(e, 0., .012, -.8, .0, way, f);
      roomMould(e, .066, .08, -.9, .9, way, f);
      roomMould(e, .122, .165, -.7, 1.1, way, f);
      shade *= 1. - .22 * roomIn(e, .058, .066, f) - .22 * roomIn(e, .114, .122, f) - .3 * roomIn(e, .165, .18, f);
    }
  }
  return paint * shade;
}
`;

export const FLOORS = /* glsl */ `
// Plaster, and in a lit ceiling a track sunk in it all round the room, a second one inside the first in a wide room, with a lamp every ${TRACK.pitch.toFixed(2)} m.
vec3 roomCeiling() {
  vec3 paint = roomRow(6).rgb;
  roomRough = .92;
  int ornament = int(roomRow(7).z) >> 5;
  float foot = max(fwidth(vRoomPlace.x) + fwidth(vRoomPlace.z), 1e-4);
  if (ornament == 1 || ornament == 2) {
    paint = roomPlaster(paint, roomRow(1).rgb, vRoomAt.xz, vRoomPiece.xy, foot);
  } else if (ornament == 4) {
    vec2 edge = min(vRoomAt.xz, vRoomPiece.xy - vRoomAt.xz);
    float e = min(edge.x, edge.y);
    float line = roomIn(e, .15, .25, foot) + roomIn(e, .34, .37, foot) + roomIn(e, .4, .43, foot);
    paint = mix(paint, roomRow(1).rgb, min(1., line));
  }
  if ((int(roomRow(7).z) & 16) != 0) {
    // The upper half of its small cove, along the sides that have a wall.
    vec4 from = vec4(vRoomAt.x, vRoomAt.z, vRoomPiece.x - vRoomAt.x, vRoomPiece.y - vRoomAt.z);
    for (int k = 0; k < 4; k += 1) {
      int inset = (vRoomIs.w >> (6 * k)) & 63;
      float up = 1. - (from[k] - float(inset) * .01) / ${COVE.toFixed(2)};
      if (inset == 63 || up < 0. || up < max(abs(roomTilt.x), abs(roomTilt.y))) continue;
      paint = roomRow(1).rgb;
      roomTilt = min(up, 1.) * vec2(k == 0 ? 1. : k == 2 ? -1. : 0., k == 1 ? 1. : k == 3 ? -1. : 0.);
    }
  }
  roomGlow = (vRoomIs.z == 1 ? ${CEILING.level.toFixed(3)} : ${CEILING.curved.toFixed(3)}) * paint.g;
  if (vRoomIs.z != 1) return paint;
  vec2 size = vRoomPiece.xy, half2 = .5 * size, p = vRoomAt.xz;
  float short2 = min(half2.x, half2.y), from = min(${TRACK.wall.toFixed(2)}, .5 * short2);
  vec2 q = min(p, size - p) - from;
  float d = q.x < 0. || q.y < 0. ? -length(min(q, 0.)) : min(q.x, q.y);
  if (short2 > ${(TRACK.wall + TRACK.next + 0.9).toFixed(2)} && d > .5 * ${TRACK.next.toFixed(2)}) d -= ${TRACK.next.toFixed(2)};
  float f = foot, slot = roomIn(abs(d), -1., .02, f);
  float along = q.x < q.y ? p.y - half2.y : p.x - half2.x;
  float lamp = length(vec2(d, (fract(along / ${TRACK.pitch.toFixed(2)}) - .5) * ${TRACK.pitch.toFixed(2)}));
  float cup = roomIn(lamp, -1., .062, f), light = roomIn(lamp, -1., .044, f);
  roomGlow = mix(roomGlow, ${TRACK.glow.toFixed(1)}, light);
  return mix(paint, vec3(.035), max(slot, cup));
}
// A broad penumbra from the seat and a short falloff from each foot. One table entry per placed bench. See interior-images.md #205.
float benchLight(vec2 p, vec3 bench) {
  if (bench.z == 0.) return 1.;
  vec2 q = abs(p - bench.xy);
  if (bench.z < 0.) q = q.yx;
  const vec2 seat = vec2(${(BENCH.length / 2).toFixed(3)}, ${(BENCH.depth / 2).toFixed(3)});
  const vec2 leg = vec2(${(BENCH.leg / 2).toFixed(4)}, ${(BENCH.depth / 2 - BENCH.in).toFixed(3)});
  // The seat screens about half the overhead hemisphere at its middle. Light still comes from the sides.
  vec2 open = max(q - seat + .13, 0.);
  vec2 foot = max(abs(q - vec2(${(BENCH.length / 2 - BENCH.inset).toFixed(3)}, 0.)) - leg, 0.);
  float d = length(foot);
  return (1. - .34 * exp(-6. * dot(open, open))) * (1. - .45 * exp(-21. * d) - .18 * exp(-4. * d));
}
vec3 roomFloor(int what) {
  vec4 tread = roomRow(4), joint = roomRow(5), more = roomRow(7);
  vec2 p = vRoomPlace.xz;
  vec2 dx = dFdx(p), dy = dFdy(p);
  float f = max(max(length(dx), length(dy)), 1e-4), near = 1. - smoothstep(.02, .16, f);
  vec4 grain = texture(finishGrain, p * .54);
  int sides = vRoomIs.w;
  // In from each wall's face, where a side has a wall.
  vec4 from = vec4(vRoomAt.x, vRoomAt.z, vRoomPiece.x - vRoomAt.x, vRoomPiece.y - vRoomAt.z);
  float in1 = 1e3;
  bool alongX = true;
  for (int k = 0; k < 4; k += 1) {
    int inset = (sides >> (6 * k)) & 63;
    float d = inset == 63 ? 1e3 : from[k] - float(inset) * .01;
    if (d < in1) { in1 = d; alongX = k == 1 || k == 3; }
  }
  int kind = int(tread.a);
  float border = joint.a;
  vec3 stone = joint.rgb * (1. + .2 * (grain.r - .5) + .16 * (grain.b - .5) - .1 * grain.g);
  if (what == 4 || in1 < border && (border > 0. || kind < 2)) {
    // The border's slabs, mitred at the corners as they fall; in a doorway the same stone from wall to wall. A wooden floor without one has a threshold, any other goes on through.
    float run = alongX ? p.x : p.y;
    float seam = roomIn(abs(fract(run / 1.15 - .5) - .5) * 1.15, 0., .0015, f) * min(1., .003 / f);
    roomRough = .55;
    return stone * (1. + .06 * (roomSeed(vec2(floor(run / 1.15), alongX ? 1. : 2.)) - .5)) * (1. - .5 * seam);
  }
  float edge = border > 0. ? roomIn(in1 - border, -.0014, .0014, f) : 0.;
  vec3 tint = tread.rgb;
  if (kind == 0 || kind == 1) {
    vec2 cell;
    vec2 local;
    float w = kind == 0 ? more.y : .078, len = kind == 0 ? more.x : .468;
    bool turned = false;
    if (kind == 0) {
      // Strips along the room, their ends where they fall.
      vec2 q = more.w > .5 ? p : p.yx;
      float line = floor(q.y / w);
      float a = q.x + len * roomSeed(vec2(line, 7.));
      cell = vec2(floor(a / len), line);
      local = vec2(a - cell.x * len, q.y - line * w);
      turned = more.w <= .5;
    } else {
      // Herringbone, six widths to a stave, at 45 degrees to the walls.
      vec2 q = mat2(.70710678, -.70710678, .70710678, .70710678) * p / w;
      vec2 c = floor(q);
      float phase = mod(c.x - c.y, 12.);
      turned = phase >= 6.;
      cell = turned ? c - vec2(0., 11. - phase) : c - vec2(phase, 0.);
      vec2 l = (q - cell) * w;
      local = turned ? l.yx : l;
    }
    float seed = roomSeed(cell), other = roomSeed(cell.yx + 7.7);
    vec2 unit = vec2(.21, 1.9);
    float fibre = textureLod(finishGrain, local * unit + vec2(seed * 7., other * 5.), log2(max(f * 256. * 1.9, 1.)) * .6).a - .5;
    float ends = min(local.x, len - local.x), strip = min(local.y, w - local.y);
    float gap = .0006 + .005 * max(0., w - .1);
    float seam = max(roomIn(strip, 0., gap, f), roomIn(ends, 0., gap, f)) * min(1., 2.2 * gap / f);
    float tone = (seed - .5) * .2 + (other > .9 ? -.07 : 0.) + (other < .08 ? .06 : 0.);
    // Oak looks lighter along its grain than across it.
    vec2 away = normalize(cameraPosition.xz - p);
    if (kind == 1) away = mat2(.70710678, -.70710678, .70710678, .70710678) * away;
    float sheen = (turned ? away.y * away.y : away.x * away.x) - .5;
    tint *= 1. + .1 * (texture(finishGrain, p * .23).r - .5) + .13 * sheen * (1. - smoothstep(.12, .5, f)) + near * (tone * vec3(.9, 1., 1.15) + fibre * vec3(.3, .36, .42));
    tint *= 1. - .6 * max(seam * near, edge);
    roomRough = .4 + near * (.1 * fibre + .06 * (other - .5));
  } else if (kind == 2 || kind == 3) {
    // Slabs in rows, every second row set back by half; terrazzo is poured, its joints in one grid.
    vec2 size = more.xy;
    vec2 q = p / size;
    if (kind == 2) { if (size.x > size.y) q.x += .5 * mod(floor(q.y), 2.); else if (size.y > size.x) q.y += .5 * mod(floor(q.x), 2.); }
    vec2 slab = floor(q), l = (.5 - abs(fract(q) - .5)) * size;
    float seed = roomSeed(slab + 11.);
    float seam = roomIn(min(l.x, l.y), 0., .0022, f) * min(1., .0044 / f);
    vec2 turn = p * .31 + vec2(seed * 3., seed * 7.);
    vec4 vein = textureLod(finishGrain, turn, log2(max(f * 256. * .31, 1.)));
    float chips = texture(finishGrain, p * 1.9).b - .5;
    tint *= kind == 2 ? 1. + .2 * (vein.r - .5) + .14 * (grain.b - .5) - .2 * vein.g + .16 * (seed - .5) : 1. + .12 * (grain.r - .5) + .5 * chips * near;
    tint = mix(tint, joint.rgb, .85 * seam);
    roomRough = kind == 2 ? .46 + .1 * (vein.r - .5) : .34;
  } else if (kind == 4) {
    // Carpet: the pile alone.
    tint *= 1. + .1 * (grain.r - .5) + .3 * (texture(finishGrain, p * 3.1).b - .5) * near;
    roomRough = 1.;
  } else {
    // Small blocks of oak: squares of five strips, turned one against the next.
    vec2 c = floor(p / .125), l = p - c * .125;
    bool turned = mod(c.x + c.y, 2.) > .5;
    float across = turned ? l.x : l.y, strip = floor(across / .025);
    float seed = roomSeed(c * 5. + strip), seam = max(roomIn(min(min(l.x, l.y), .125 - max(l.x, l.y)), 0., .0008, f), roomIn(abs(across - strip * .025 - .0125), .0121, .02, f) * .6);
    tint *= 1. + near * (.42 * (seed - .5) - .5 * seam) + .08 * (grain.r - .5);
    roomRough = .4;
  }
  return tint * benchLight(p, roomRow(8).xyz) * benchLight(p, roomRow(9).xyz);
}
vec3 roomPaint() {
  int what = vRoomIs.y & 7, marks = vRoomIs.y >> 3;
  if (what == 2 || what == 4) return roomFloor(what);
  if (what == 3) return roomCeiling();
  if (what == 5 && vRoomIs.w > 0) {
    // What a room's text looks like on its wall: a heading over paragraphs, in letters of white vinyl on a dark paint and of dark grey on a pale one. No words are drawn.
    vec3 wall = roomRow(0).rgb;
    vec4 grain = texture(finishGrain, vec2(vRoomAt.z, vRoomAt.y) * .54);
    vec2 at = vec2(vRoomAt.x, ${TEXT.height.toFixed(2)} - vRoomAt.y + vRoomPiece.z);
    float f = max(fwidth(vRoomAt.x) + fwidth(vRoomAt.y), 1e-4), id = float(vRoomIs.z);
    bool head = at.y < .125;
    float pitch = head ? .058 : .0205, line = floor(at.y / pitch), low = head ? .038 : .0105;
    float turn = mod(line + floor(id * .37), 9.), last = roomSeed(vec2(line, id));
    float ends = ${TEXT.width.toFixed(2)} * (head ? (line < 1. ? .82 : .3 + .3 * last) : turn == 7. ? .25 + .5 * last : .9 + .1 * last);
    float words = roomSeed(vec2(floor(at.x / (head ? .021 : .0085)), line + id)) < .85 ? 1. : 0.;
    float ink = (!head && turn == 8.) || at.y < 0. ? 0. : roomIn(at.y - line * pitch, 0., low, f) * step(at.x, ends) * words;
    vec3 letters = dot(wall, vec3(.2126, .7152, .0722)) < .22 ? vec3(.8) : vec3(.045);
    roomRough = .9;
    return mix(wall * (1. + .05 * (grain.r - .5) + .07 * (grain.b - .5)), letters, .72 * ink);
  }
  if (what == 5) {
    // A card: a title over lines of small print, each line as long as its words fall. No text of any label is drawn.
    vec2 at = vec2(vRoomAt.x - .016, vRoomAt.y - vRoomPiece.z - .012);
    float line = floor(at.y / .0125), f = max(fwidth(vRoomAt.x) + fwidth(vRoomAt.y), 1e-4);
    float words = roomSeed(vec2(floor(at.x / .009), line + float(vRoomIs.z))) < .86 ? 1. : 0.;
    float ends = .188 * (line < 9. ? .55 + .45 * roomSeed(vec2(line, float(vRoomIs.z) + .5)) : .7);
    float ink = line < 0. || line > 9. || line == 7. ? 0. : roomIn(at.y - line * .0125, .003, line > 7. ? .0095 : .0075, f) * step(0., at.x) * step(at.x, ends) * words;
    roomRough = .6;
    return roomRow(0).rgb * (1. - .72 * ink);
  }
  return roomWall(what, marks);
}
`;
