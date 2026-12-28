/**
 * How the worn stones of ./dendur-stones.ts are dressed. The geometry gives each point its stone's own reflectance, its kind of face and its depth in a joint;
 * this shader adds what is finer than the geometry: grain and bedding, pits, the marks of the pick, a broken face's roughness, a cavetto's ribs, the
 * shade in the joints and the light rubbed arris beside them. Everything is measured in world metres, shifted by the stone's own number so that no grain runs
 * from one stone into the next. It turns the normal by the slopes of ./dendur-grain.ts, so the surface reads by the room's light and not as drawn lines.
 */
import { Color, MeshStandardMaterial } from 'three';

import { polished } from '../floor-gloss.js';
import { grainTile } from '../finish-grain.js';
import { stoneTile } from './dendur-laid.js';
import { ROOM_LAMPS } from './dendur-lamps.js';
import { EDGE, PITCH } from './dendur-stones.js';
import { ANTA_DEPTH, DOOR, PORCH, PORCH_CEILING, ROOMS, TORUS, WALL } from './dendur-frame.js';
import { mirroring } from './dendur-gloss.js';
import { TEMPLE_CORNER, TEMPLE_WIDTH, TEMPLE_Y } from './plan.js';

const vec = (v: readonly number[]): string => `vec3(${v.map((n) => n.toFixed(4)).join(', ')})`;
/** A room lamp in the shader: where it hangs, the way it shines, and its candelas by colour in the light field's units: 10,000 to one, and lamps drawn 4.5 times as strong
 * as they are (scripts/light/bake.ts, LAMP_GAIN). */
const roomLamp = (() => {
  const { colour, candela, near, far } = ROOM_LAMPS;
  const { r, g, b } = new Color(colour);
  const power = ((candela / 10_000) * 4.5) / (0.2126 * r + 0.7152 * g + 0.0722 * b);
  const way = ({ at, aim }: { readonly at: readonly number[]; readonly aim: readonly number[] }): number[] => { const d = aim.map((v, i) => v - (at[i] ?? 0)); const l = Math.hypot(...d); return d.map((v) => v / l); };
  return { power: vec([r * power, g * power, b * power]), near: vec(near.at), nearWay: vec(way(near)), far: vec(far.at), farWay: vec(way(far)) };
})();

const varyings = /* glsl */ `
  varying vec3 vBuildingPosition;
  // Read inside the triangle even where it covers a corner of a pixel alone. Past its edge the foot of a joint would tell of another kind of face, and past a sliver's
  // edge a colour that changes along it would run to less than none and leave a single blue pixel.
  centroid varying vec3 vBuildingNormal;
  centroid varying vec2 vStone;
  centroid varying vec4 vColor;
`;

const vertex = /* glsl */ `
  vec4 stoneAt = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    stoneAt = instanceMatrix * stoneAt;
  #endif
  vBuildingPosition = (modelMatrix * stoneAt).xyz;
  vBuildingNormal = inverseTransformDirection(transformedNormal, viewMatrix);
  vStone = uv;
`;

const functions = /* glsl */ `
  uniform sampler2D finishGrain;
  uniform sampler2D stoneGrain;
  // The share of the hall's light, and of its mirror image, that a hidden place sees: less than the light field tells, whose probes stand metres apart.
  float stoneHeld = 1.;
  // What a lamp in the temple's rooms gives the place, which the field does not hold (./dendur-lamps.ts).
  vec3 stoneLamp = vec3(0.);
  // The way the stone's face lies, whatever its grain does, and how far under the point the field is asked.
  vec3 stonePlane = vec3(0., 1., 0.);
  float stoneSink = 0.;
  float stoneHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // The slope a read of the tile gives, along and up the face; and the same without its pits, for lumps larger than any pit.
  vec2 stoneSlope(vec4 t) { return (t.rg * 255. - 128.) * .01; }
  vec2 stoneLumps(vec4 t) { return stoneSlope(t) * (1. - smoothstep(.01, .2, t.b)); }
  // How much of a pixel "pitch" metres across a line "wide" metres wide covers, "far" metres from its middle.
  float stoneLine(float far, float wide, float pitch) {
    float p = max(pitch, 1e-5);
    return clamp((min(.5 * wide, far + .5 * p) - max(-.5 * wide, far - .5 * p)) / p, 0., 1.);
  }
  // Stone broken in shallow scoops, "size" metres across: each cell of a scattered net is a hollow that leans its own way, and a sharp ridge runs where two meet.
  // Gone where a pixel is as wide.
  vec2 stoneScoops(vec2 at, float size, float pitch) {
    float seen = 1. - smoothstep(.3, .9, pitch / size);
    if (seen <= 0.) return vec2(0.);
    vec2 p = at / size;
    vec2 cell = floor(p), id = cell, from = vec2(0.);
    float best = 9.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 one = cell + vec2(i, j);
      vec2 d = one + vec2(stoneHash(one), stoneHash(one + 37.7)) - p;
      float r = dot(d, d);
      if (r < best) { best = r; id = one; from = d; }
    }
    return seen * (1.1 * vec2(stoneHash(id + 5.3), stoneHash(id + 11.9)) - .55 - 1.5 * from);
  }
  // A stone's back as the pick left it: a hole about a centimetre across and two high in most cells of a net 4.5 cm wide, each struck at its own slant (DT563).
  // The slope of its sides, and how deep it is. "close" sets one in nearly every cell, all long and upright.
  vec3 stonePits(vec2 at, float pitch, float close) {
    float seen = 1. - smoothstep(.2, .7, pitch / .045);
    if (seen <= 0.) return vec3(0., 0., .1);
    vec2 p = at / .045, cell = floor(p);
    vec3 sum = vec3(0.);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 one = cell + vec2(i, j);
      float h = stoneHash(one + 3.1);
      if (h < mix(.3, .05, close)) continue;
      h = mix(h, .5 + .4 * h, close);
      vec2 d = p - one - .5 - .9 * (vec2(stoneHash(one), stoneHash(one + 37.7)) - .5);
      d.x += .5 * d.y * (stoneHash(one + 21.3) - .4);
      d /= vec2(.1 + .12 * h, .2 + .3 * h * h);
      float in2 = dot(d, d);
      if (in2 < 1.) sum = max(sum.z, 1. - in2) > sum.z ? vec3(1.15 * d, 1. - in2) : sum;
    }
    return sum * seen + vec3(0., 0., .1) * (1. - seen);
  }
`;

const read = /* glsl */ `
  vec3 stoneNormal = normalize(vBuildingNormal);
  float kind = floor(vStone.x + .02);
  float deep = clamp(vStone.x - kind, 0., 1.);
  // The way the surface itself runs, which the normals of a joint do not tell.
  vec3 stoneAxis = abs(normalize(cross(dFdx(vBuildingPosition), dFdy(vBuildingPosition))));
  bool lies = stoneAxis.y > .72;
  // Metres along the face and up it, and the ways those run.
  vec2 st = lies ? vBuildingPosition.xz : (stoneAxis.x > stoneAxis.z ? vBuildingPosition.zy : vBuildingPosition.xy);
  vec3 stoneAlong = stoneAxis.x > stoneAxis.z && !lies ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
  vec3 stoneUp = lies ? vec3(0., 0., 1.) : vec3(0., 1., 0.);
  float pitch = max(length(dFdx(vBuildingPosition)), length(dFdy(vBuildingPosition)));
  // The stone's own number, 0 to 1, and the metres from its nearest joint, less than none on the arris that goes down into it.
  float self = floor(vStone.y);
  float edge = (vStone.y - self - ${EDGE.at.toFixed(3)}) / ${EDGE.per.toFixed(3)};
  self = (self + .5) / ${EDGE.stones.toFixed(1)};
  vec2 own = st + vec2(self * 17.3, self * 9.1);
  vec4 broad = texture(finishGrain, own * .29);
  vec4 spots = texture(finishGrain, own * .83 + .5);
  bool carved = kind < .5, picked = abs(kind - 1.) < .5, broken = abs(kind - 2.) < .5, filled = abs(kind - 3.) < .5, ribbed = kind > 3.5;
  // The tile twice. On a carved face its pits are 2 to 11 mm across and its grain that of sand; on rougher ones three times as large.
  float scale = carved ? 1. : .42;
  vec4 near = texture(stoneGrain, own * 3.2 * scale);
  vec4 fine = texture(stoneGrain, own * 10.7 * scale + .3);
  vec2 slope = vec2(0.);
  float seam = smoothstep(.42, .93, deep);
  // An arris in a joint is turned back into the face, nearly whole even from near by: what would light its slope comes past the stone on its other side, which the
  // light field cannot know. It is shaded instead, and finer than a pixel its joint is drawn on the faces beside it (below).
  float afar = mix(.86, 1., smoothstep(.0025, .0075, pitch));
  float arris = smoothstep(0., .009, -edge) * (1. - smoothstep(.0025, .0075, pitch));
  if (edge < 0.) {
    vec3 looks = abs(stoneNormal);
    vec3 facing = looks.y > .72 ? vec3(0., sign(stoneNormal.y), 0.) : (looks.x > looks.z ? vec3(sign(stoneNormal.x), 0., 0.) : vec3(0., 0., sign(stoneNormal.z)));
    stoneNormal = normalize(mix(stoneNormal, facing, afar));
    seam *= 1. - .5 * afar;
  }
`;

/** Sandstone: bedded, stained with iron, pitted here and there. */
const sandstone = /* glsl */ `
  float beds = texture(finishGrain, vec2(own.x * .05, own.y * .8) + broad.r * .05).r - .5;
  float iron = smoothstep(.45, .8, broad.r + beds * .5);
  float pale = smoothstep(.56, .78, spots.r + .35 * (broad.g - .3));
  // Some stones are pocked all over and some hardly at all.
  float pocked = smoothstep(.42, .8, broad.r * .6 + .55 * fract(self * 193.7));
  vec3 tone = vec3(1. + .22 * (broad.r - .5) + .2 * beds + .26 * (fine.a - .5) + .16 * (near.a - .5) + .14 * (spots.r - .5) + .06 * pale);
  tone *= mix(vec3(.99, 1.003, 1.012), vec3(1.025, .99, .95), iron);
  // How much is left of a carved face's skin: here and there it has flaked off, and a paler, yellower stone shows (P4).
  float step1 = max(.005, pitch);
  vec3 skin = vec3(texture(finishGrain, own * .47 + .61).r, texture(finishGrain, (own + vec2(step1, 0.)) * .47 + .61).r, texture(finishGrain, (own + vec2(0., step1)) * .47 + .61).r);
  // The front keeps more of the carving on its antae and lintel (DT563) than the long wall does in P4.
  float loss = .17 * (spots.r - .45) - .065 * stoneAxis.z * stoneAxis.z;
  skin = carved ? 1. - smoothstep(.54, .77, skin + loss) : vec3(1.);
  float whole = skin.x;
  tone *= mix(vec3(1.13, 1.1, 1.02) * (1. + .3 * (near.a - .5)), vec3(1.), whole);
  // Over its ribs the cornice's south-east corner is broken stone, and so is its north end (./dendur-cornice.ts).
  vec3 corniceAt = vBuildingPosition - vec3(${[TEMPLE_CORNER.x, TEMPLE_Y + TORUS.y1, TEMPLE_CORNER.z].map((v) => v.toFixed(3)).join(', ')});
  if (ribbed && (stoneNormal.y > .35 || (corniceAt.x < 1.3 && corniceAt.z > -1.9 && corniceAt.z < .5 && corniceAt.y > -.1 && corniceAt.y < 1. && (corniceAt.y > .3 + .09 * (broad.r - .45) || corniceAt.x > .845)))) broken = true;
  if (filled) {
    tone = vec3(1. + .16 * (broad.r - .5) + .1 * (spots.r - .5) + .09 * (fine.a - .5));
    slope = .12 * stoneSlope(fine);
  } else if (broken) {
    // A torn face: bedded, streaked, and broken in shallow scoops a hand and a thumb across. Its lumps are the geometry's (./dendur-crag.ts).
    vec2 bent = own + .06 * vec2(spots.r - .5, broad.g - .5) + .02 * stoneLumps(near);
    float streak = texture(finishGrain, vec2(own.x * .31, own.y * 2.3 + .4 * broad.r)).r;
    float struck = smoothstep(.42, .66, texture(finishGrain, own * 1.1 + .13).r);
    slope = struck * (.17 * stoneScoops(bent * vec2(.6, 1.), .17, pitch) + .1 * stoneScoops(bent, .06, pitch)) + .42 * stoneLumps(near) + .5 * stoneSlope(fine);
    tone *= (.94 + .34 * (spots.r - .5) + .3 * (streak - .5)) * (1. - .2 * fine.b) * (1. - .3 * near.b) * (1. + .45 * (near.a - .5)) * (1. + .2 * slope.y);
  } else if (picked) {
    // The pick's marks: upright slots a centimetre wide and two or three long, among pits.
    vec4 marks = texture(stoneGrain, own * vec2(1.9, .8) + .17);
    slope = stoneSlope(marks) * vec2(.9, .4) + mix(.5, 1., pocked) * stoneSlope(near) + .3 * stoneSlope(fine);
    tone *= (1. - .32 * marks.b) * (1. - mix(.18, .5, pocked) * near.b);
    float holed = smoothstep(.965, .975, fract(self * 193.7)), close = 0.;
    if (vBuildingPosition.y < ${TEMPLE_Y.toFixed(3)} && vBuildingPosition.z < ${(TEMPLE_CORNER.z + 0.5).toFixed(3)}) {
      // The plinth's stones are holed closer and smaller, but for the band at their head that is rubbed smooth (DT563).
      close = 1.;
      holed = smoothstep(.015, .06, ${TEMPLE_Y.toFixed(3)} - vBuildingPosition.y + .05 * (spots.r - .5));
    }
    if (holed > 0.) {
      float times = 1. + .4 * close;
      vec2 bent = own + .012 * stoneLumps(near);
      vec3 pits = stonePits(bent * times, pitch * times, close);
      if (close > 0.) {
        // Smaller ones between them.
        vec3 more = stonePits(bent * 2.3 + 5.7, pitch * 2.3, 0.);
        if (more.z > pits.z) pits = more;
      }
      slope += holed * pits.xy;
      tone *= 1. - .6 * holed * smoothstep(0., .8, pits.z);
    }
  } else {
    slope = mix(.2, .55, pocked) * stoneSlope(near) + .3 * stoneSlope(fine);
    tone *= (1. - mix(.1, .36, pocked) * near.b) * (1. - .16 * fine.b);
    // The skin stands a millimetre or two over the places it has gone from, and thins out toward them.
    slope += .002 * (skin.yz - skin.x) / step1 + .3 * (1. - whole) * stoneSlope(near);
    if (carved) {
      // The old face is uneven even between the chisel cuts (P4, DT563). Shallow hollows a few centimetres across, deeper where the skin has gone.
      vec4 hollows = texture(stoneGrain, own * .88 + .13);
      float lost = 1. - whole;
      float coarse = .33 + .12 * pocked + .23 * lost;
      slope += coarse * mix(stoneLumps(hollows), stoneSlope(hollows), .19 + .61 * lost);
      tone *= 1. + .9 * coarse * (hollows.a - .5) - .39 * coarse * hollows.b;
    }
  }
  if (!ribbed) {
    // The joint: closed, a line half a centimetre wide and here and there worn to a finger's breadth. The stone under a level one has its upper arris rubbed round,
    // and the light from above lies on it in a pale, uneven thread; the stone over it rounds off into a soft shade; an upright joint is hardly more than its line (P4).
    vec2 sx = vec2(dFdx(st.x), dFdy(st.x)), sy = vec2(dFdx(st.y), dFdy(st.y)), to = vec2(dFdx(edge), dFdy(edge));
    float turned = sx.x * sy.y - sx.y * sy.x;
    // How fast the way to the joint grows up the face: 1 on the stone over a level joint, -1 on the one under it.
    float over = lies || abs(turned) < 1e-12 ? 0. : clamp((sx.x * to.y - sx.y * to.x) / turned, -1., 1.);
    float under = max(-over, 0.);
    vec4 rag = texture(finishGrain, own * 1.9 + .37);
    float gape = .0025 + .007 * smoothstep(.55, .82, rag.r) + .002 * (spots.r - .5);
    float line = stoneLine(max(edge + .006 + .008 * (rag.b - .5), 0.), 2. * gape, max(pitch, .004)) * (1. - .75 * under);
    float soft = exp(-max(edge, 0.) / (.007 + .018 * rag.r * rag.r));
    float wide = .004 + .024 * rag.r * rag.r;
    float thread = under * stoneLine(edge - .5 * (wide - .009), wide + .009, max(pitch, .003)) * smoothstep(.12, .5, spots.r);
    float rubbed = (1. - smoothstep(.012, .05, edge)) * smoothstep(.44, .7, spots.r) * (1. - line);
    tone *= mix(vec3(1.), vec3(1.2, 1.12, 1.), .6 * rubbed) * (1. - .54 * line) * (1. - mix(.13, .28, max(over, 0.)) * soft * (1. - rubbed) * (1. - under)) * (1. - .3 * arris * (1. - under));
    tone *= mix(vec3(1.), vec3(1.62, 1.5, 1.32), thread) * mix(vec3(1.), vec3(1.05, .97, .9), arris * (1. - under));
  }
`;

/**
 * Granite: a salt-and-pepper of crystals, split or sawn. On a face of many stones the joints are drawn: bands 0.97 m deep on a floor, cut into slabs of half a metre to
 * a metre (interior-images.md #39, flattened by its solved camera); one course on an upright face.
 */
const granite = /* glsl */ `
  float seams = 0., slab = .5;
  if (ribbed) {
    deep = 0.;
    seam = 0.;
    float mean = lies ? .74 : ${PITCH.least.toFixed(2)} + ${PITCH.span.toFixed(2)} * (vStone.x - kind);
    float band = lies ? floor((st.y + 54.97) / .97) : floor(st.y);
    float q = st.x / mean + 7.31 * band;
    float cell = floor(q);
    float from = cell + .56 * stoneHash(vec2(cell, band));
    if (q < from) { cell -= 1.; from = cell + .56 * stoneHash(vec2(cell, band)); }
    float to = cell + 1. + .56 * stoneHash(vec2(cell + 1., band));
    vec2 id = vec2(cell, band);
    slab = stoneHash(id + 1.3);
    own = st + 19. * vec2(stoneHash(id + 3.1), stoneHash(id + 5.7));
    fine = texture(stoneGrain, own * 4.6);
    broad = texture(finishGrain, own * .29);
    float side = min(q - from, to - q) * mean;
    float over = lies ? .485 - abs(st.y + 54.97 - (band + .5) * .97) : 1.;
    seams = max(stoneLine(side, .003, length(vec2(dFdx(st.x), dFdy(st.x)))), stoneLine(over, .003, length(vec2(dFdx(st.y), dFdy(st.y)))));
  }
  vec4 crystals = texture(finishGrain, own * 1.37 + .21);
  float specks = crystals.b + .7 * (fine.a - .5);
  vec3 tone = vec3(1. + .14 * (broad.r - .5) + (lies ? 1.25 : .6) * (specks - .5));
  if (ribbed) tone *= (.89 + .22 * slab) * (1. - .5 * seams);
  if (broken) {
    // Split: rough to the grain all over, and struck in places in scoops with sharp ridges, the larger ones long up the slab (P4). Its flutes and hollows are the geometry's (./dendur-cliff.ts).
    vec2 bent = own + .05 * vec2(spots.r - .5, broad.g - .5) + .008 * stoneLumps(near);
    float struck = smoothstep(.36, .66, texture(finishGrain, own * vec2(.9, .6) + .13).r);
    slope = struck * (.4 * stoneScoops(bent * vec2(1., .6), .19, pitch) + .16 * stoneScoops(bent, .066, pitch)) + .45 * stoneLumps(near) + .6 * stoneSlope(fine);
    tone *= .97 + .16 * (broad.r - .5) + .1 * (spots.r - .5) + .2 * clamp(slope.y, -.8, .5);
  }
  if (picked) {
    vec4 marks = texture(stoneGrain, own * 1.7);
    slope = .8 * stoneSlope(marks) + .3 * stoneSlope(fine);
    tone *= 1. - .22 * marks.b;
  }
  // The groove between two copings is a centimetre wide and shades itself: a thin line a little lighter than the face (P4), whatever its one side looks to.
  if (filled && stoneAxis.y < .3 && max(stoneAxis.x, stoneAxis.z) < .93) stoneHeld *= .22;
`;

/**
 * The back wall's ashlar: courses 0.87 m high of blocks one to two metres long, each a little lighter or darker than the next and faintly bedded, with fine closed
 * joints (P4 and interior-images.md #13, both flattened by their solved cameras).
 */
const ashlar = /* glsl */ `
  const float WALL_BED = ${(TEMPLE_Y + 7.15).toFixed(3)};
  float row = floor((st.y - WALL_BED) / .87);
  float q = st.x / 1.45 + 5.37 * row;
  float cell = floor(q);
  float from = cell + .6 * stoneHash(vec2(cell, row));
  if (q < from) { cell -= 1.; from = cell + .6 * stoneHash(vec2(cell, row)); }
  float to = cell + 1. + .6 * stoneHash(vec2(cell + 1., row));
  vec2 id = vec2(cell, row);
  own = st + 23. * vec2(stoneHash(id + 2.1), stoneHash(id + 8.3));
  float tint1 = stoneHash(id + 1.7), tint2 = stoneHash(id + 4.9);
  vec4 cloud = texture(finishGrain, own * vec2(.21, .5));
  fine = texture(stoneGrain, own * 3.1);
  float seams = max(stoneLine(min(q - from, to - q) * 1.45, .004, length(vec2(dFdx(st.x), dFdy(st.x)))), stoneLine(.435 - abs(st.y - WALL_BED - (row + .5) * .87), .004, length(vec2(dFdx(st.y), dFdy(st.y)))));
  // One block in nine is a paler stone, and one in nine a browner.
  float odd = step(.89, tint2) - step(tint2, .11);
  vec3 tone = vec3(.97 + .06 * tint1 + .045 * odd + .15 * (cloud.r - .5) + .06 * (fine.a - .5));
  tone *= mix(vec3(1.012, 1., .98), vec3(.99, 1., 1.015), stoneHash(id + 6.1));
  tone *= 1. - .45 * seams;
  slope = .08 * stoneSlope(fine);
  seam = 0.;
  deep = 0.;
`;

/**
 * The field's light on the stone. Its plain face picks the probes, which stand metres apart, and its grain and carving turn the light those hold: were they to pick
 * the probes too, a wall between light and dark, as the inner sides of the antae are, would glitter like wet stone.
 */
const lit = /* glsl */ `
#ifdef USE_LIGHT_PROBES_GRID
  vec3 stoneIrradiance(vec3 at, vec3 turned) {
    getLightProbeGridIrradiance(at - vec3(0., stoneSink, 0.), stonePlane);
    return PI * fieldFacing(turned);
  }
#endif
`;

const finish = /* glsl */ `
  stonePlane = normalize(vBuildingNormal);
  // Dirt fills a joint and shade with it; the arris beside it is rubbed pale.
  tone *= 1. + .1 * smoothstep(.02, .3, deep) * (1. - seam);
  stoneHeld *= mix(1., .3, seam);
  // From afar the upper edge of a joint, thinner than a pixel, would break into bright specks under the glass ceiling.
  stoneHeld *= 1. - .7 * max(stonePlane.y, 0.) * smoothstep(.04, .2, deep) * smoothstep(.003, .008, pitch);
  // The temple's porch is open to its front alone, and the rooms behind it to the porch: in #14 its back is a tenth as bright as the antae, and the rooms are black.
  // Its walls' joints go a few centimetres into them. The passage from the side door is as dark as the porch, and darker toward the door.
  vec3 inTemple = vBuildingPosition - vec3(${[TEMPLE_CORNER.x, TEMPLE_Y, TEMPLE_CORNER.z].map((v) => v.toFixed(3)).join(', ')});
  bool passage = inTemple.x > .44 && inTemple.x < ${WALL.toFixed(3)} && inTemple.z < ${(DOOR.inner + 0.03).toFixed(3)} && inTemple.z > ${(PORCH - 0.05).toFixed(3)} && inTemple.y > -.05 && inTemple.y < 1.85;
  if (passage) stoneHeld *= mix(.25, 1., smoothstep(.5, .95, inTemple.x));
  if (passage || (min(inTemple.x, ${TEMPLE_WIDTH.toFixed(3)} - inTemple.x) > ${(WALL - 0.06).toFixed(3)} && inTemple.z > -11.5 && inTemple.y > -.05 && inTemple.y < ${(PORCH_CEILING + 0.02).toFixed(3)})) {
    // In there the light comes from one side, from too few probes: a turned grain would shine like wet stone.
    stoneNormal = normalize(mix(normalize(vBuildingNormal), stoneNormal, mix(.3, 1., smoothstep(-2.6, -1., inTemple.z))));
    slope *= mix(.3, 1., smoothstep(-2.6, -1., inTemple.z));
    stoneHeld *= mix(.18, 1., smoothstep(${(PORCH - 1.8).toFixed(3)}, ${(PORCH - 0.15).toFixed(3)}, inTemple.z)) * mix(.32, 1., smoothstep(${(PORCH + 0.6).toFixed(3)}, ${(-ANTA_DEPTH).toFixed(3)}, inTemple.z));
    // Under the ceiling the nearest probes stand over the roof; the porch's own hang 1 m under it. The floor falls into shade on its way through the door.
    stoneSink = max(0., inTemple.y - ${(PORCH_CEILING - 0.335).toFixed(3)});
    if (stonePlane.y > .9 && inTemple.y < .1) stoneHeld *= mix(.12, 1., smoothstep(${(PORCH - 0.4).toFixed(3)}, ${(PORCH + 0.35).toFixed(3)}, inTemple.z));
  }
  diffuseColor.rgb *= max(tone, vec3(.05)) * stoneHeld;
  stoneNormal = normalize(stoneNormal - slope.x * stoneAlong - slope.y * stoneUp);
  // Include the backs of the porch stones. Interpolating their positions across the exact boundary speckles them with unlit fragments.
  if (inTemple.z < ${(ROOMS.first + 0.001).toFixed(3)} && inTemple.z > -11.5 && inTemple.y > -.05 && inTemple.y < 3.9 && min(inTemple.x, ${TEMPLE_WIDTH.toFixed(3)} - inTemple.x) > ${(WALL - 0.06).toFixed(3)}) {
    bool end = inTemple.z < ${(ROOMS.second - 0.25).toFixed(2)};
    vec3 to = (end ? ${roomLamp.far} : ${roomLamp.near}) - inTemple;
    float away = dot(to, to);
    to /= sqrt(max(away, 1e-4));
    float beam = smoothstep(.5, .95, -dot(to, end ? ${roomLamp.farWay} : ${roomLamp.nearWay}));
    // The beam, and what the walls hand on to each other: about a tenth of it.
    stoneLamp = ${roomLamp.power} * (beam * max(dot(stoneNormal, to), 0.) / max(away, .4) + .014) / max(stoneHeld, .01);
  }
  normal = normalize((viewMatrix * vec4(stoneNormal, 0.)).xyz);
`;

type Mineral = 'sandstone' | 'granite' | 'ashlar';
const MINERALS: Readonly<Record<Mineral, string>> = { sandstone, granite, ashlar };

/** Dresses a material of merged stones. `carving` is GLSL that runs after the stone's own marks: relief, on the temple. */
export function dressed<T extends MeshStandardMaterial>(material: T, mineral: Mineral, carving?: { readonly key: string; readonly functions: string; readonly shade: string; readonly uniforms: (material: T) => Record<string, { readonly value: unknown }> }): T {
  material.customProgramCacheKey = () => `met-dendur-${mineral}-${carving?.key ?? 'plain'}`;
  const extra = carving?.uniforms(material) ?? {};
  material.onBeforeCompile = (shader) => {
    shader.uniforms['finishGrain'] = { value: grainTile() };
    shader.uniforms['stoneGrain'] = { value: stoneTile() };
    for (const [name, uniform] of Object.entries(extra)) shader.uniforms[name] = uniform;
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <color_pars_vertex>', '').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex);
    shader.fragmentShader = varyings + functions + (carving?.functions ?? '') + shader.fragmentShader.replace('#include <color_pars_fragment>', '').replace(
      '#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n' + read + MINERALS[mineral] + (carving?.shade ?? '') + finish,
    ).replace('void main() {', `${lit}\nvoid main() {`).replace('#include <lights_fragment_begin>', '#define getLightProbeGridIrradiance stoneIrradiance\n#include <lights_fragment_begin>\n#undef getLightProbeGridIrradiance').replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
  material.specularColor *= stoneHeld;
  material.specularColorBlended *= stoneHeld;
  material.specularF90 *= stoneHeld;`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  reflectedLight.directDiffuse += stoneLamp * RECIPROCAL_PI * diffuseColor.rgb;`);
  };
  return material;
}

/** Sawn and split granite, and the honed floors: the stones' own colours, so white. The floor's shine is told by its reflection of the glass wall in P4 and #13. */
function graniteMaterial(name: string, roughness: number): MeshStandardMaterial {
  const stone = new MeshStandardMaterial({ name, color: '#ffffff', vertexColors: true, roughness });
  return polished(mirroring(dressed(stone, 'granite')));
}
export const graniteStone = graniteMaterial('rn-dendurGranite', 0.72);
export const dendurFloor = graniteMaterial('rn-dendurFloor', 0.4);

// Share the floor's program. The split stone still mirrors the temple and gate, but only the honed floor takes the room's reflected picture.
const dressGranite = graniteStone.onBeforeCompile.bind(graniteStone);
graniteStone.onBeforeCompile = (shader, renderer) => {
  dressGranite(shader, renderer);
  shader.uniforms['floorShine'] = { value: 0 };
};

/** The back wall's limestone. */
export const dendurAshlar = dressed(new MeshStandardMaterial({ name: 'rn-dendurAshlar', color: '#ffffff', vertexColors: true, roughness: 0.88 }), 'ashlar');
