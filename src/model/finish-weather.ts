/**
 * A hundred and twenty years of weather on the Fifth Avenue front, drawn by the stone finishes (./finishes.ts): the courses the walls are laid in, the
 * arches' voussoirs, each stone's own tone, black growth on tops and gutters, the rain's streaks under ledges, the splash at the foot of the walls, and
 * the front steps' slabs, joints and wear.
 * It is dirt and stain only: the light draws the shade. Everything is a function of the place in the world, so it runs on unbroken from piece to piece and
 * holds still at a distance; carved stone brings its own soot (src/model/hunt/carve.ts), because only its maker knows where its hollows are, but for the finest
 * cuts, which are drawn here too (./finish-carving.ts).
 * The green patches on the gutter show in the sun (exterior-images.md #22). The long view of the inner north pair (exterior-images.md #84)
 * shows where the joints of the shaft drums lie and how the mason's point left slanting rows of pits on the blocks.
 * Evidence: Schneider 2019 (front-axis, zoomed): courses 0.47 m high with fine joints, some dark and some pale; stones of the pedestals from pale to
 * brown, streaked under their edges; the uncarved blocks and the gutters grey to black in the same light that leaves the attic's wall pale; granite steps
 * with dark joints about 2 m apart. Against the attic's sunlit wall, the film curve taken back out of both pictures, it shows the shafts and the wall by the
 * doors at 0.59, the links at 0.56, the rough blocks and the pedestals at 0.46, the podium at 0.43, the steps at 0.31, the plaza at 0.28 and the gutters at
 * 0.15. The reflectances that give that are estimates: sound limestone 0.45 to 0.5, blackened stone 0.03, treads 0.17, their edges 0.19 and the risers 0.1.
 * The front's limestone and granite share a shader. The page cannot start before it is linked (./finishes.ts), so it is written
 * short: straight ramps where a curve would not show, choices instead of products of steps, and one sum for each ledge.
 */
import { carvingFunctions } from './finish-carving.js';
import { HUNT_BAY, LANDING_Y, MAIN_FLOOR_Y, MMW_END_PAVILION_FRONT_Z, STEPS_TOP_Z } from './frame.js';
import {
  ARCH_CLEAR_X,
  ARCH_INNER_SPAN,
  ARCH_OUTER_SPAN,
  ARCH_RUNS,
  ARCH_SKIN,
  ARCH_SPRING_Y,
  ATTIC_BREAK_Z,
  ATTIC_END_X,
  CORNICE_TOP_Y,
  CREST_FOOT_Y,
  EXT_BASE_TOP_Y,
  EXT_FACE_Z,
  EXT_NORTH_X,
  EXT_SOUTH_X,
  FLANK_BACK_Z,
  IMPOST_H,
  PAVILION_HALF,
  RING_RUNS,
  SCREEN_HEAD_Y,
  SCREEN_Z,
  WALL_END_BAND,
  WALL_END_W,
  WALL_END_X,
} from './hunt/dims.js';
import { LANDING_DEPTH, LANDING_HALF_WIDTH, LANDING_ROWS, RISER, TREAD_DEPTH } from './site/flight.js';

const f = (x: number): string => x.toFixed(4);

/** Whether a row is a landing, and the number of landings above it. */
const rowIsLanding = LANDING_ROWS.map((k) => `abs(row - ${f(k)}) < .1`).join(' || ');
const landingsAbove = LANDING_ROWS.map((k) => `step(${f(k + 0.5)}, row)`).join(' + ');
/** A span as its middle and half its length. */
const span = (from: number, to: number): string => `${f((from + to) / 2)}, ${f((to - from) / 2)}`;

export const stoneRamp = /* glsl */ `
  /** 0 at a, 1 at b and straight between them. */
  float ramp(float a, float b, float x) {
    return clamp((x - a) / (b - a), 0., 1.);
  }
`;

export const weatherFunctions = /* glsl */ `
  // Blackened stone, a brown black that dyes the stone brown where it is thin, and the buff that a century gives clean Indiana limestone, both linear.
  const vec3 CRUST = vec3(.0462, .0384, .0284);
  const vec3 PATINA = vec3(.965, .93, .865);

  ${stoneRamp}

  /** Whether x lies within a span, given as its middle and half its length. */
  bool amid(float x, vec2 span) {
    return abs(x - span.x) < span.y;
  }

  /** How far p lies along the avenue past the ends of the pavilion's flanks, where the links begin. */
  float past(vec3 p) {
    return max(p.x - ${f(EXT_NORTH_X)}, ${f(EXT_SOUTH_X)} - p.x);
  }

  /**
   * 1 on the stone that faces the avenue's weather: the pavilion, its flanks and the links beside them, and the end pavilions' fronts; 0 indoors. As high as
   * there are openings, indoors begins at their glass and doors, so that no rain runs down a reveal, or the back of a screen, that is seen from the hall.
   */
  float avenueFront(vec3 p) {
    float x = abs(p.x);
    // The two attic returns carry the same weathered shells and faces to the far end of the hall.
    if (p.y > ${f(CREST_FOOT_Y - .02)} && abs(x - ${f(ATTIC_END_X)}) < 1.8 && p.z > ${f(FLANK_BACK_Z - .1)}) return 1.;
    bool over = p.y > ${f(ARCH_SPRING_Y + ARCH_INNER_SPAN / 2 + 0.15)};
    float shut = x > 89. ? (over ? 9.2 : ${f(MMW_END_PAVILION_FRONT_Z - 0.42)}) : over ? -2.7 : past(p) > .02 ? ${f(EXT_FACE_Z - 0.37)} : x > ${f(PAVILION_HALF - 0.3)} ? ${f(EXT_FACE_Z - 0.3)}
      // The pavilion's lunettes, the windows behind its side banners, its doors. Each bound lies clear of a face, or rounding would speckle the face.
      : p.y > ${f(SCREEN_HEAD_Y + 0.02)} ? ${f(SCREEN_Z - 0.13)} : x > ${f(ARCH_INNER_SPAN / 2 + 0.15)} ? ${f(SCREEN_Z + 0.07)} : ${f(SCREEN_Z - 0.5)};
    return clamp((p.z - shut) * (over ? 5. : 100.), 0., 1.);
  }

  /** Strands of rainwater down a wall, 0 to 1: a broad field says where it runs, a fine one parts the strands. */
  float strands(float along, float y) {
    float broad = texture(finishGrain, vec2(along * .083 + .57, y * .011)).r;
    float fine = texture(finishGrain, vec2(along * .41, y * .023 + .31)).r;
    return smoothstep(.43, .7, .45 * broad + .55 * fine);
  }

  /** The pits of a mason's point, set close in rough rows, some struck hard and some hardly: up to 1 in the deep of one, 0 between them. */
  float pecks(vec2 q) {
    vec2 first = floor(q - .5);
    float deep = 0.;
    for (int k = 0; k < 4; k++) {
      vec2 cell = first + vec2(k & 1, k >> 1);
      float seed = stoneSeed(cell);
      vec2 off = q - cell - .5 - .8 * (vec2(seed, fract(seed * 61.7)) - .5);
      float hard = fract(seed * 197.3);
      deep = max(deep, (.35 + .65 * hard) * ramp(.4 + .25 * hard, .04, length(off * vec2(.75 + .4 * fract(seed * 23.1), 1.5))));
    }
    return deep;
  }

  /** The bed joints' height and phase, and the stones' length, of the wall at p. */
  vec3 bond(vec3 p) {
    float x = abs(p.x);
    // The links and the end pavilions keep the building's common course; the pavilion's walls and the flanks above their base have the pavilion's.
    if (past(p) > .02) return vec3(.53, 0., 1.34);
    vec3 course = vec3(.47, 5.85, 1.72);
    // Banded courses follow the channels cut between them: the flanks' base, the wall's ends and the podium.
    if (x > ${f(PAVILION_HALF)} + .02 && p.y < ${f(EXT_BASE_TOP_Y)}) course = vec3(.6, 0., 1.6);
    if (x > ${f(WALL_END_X - WALL_END_W)} && x < ${f(WALL_END_X)} + .02 && p.z > -1.99) course = vec3(${f(WALL_END_BAND.pitch)}, ${f(WALL_END_BAND.top + WALL_END_BAND.high / 2)}, 1.24);
    if (p.z > .4 && p.y < ${f(LANDING_Y)}) course = vec3(.595, ${f(LANDING_Y - 1.19)}, 1.9);
    if (p.z > .4 && p.y > ${f(LANDING_Y)} && p.y < 5.32) course = vec3(.45, 4.6, 1.85);
    return course;
  }

  /**
   * How much the ledge over p has let run down onto it: each ledge's height, how fast its stain fades in 1 over metres, and how much of it there is. 'bay' is
   * how far p stands from the middle of its arch. A soffit that lies at a ledge's height takes none.
   */
  float ledges(vec3 p, float bay) {
    float x = abs(p.x), y = p.y;
    float proud = step(.4, p.z);
    vec3 ledge = x < ${f(WALL_END_X + 1.5)} && p.z > -1.95
      ? y > 25.2 ? vec3(26.2, 1.82, .35) : y > 21.7 ? vec3(24.99, .91, .16)
        : y > 5.3 ? (p.z > 1.2 ? vec3(16.6, .455, .2) : vec3(${f(ARCH_SPRING_Y - IMPOST_H)}, 1., .45 * step(abs(bay - 5.25), 1.05) * step(p.z, .5)))
        : y > ${f(LANDING_Y + 0.36)} ? vec3(5.3, 2.5, .45 * proud) : y > ${f(LANDING_Y)} ? vec3(${f(LANDING_Y + 0.33)}, 5., .3) : vec3(${f(LANDING_Y - 0.64)}, 1.6, .2 * proud)
      // The flanks: their cornices, the sills of their four windows (./hunt/walls.ts EXT_WINDOW), the cap of their base.
      : past(p) < .02 ? y > 17.62 ? vec3(21.03, 1., .35) : y > 5.2 ? vec3(17.62, 1., .5) : y > 4.7 ? vec3(5.2, 2., .55 * step(abs(abs(x - 39.97) - 5.7), 1.3)) : vec3(4.7, 1.2, .62)
      // The links and the end pavilions: a cornice or an architrave, and the cap of their base.
      : y < 4.08 ? vec3(4.08, 1.2, .62) : vec3(x > 89. ? (y > 17. ? 21.6 : 16.61) : y > 13.2 ? 16.83 : 12.87, 1., .5);
    return ledge.z * step(y, ledge.x - .004) * exp(min(0., y - ledge.x) * ledge.y);
  }

  ${carvingFunctions}
`;

const stoneRows = /* glsl */ `
  vec2 blockSize = course.zx;
  // Joints are read along whatever runs level there, so those of a running moulding cross it along its run, however its face leans.
  bool alongZ = axis.x > axis.z;
  float level = alongZ ? p.z : p.x;
  vec3 reach = fwidth(p);
  vec2 q = vec2(level, p.y - course.y) / blockSize;
  q.x += fract(.5 * floor(q.y));
  float close = ramp(.6, .15, pitch / blockSize.y);
`;

const direction = /* glsl */ `
  vec2 turning = axis.xz + fwidth(vBuildingNormal.xz);
  float along = split > .5 ? level : turning.x < .002 ? p.x : turning.y < .002 ? p.z : p.x + p.z;
`;

const patchesOnStone = /* glsl */ `
  float top = ramp(.45, .75, vBuildingNormal.y);
  float patches = texture(finishGrain, (top > .5 ? p.xz : vec2(along, p.y)) * .061 + .2).r - .5;
`;

const plainStone = /* glsl */ `
  // Indoors: the plain course, as it was laid. Its joints are filled here and open there (#160).
  vec3 plain = diffuseColor.rgb * (1. + cloud * .17 + fleck * .16 + stone.x * .11 - seam * clamp(.3 + 1.6 * patches, .08, .55));
`;

/**
 * The wall, its projection and the Grand Staircase stay behind the weather line with no carved marks.
 * In the shared expression below that gives zero front, no ring and unbroken courses. Leave the rain,
 * granite and arch carving out of the two programs these surfaces already need (hunt/hall-finish.ts).
 */
export const indoorAshlar = /* glsl */ `
  vec3 course = vec3(.53, 0., 1.34);
  ${stoneRows}
  vec2 cover = jointCover(q, blockSize, vec2(alongZ ? reach.z : reach.x, reach.y), .005);
  float whole = ramp(.9998, 1., max(axis.x, axis.z)) * close;
  float seam = whole * max(cover.x, cover.y);
  vec2 stone = vec2(whole * (stoneSeed(floor(q)) - .5), 0.);
  float split = 0.;
  ${direction}
  ${patchesOnStone}
  ${plainStone}
  diffuseColor.rgb = plain;
`;

/**
 * Dressed limestone. Indoors and on the building's other sides it is laid in one plain course; on the avenue front it takes the pavilion's own courses,
 * its arches' voussoirs and the weather.
 */
export const weatheredAshlar = /* glsl */ `
  float front = avenueFront(p);
  vec3 course = front > 0. ? bond(p) : vec3(.53, 0., 1.34);
  ${stoneRows}

  // Round the great arches the stones are voussoirs: nineteen to the half circle, with the key at the crown.
  vec2 spoke = vec2(p.x - ${f(HUNT_BAY)} * clamp(floor(p.x / ${f(HUNT_BAY)} + .5), -1., 1.), p.y - ${f(ARCH_SPRING_Y)});
  float radius = length(spoke);
  bool ring = spoke.y > 0. && amid(radius, vec2(${span(ARCH_INNER_SPAN / 2 - 0.15, ARCH_OUTER_SPAN / 2 + ARCH_RUNS.edge + 0.01)})) && amid(p.z, vec2(${span(-1.32, 0.3)})) && abs(p.x) < 24.;
  float fan = atan(spoke.x, max(spoke.y, 1e-4)) * 6.0479 + .5;
  vec2 cover = jointCover(ring ? vec2(fan, .5) : q, ring ? vec2(radius * .16535, 1e3) : blockSize,
    ring ? vec2(max(reach.x, max(reach.y, reach.z))) : vec2(alongZ ? reach.z : reach.x, reach.y), .005 - .001 * front);
  // Carved stone says which joints cross it: all of them, none, or only the upright ones of a running moulding, which has none on its flat tops.
  float broad = max(axis.x, axis.z);
  bool coursed = vCarving.y < .5;
  // The arches' stones were cut to match, and their joints are too fine to hold much (Haklai 2012).
  float whole = coursed ? (ring ? .4 : ramp(.9998, 1., broad)) * close : 0.;
  float seam = coursed ? whole * max(cover.x, cover.y) : amid(vCarving.y, vec2(2., .5)) && broad > .05 ? close * cover.x : 0.;
  float split = amid(vCarving.y, vec2(3., .5)) ? 1. : 0.;
  // Two numbers to a stone, one for its tone and one for its hue.
  float seed = stoneSeed(ring ? vec2(floor(fan) + 31., 7.) : floor(q));
  vec2 stone = whole * (vec2(seed, fract(seed * 61.7)) - .5);

  // The great shafts are laid in drums, with hairlines right round them, each column's at heights of its own; the third lies where the strands of rain part.
  if (amid(vCarving.y, vec2(4., .5))) {
    float column = floor((abs(p.x) + .3) * .2519) * sign(p.x), off = .3 * stoneSeed(vec2(column, 5.)) - .15;
    vec4 beds = vec4(7.85 + off, 10.8 - off, 13.29, 14.75 + .5 * off), far = abs(beds - p.y);
    seam = .8 * stroke(min(min(far.x, far.y), min(far.z, far.w)), .0035, .6 * reach.y);
    seed = stoneSeed(vec2(column, 7. + dot(step(beds, vec4(p.y)), vec4(1.))));
    stone = .5 * (vec2(seed, fract(seed * 61.7)) - .5);
  }

  // On the front: the strands are read along whatever runs level there, a wall or a moulding, and round a shaft along both its directions. A rough stone
  // leans a little everywhere, so its face is read along the way it mostly runs.
  ${direction}
  // Each storey of the front has its own strands: water that left one ledge falls clear of the next. The heights lie just off the level faces there.
  float storey = dot(step(vec4(5.31, 13.29, 18.01, 21.69), vec4(p.y)), vec4(1.));
  // Little runs down the podium, under its broad coping.
  // Down the blocks left uncarved over the columns, it runs from broad ledges, in bands a foot or two wide.
  bool pile = amid(p.y, vec2(${span(CORNICE_TOP_Y + 0.02, CREST_FOOT_Y)})) && p.z > ${f(ATTIC_BREAK_Z + 0.02)};
  float run = strands((along + 5.3 * storey) * (pile ? .4 : 1.), p.y) * (p.y < ${f(LANDING_Y - 0.4)} ? .4 : 1.);
  // On stone left rough half of it lies in patches, a little longer than high. Nothing runs along a soffit or a top: there it lies in clouds.
  run = mix(run, .4 * run + .6 * ramp(.27, .73, texture(finishGrain, vec2(along, 1.6 * p.y) * .29 + .4).r), split);
  run = mix(run, .1 + .75 * texture(finishGrain, p.xz * .37 + .11).r, ramp(.66, .9, axis.y));
  ${patchesOnStone}
  float grit = texture(finishGrain, uv * 4.3).b - .5;
  // Split faces are all ripples, a hand or two long and two fingers high, and the soot lies between them; pecked ones are pitted all over (Epicgenius 2023, frame 31).
  float chips = 0., pits = 0.;
  if (split > .5) {
    bool pecked = vCarving.y > 3.02;
    vec2 lie = vec2(along + .3 * p.y, p.y * (pecked ? 1. : 3.2)) * (pecked ? .55 : .8);
    chips = (pecked ? .6 : 1.1) * (textureLod(finishGrain, lie, log2(max(290. * pitch, 1.))).r - textureLod(finishGrain, lie, 5.).r);
    // His strokes slant down to the right. Past a couple of pixels to a pit only their mean shade is left.
    float size = max(reach.y, alongZ ? reach.z : reach.x);
    if (pecked) pits = (1. + 2.2 * cloud) * mix(.16, size > .024 ? 0. : pecks(vec2(along, p.y) * mat2(14., -13., 15., 14.)), ramp(.024, .012, size));
  }
  float uneven = 1.2 * patches + .3 * cloud + split * (.8 * cloud + 2.8 * chips + .7 * grit);

  ${plainStone}

  // The pedestals' stones are the most unlike: replaced ones pale, old ones brown.
  bool pavilion = abs(p.x) < 32.;
  stone *= pavilion && p.z > .4 && amid(p.y, vec2(${span(LANDING_Y - 0.02, 5.32)})) ? vec2(.34, .2) : vec2(.2, .12);
  float tone = stone.x + .07 * vBlock + dot(vec4(patches, cloud, fleck, grit), vec4(.24, .16, .2, .18));
  float hue = stone.y + .1 * patches;
  float mortar = -.55 + .6 * ramp(.43, .59, grain.r + patches);
  vec3 worn = diffuseColor.rgb * PATINA * (1. + tone + seam * mortar + 1.1 * chips) * (1. + hue * vec3(.5, 0., -1.));

  // A film of city dust over everything, thickest at the street; some stones hold more of it than others, and the rain thins it in strands. The attic, open to it, is the cleanest.
  // The pavilion's shafts stand in more rain than the walls behind them, and its entablature's breaks stand out into the traffic's air and shelter themselves.
  vec3 height = clamp((p.y - vec3(5.3, 17.8, 21.6)) * vec3(.6, 2.5, 5.), 0., 1.);
  float film = (p.y < ${f(LANDING_Y - 0.02)} ? .56 : p.z > .4 && p.y < 5.31 ? .73 : .66) + (p.z > .5 ? .15 * height.y - .44 * height.x : pavilion ? -.24 * height.x - .23 * height.y : -.46 * height.x);
  worn = mix(worn, CRUST * 2., clamp((1. - height.z) * film * (.9 - 1.1 * stone.x + .5 * patches + .3 * run + .4 * grit), 0., .95));

  float soot = vCarving.x, cuts = 0.;
  // Leaves carry their own measures there, and mouldings a mark where runs are cut round them.
  vec2 cell = fwidth(vCarving);
  if (vCarving.y > 5.) soot = leafCuts(vCarving.y, soot, cell);
  // The pixel is measured on the stone itself, for 'pitch' leaps where a round turns from upright to level.
  else if (fract(vCarving.y + .1) > .2) cuts = runCuts(p, spoke, alongZ, max(.0015, .9 * max(reach.x, max(reach.y, reach.z))));
  // The projecting strip shelters a hand's breadth of stone. Below the spring the jamb stays dirty further out under the impost's overhang (Schneider 2019).
  else if (amid(p.z, vec2(${f(-ARCH_SKIN)}, .003))) {
    float beside = (spoke.y > 0. ? radius : abs(spoke.x)) - ${f(ARCH_CLEAR_X + RING_RUNS.edge)};
    float jamb = ramp(.1, -.5, spoke.y);
    cuts = beside > 0. ? .45 * ramp(.21, 0., beside) + .105 * jamb * ramp(.7, .22, beside) : 0.;
  }
  // Heavy soot closes to a crust; where it is thin the strands wash it into streaks.
  float dirt = max(0., soot * (.95 - .14 * split + .35 * soot + uneven * (1.25 - soot) + 1.9 * (1. - soot) * (run - .3)));
  dirt = min(dirt, .985 - .018 / max(.1, dirt - .62));
  // Where a crust stands upright, as on the gutters, showers rinse it a little paler, in threads of every width that lose themselves on their way down.
  float rinsed = ramp(.45, .8, .55 * texture(finishGrain, vec2(along * .23 + .7, p.y * .21)).r + .45 * texture(finishGrain, vec2(along * .83, p.y * .34)).r);
  rinsed *= ramp(.42, .73, soot) * (1. - top) * (1. - split);
  // The blocks above the paired columns shed dirty water onto the projecting lengths of gutter.
  float damp = ramp(1.6, 2.7, p.z) * ramp(21.03, 21.21, p.y) * ramp(21.75, 21.64, p.y);
  dirt *= 1. - (.07 - .05 * damp) * rinsed;
  // The cuts of a run are black to their edges, whatever washes the stone about them.
  dirt += cuts * (1. - dirt);
  // Plain ledges, which no maker marked, grow dark on top; under them the rain draws its strands.
  float clean = 1. - max(dirt, soot < .001 ? top * (p.y > 4.3 ? .62 + uneven : .2) : 0.);
  clean *= 1. - clamp(1.35 * run * ledges(p, abs(spoke.x)) * (1. - top), 0., .8);
  clean *= 1. - .55 * pits;
  // Salt and street water splash the lowest courses, on the pavilion's landing and at the plaza.
  float splash = p.y < 5. ? exp(-max(0., pavilion && p.y > ${f(LANDING_Y - 0.02)} ? (p.y - ${f(LANDING_Y)}) * 4.55 : 2. * p.y)) : 0.;
  clean *= 1. - splash * (.34 + uneven);
  // The crust is uneven itself: dense where it is old, thin where it has scaled or the rain has worn it.
  vec3 crust = CRUST * max(.25, .3 + .39 * split + uneven + .5 * grit + .7 * mix(run, 1., rinsed));
  // The gutters stay damp, and algae tinge them in patches (Alomía Díaz 2016).
  if (amid(p.y, vec2(21.3, .42))) crust *= (1. - .16 * damp) * mix(vec3(1.), vec3(.93, 1.08, .66), ramp(-.12, .1, patches));
  worn = mix(crust, worn, clamp(clean, .012, 1.));

  diffuseColor.rgb = mix(plain, worn, front);
  polish = front * .08 * (1. - clean);
`;

/** Granite; on the front steps, laid in slabs with joints, worn at the nosings and dirty in the corners, the risers darker than the treads. */
export const graniteGrain = /* glsl */ `
  diffuseColor.rgb *= 1. + .15 * cloud + .42 * fleck + .23 * (texture(finishGrain, 1.8 * uv).b - .5);`;

export const weatheredGranite = graniteGrain + /* glsl */ `
  vec2 past = vec2(p.z - ${f(STEPS_TOP_Z)}, abs(p.x) - ${f(LANDING_HALF_WIDTH)});
  float outward = max(past.x, past.y);
  bool flight = p.z > 3.49 && outward < 11.06 && amid(p.y, vec2(${span(-0.2, LANDING_Y + 0.01)}));
  // The paving runs on over the pavilion's own podium to the doors. So do the three steps up to them and their threshold, cut from the darker granite.
  bool paving = amid(p.z, vec2(${span(-0.55, 3.52)})) && amid(p.y, vec2(${span(LANDING_Y - 0.07, LANDING_Y + 0.01)})) && abs(p.x) < 31.;
  bool inner = amid(p.z, vec2(${span(-1.55, 0.05)})) && amid(p.y, vec2(${span(LANDING_Y + 0.01, MAIN_FLOOR_Y + 0.01)})) && abs(p.x) < 24.;
  bool tread = vBuildingNormal.y > .5;
  float row = p.z < 3.5 ? 0. : floor((${f(LANDING_Y)} - p.y) / ${f(RISER)} + (tread ? .5 : .02));
  // Where the row starts, out from the landing's edge, and how deep it is.
  float later = ${landingsAbove};
  float start = (row - 1. - later) * ${f(TREAD_DEPTH)} + later * ${f(LANDING_DEPTH)};
  float across = (outward - start) / (${rowIsLanding} ? ${f(LANDING_DEPTH)} : ${f(TREAD_DEPTH)});
  // Past the corner line the rows run along the other side; the top landing has no sides.
  bool side = past.y > past.x && row > .5;
  float along = (tread ? side : axis.x > .5) ? p.z : p.x;
  // Slabs about 1.9 m long, each row's joints where they fell; the top landing is paved in half bond.
  bool paved = tread && row < .5;
  vec2 lay = paved ? vec2(p.x / 1.5 + fract(.5 * floor(p.z / .92)), p.z / .92) : vec2(along / 1.9 + stoneSeed(vec2(row, 3.)), .5);
  vec2 cover = jointCover(lay, paved ? vec2(1.5, .92) : vec2(1.9, 1e3), vec2(pitch), .0035);
  float seam = max(cover.x, cover.y) * ramp(.5, .12, pitch);
  float cut = stoneSeed(vec2(floor(lay.x), row * 7. + floor(lay.y) + (side ? 53. : 0.))) - .5;
  float patches = texture(finishGrain, vec2(p.x + .4 * p.z, p.z - 1.7 * p.y) * .067).r - .5;
  float run = strands(along * 1.7 + 2.9 * row, p.y);
  // Feet polish the nosing pale; dirt stays in the corner behind it and runs down the riser from the joints.
  bool stepped = tread && !paved;
  float nosing = stepped ? ramp(.86, .97, across) : 0.;
  float corner = stepped ? ramp(.22, 0., across) : 0.;
  // The top two centimetres of each edge are worn pale by shoes, and the foot of each riser is black with what they leave.
  float drop = inner ? mod(p.y - ${f(LANDING_Y)}, ${f((MAIN_FLOOR_Y - LANDING_Y) / 3)}) : row * ${f(RISER)} - ${f(LANDING_Y)} + p.y + ${f(RISER)};
  float upright = -.06 - .2 * run + .25 * ramp(.035, .02, ${f(RISER)} - drop) - .3 * ramp(.05, 0., drop);
  float worn = 1. + .17 * cut + .5 * patches + .1 * nosing - .2 * corner - .5 * seam + (tread ? 0. : upright);
  // The course the podium stands on is of the same stone, cleaner than the steps that people wear.
  bool foot = p.z < 3.9 && p.y < .6 && abs(p.x) > 22.7;
  if (foot) diffuseColor.rgb *= vec3(.58, .6, .625) * (1. + .5 * patches - .16 * run - .5 * jointCover(vec2(along / 1.9, .5), vec2(1.9, 1e3), vec2(pitch), .004).x);
  else if (flight || paving || inner) {
    diffuseColor.rgb *= worn * (tread && inner ? vec3(.86, .88, .915) : vec3(.49, .503, .522));
    polish = .05 * corner - .08 * nosing + .1 * seam;
  }
`;
