/**
 * The front's finest carving, drawn by the stone finish as the soot in its cuts (./finish-weather.ts): the runs of beads and leaves round the great arches, the
 * portraits and the breaks of the entablature, and the ribs, fingers and drilled holes of the capitals' and the brackets' acanthus. The mouldings and the leaves
 * themselves are carved; the cuts in them are one to three fingers wide, so from the steps their dirt is what shows of them. Drawn, they stay sharp near by and
 * fade evenly to their own mean far off, where cut in the stone they would flicker.
 * Only stone that its maker marked bears them (src/model/hunt/carve.ts): a run is found by its place on the building, a leaf's cuts by the leaf's own measures.
 * The frontal views (exterior-images.md #1 and #2) show the narrow lines of the inner ring. The landing and steps (exterior-images.md #4 and #22)
 * show the brackets' rolled leaves, the coffers and the lions. The telephoto views (exterior-images.md #23, #84 and #85) show the shells, hair, faces,
 * leaf ribs, heart-shaped bands and the beads around a portrait and around the bosses of a crescent.
 */
import { HUNT_BAY } from './frame.js';
import { ARCH_CLEAR_X, ARCH_OUTER_SPAN, ARCH_RUNS, BREAK_FACE_Z, BREAK_HALF, BREAK_RUNS, COLUMN_TOP_Y, PORTRAIT, RING_RUNS } from './hunt/dims.js';

const f = (x: number): string => x.toFixed(4);
const middle = ([from, to]: readonly [number, number]): number => (from + to) / 2;

/** The mark of a drawn run in the uv's second number: it is added to the name of the stone's joints. */
export const RUN_MARK = 0.25;
/** The metres that the two coordinates of a drawn leaf stand for: across, from its middle to a unit; and along, over the whole range of the uv's first number. */
export const LEAF = { across: 0.2, along: 0.7 } as const;
/** What is drawn by its own measures: the capitals' two rows of leaves, the leaves that sheathe their scrolls and those under the brackets, each with how far it climbs from its foot to the shade under its curling tip; the tips that hang over, from the lip up; the brackets' rolls, the fronds about the breasts of the women on the attic, the coffers' rosettes, the capitals' flowers and the knobs in their scrolls; the portraits' hair and faces; the hair that lies in the shade of Athena's helmet, and that of the women on the attic. A sheath's length counts from its tip. */
export const LEAF_KINDS = { lower: 0.4, upper: 0.6, sheath: 0.3, bracket: 0.45, tip: 1, roll: 1, frond: 1, rosette: 1, flower: 1, coil: 1, hair: 1, mane: 1, face: 1, shell: 1, lion: 1, curls: 1, boss: 1 } as const;
export type LeafKind = keyof typeof LEAF_KINDS;
const KINDS = Object.keys(LEAF_KINDS) as LeafKind[];
const [FIRST, SPACE] = [8, 4];
/** The mark of a point on one of them, `across` metres from its middle. How far along it lies goes where other stone holds its soot, as a share of LEAF.along (./hunt/carve.ts `leaf`). */
export const leafMark = (kind: LeafKind, across: number): number => FIRST + SPACE * KINDS.indexOf(kind) + across / LEAF.across;
/** A lock of hair is drawn 4 cm wide whatever its width, and a face with half this width and half this height from the chin to the hairline, its middle this far along. */
export const LOCK = 0.04;
export const FACE = { w: 0.15, h: 0.23, y: LEAF.along / 2 } as const;
/** How far along its drawing the middle of a lion's head lies; it is drawn as large as it is. */
export const LION = { y: LEAF.along / 2 } as const;
/** The shells over the women's heads: each bowl and each bundle of ribs is drawn this wide each side of its middle and this long, whatever its size, the bundles from `ribs` on. */
const SHELL = { half: 0.15, out: 0.3, ribs: 0.38 } as const;
/** Where on the drawing lies the point of a bowl, or of a bundle of ribs, that is `u` from its middle to its edge and the share `t` of the way out to the rim. */
export const shellPlace = (bowl: boolean, u: number, t: number): readonly [across: number, along: number] => [u * SHELL.half, (bowl ? 0 : SHELL.ribs) + t * SHELL.out];
/** Whether the leaf before the shader is of this kind. */
const is = (kind: LeafKind): string => `abs(kind - ${f(KINDS.indexOf(kind))}) < .5`;

/** The corner of a break's leaf moulding, out from the lines that its face and its sides stand on; and the loops of a metre. */
const RUN_OUT = 14 * BREAK_RUNS.pitch - BREAK_HALF;
const LOOPS = 1 / BREAK_RUNS.pitch;
/** Half the way from one of an arch's leaves to the next, at their middle; and a pitch of its beads, and of the portraits' hearts. */
const TONGUE = (ARCH_OUTER_SPAN / 2 + middle(ARCH_RUNS.leaf)) / ARCH_RUNS.turn / 2;
const ARCH_BEAD = (ARCH_OUTER_SPAN / 2 + middle(ARCH_RUNS.bead)) / ARCH_RUNS.turn;
const HEART = (2 * Math.PI * middle(PORTRAIT.ring)) / PORTRAIT.hearts;

/** Used by ./finish-weather.ts after its own `ramp`. In all of them s is half a pixel, in metres. */
export const carvingFunctions = /* glsl */ `
  /** The share of a pixel that a line of half-width w covers whose middle lies d away. */
  float stroke(float d, float w, float s) {
    return clamp((min(abs(d) + s, w) - max(abs(d) - s, -w)) / (2. * s), 0., 1.);
  }

  /** How far x lies from the nearest whole number. */
  float apart(float x) {
    return abs(fract(x + .5) - .5);
  }

  /**
   * The black round a string of beads, at 'at' from the middle of one along the string and across it: a bead's straight half and its radius, then how far off the
   * nearer of a pair of reels stands, and half its width.
   */
  float beaded(vec2 at, vec4 form, float s) {
    return ramp(-s, s, min(length(vec2(max(at.x - form.x, 0.), at.y)) - form.y, abs(at.x - form.z) + .35 * abs(at.y) - form.w));
  }

  /** The string round an arch, at 'at' from the middle of a bead along it and across: pale beads in a dirty groove, and between two of them three black bars, parted by a pair of thin reels. */
  float archBeads(vec2 at, float s) {
    float past = length(vec2(max(at.x - .0145, 0.), at.y)) - .0285;
    float bars = ramp(-s, s, past) * ramp(.022, .044, at.x) * (1. - .7 * stroke(at.x - .0655, .0055, s));
    float groove = .1 + .36 * ramp(-.007, .002, past);
    return max(mix(groove, .3, ramp(.006, .02, s)) * ramp(.038 + s, .038 - s, at.y), .97 * mix(bars, .5, ramp(.035, .06, s)) * ramp(.031 + s, .031 - s, at.y));
  }

  /**
   * The leaves under an arch's outer fillet, h over their blunt tips: t is a whole number at each one looped at its head, and halfway between at each split one. They
   * widen upward until they touch; the hollows between are black at the top and run out on the flat below. Over them a dark valley goes round, and out of it rise the
   * pale heads.
   */
  float tongues(float t, float h, float s) {
    bool looped = apart(t) < .25;
    float x = (looped ? apart(t) : apart(t + .5)) * ${f(2 * TONGUE)};
    // A tongue swells down its middle, so that its flanks lie in the dirt that fills the gap beside it.
    float d = x - .017 - 3.6 * max(h, 0.) * max(h, 0.);
    float cut = max(.92 * ramp(-s, s, d) * ramp(-.02, .05, h), .5 * ramp(-.011, .001, d) * ramp(-.004, .006, h)) * ramp(.118, .085, h);
    // Their stems go on through the valley, up to the heads.
    cut = max(cut, (.34 + .4 * ramp(.002, .026, x)) * ramp(.045, .085, h) * ramp(.126, .106, h));
    cut = max(cut, h < .108 ? 0. : max(.6 * stroke(x - ${f(TONGUE)}, .003, s), looped ? .85 * stroke(length(vec2(x, h - .117)) - .0175, .005, s) : .75 * stroke(x, .0045, s)));
    // The shade under each tip, and what all of them throw on the band below.
    cut = max(cut, .7 * ramp(.021, .013, x) * ramp(-.013, -.002, h) * ramp(.003, -.001, h));
    cut = max(cut, .3 * ramp(-.05, 0., h) * step(h, 0.));
    return mix(cut, .42, ramp(.4, .7, s * ${f(1 / TONGUE)}));
  }

  /**
   * The hearts round a portrait, h out from their points: each a pale ribbon about a swelling leaf, whose ends curl in at the head over a black hollow at each side;
   * between each two a dart, its head toward the middle.
   */
  float hearts(float t, float h, float s) {
    float x = apart(t) * ${f(HEART)};
    float up = (h - .09) * 21.;
    float d = x - .076 * (h < .09 ? pow(max(h, 0.) * 11.11, .6) : sqrt(max(0., 1. - up * up)));
    float dart = ${f(HEART / 2)} - x - (h < .03 ? .6 * max(h, 0.) + .003 : mix(.021, .006, ramp(.03, .045, h)));
    float within = min(stroke(d + .0255, .008, s) * ramp(.035, .085, h), ramp(-s, s, length(vec2(x - .027, h - .122)) - .014));
    return mix(max(.8 * min(ramp(-s, s, d), ramp(-s, s, dart)) * ramp(0., .014, h), .75 * within), .3, ramp(.12, .3, s * ${f(1 / HEART)}));
  }

  /** The beads round a portrait, at p from its middle: rain washes each from above, and leaves the soot under it and on the field below. */
  float portraitBeads(vec2 p, float s) {
    float turn = floor(atan(p.x, p.y) * ${f(PORTRAIT.beads / (2 * Math.PI))} + .5) * ${f((2 * Math.PI) / PORTRAIT.beads)};
    p -= ${f(PORTRAIT.string)} * vec2(sin(turn), cos(turn));
    float r = length(p), low = ramp(.012, -.028, p.y);
    return mix(max((.34 + .56 * low) * ramp(s, -s, r - .031), .6 * low * ramp(.05, .03, r)), .36, ramp(.012, .025, s));
  }

  /** The two runs cut round each break of the entablature: t counts their loops, a dart and a bead at each whole number, and y is the height over the capitals. */
  float breakRuns(float t, float y, float s) {
    float a = apart(t + .5);
    if (y < ${f(BREAK_RUNS.bead[1] + 0.004)}) {
      // The black round the beads reaches down the band that they shade.
      float round = beaded(vec2((.5 - a) * ${f(BREAK_RUNS.pitch)}, y - ${f(middle(BREAK_RUNS.bead))}), vec4(.024, .034, .081, .0125), s);
      return .9 * mix(round, .66, ramp(.02, .05, s)) * ramp(${f(BREAK_RUNS.bead[0] - 0.045)}, ${f(BREAK_RUNS.bead[0] - 0.02)}, y);
    }
    // Under the cap a double ribbon rises round each loop, and swings out below to meet its neighbour in one stem. Heights are in loops, like widths.
    float w = (y - ${f(BREAK_RUNS.leaf[0])}) * ${f(LOOPS)};
    float swing = 1. - smoothstep(.26, .66, w);
    vec2 edge = vec2(mix(.115, .385, swing), .29 + .3 * swing);
    float r = w > .741 ? length(vec2(a, 1.57 * (w - .741))) : a;
    float within = edge.x - r, past = r - edge.y;
    float soft = max(.012, ${f(LOOPS)} * s);
    // Both hollows are deepest beside the ribbon: the leaf within the loop fades to its foot, the fan between two loops is fluted.
    float cut = ramp(-soft, soft, within) * (.36 + .56 * exp(-7. * max(within, 0.))) * ramp(-.55, .4, w);
    // The leaf in it has a pale round head and a rib.
    cut *= 1. - .75 * max(ramp(.08, .05, r) * ramp(.52, .64, w), .6 * stroke(a, .014, soft));
    cut = max(cut, ramp(-soft, soft, past) * (.48 + .42 * exp(-9. * max(past, 0.)) + .15 * stroke(apart((.5 - a) * 12. + .5), .16, 12. * soft)));
    cut = max(cut, .75 * stroke(r - .5 * (edge.x + min(edge.y, .5)), .01, soft));
    cut = max(cut, .3 * ramp(.3, .5, w) * ramp(.85, .6, w));
    return mix(cut, .48, ramp(.15, .4, soft));
  }

  /** A line of half-width w cut under the edge of a band that stands out over the next: past it, where d is less than nothing, lies the band's soft shade. */
  float underLine(float d, float w, float s) {
    return max(.95 * stroke(d, w, s), .3 * ramp(-.035, 0., d) * ramp(s, -s, d));
  }

  /** The soot in the runs at p, on stone marked as bearing one: 'spoke' leads to it from the middle of its arch's springing. */
  float runCuts(vec3 p, vec2 spoke, bool alongZ, float s) {
    // Round a break they count from the pair's middle, and along its sides from the corner.
    float off = abs(abs(abs(p.x) - ${f(HUNT_BAY)}) - ${f(HUNT_BAY / 2)});
    float y = p.y - ${f(COLUMN_TOP_Y)};
    if (off < 2.92 && y > 0.) return (y > ${f(BREAK_RUNS.bead[0] - 0.045)} && y < ${f(BREAK_RUNS.bead[1] + 0.002)}) || (y > ${f(BREAK_RUNS.leaf[0] - 0.002)} && y < ${f(BREAK_RUNS.leaf[1] + 0.001)})
      ? breakRuns((alongZ ? ${f(BREAK_FACE_Z + RUN_OUT)} - p.z : off) * ${f(LOOPS)}, y, s) : 0.;
    vec2 round = vec2(abs(spoke.x) - ${f(PORTRAIT.off)}, p.y - ${f(PORTRAIT.y)});
    float r = length(round);
    if (r < 1.) {
      // The crescent of dirt below a bust is about 45 mm across. Under the rim itself the soot lies thickest at the top.
      return r < ${f(PORTRAIT.string - 0.037)} ? .95 * ramp(.585, .64, r) * ramp(-.2, -.42, round.y) : r < ${f(PORTRAIT.ring[0])} ? portraitBeads(round, s)
        : mix(.55, 1., ramp(-.6, .5, round.y)) * max(r > ${f(PORTRAIT.ring[1])} ? 0. : hearts(atan(round.x, round.y) * ${f(PORTRAIT.hearts / (2 * Math.PI))}, r - ${f(PORTRAIT.ring[0])}, s), .95 * stroke(r - ${f(PORTRAIT.ring[1])}, .007, s));
    }
    r = (spoke.y > 0. ? length(spoke) : abs(spoke.x)) - ${f(ARCH_OUTER_SPAN / 2)};
    float t = atan(spoke.x, spoke.y) * ${f(ARCH_RUNS.turn)};
    if (r < -.1) {
      // The inner order's ring, whose lines stop at the head of its plain jambs.
      r += ${f(ARCH_OUTER_SPAN / 2 - ARCH_CLEAR_X)};
      // They lie so close that from afar they add up.
      float lines = .6 * stroke(r - ${f(RING_RUNS.lines[0])}, .005, s) + .95 * stroke(r - ${f(RING_RUNS.lines[1])}, .008, s) + .85 * underLine(r - ${f(RING_RUNS.lines[2])}, .01, s);
      bool jamb = spoke.y < ${f(RING_RUNS.foot)};
      return min(1., (jamb ? .9 : .4) * stroke(r - ${f(RING_RUNS.edge - 0.006)}, .008, s) + (jamb ? 0. : lines));
    }
    float cut = max(max(underLine(r - ${f(ARCH_RUNS.lines[0])}, .0065, s), underLine(r - ${f(ARCH_RUNS.lines[1])}, .007, s)), .95 * stroke(r - ${f(ARCH_RUNS.leaf[1])}, .006, s));
    float string = abs(r - ${f(middle(ARCH_RUNS.bead))});
    if (string < .08) cut = max(cut, archBeads(vec2(apart(t) * ${f(ARCH_BEAD)}, string), s));
    if (r > ${f(ARCH_RUNS.leaf[0] - 0.05)} && r < ${f(ARCH_RUNS.leaf[1])}) cut = max(cut, tongues(t, r - ${f(ARCH_RUNS.leaf[0])}, s));
    return spoke.y > 0. ? cut : 0.;
  }

  /** A coffer seen from below, p from its middle: a frame with a groove round it, the ground in it, and on that a rosette of eight broad rippled petals, parted by drilled holes, round a cup with a ball in it. */
  float cofferCuts(vec2 p, float s) {
    float r = length(p), turn = atan(p.y, p.x) * ${f(4 / Math.PI)}, q = max(abs(p.x), abs(p.y));
    float off = apart(turn) * ${f(Math.PI / 4)} * r, gap = ${f(Math.PI / 8)} * r - off;
    float rim = r - .168 + .013 * ramp(.018, 0., gap) - .004 * cos(turn * ${f(6 * Math.PI)});
    // The frame, and the ground, darkest beside the rosette.
    if (rim > s) return q > .192 ? max(.5, .9 * stroke(q - .232, .0045, s)) : .72 + .23 * ramp(.195, .165, r);
    // The petals are ribbed, and lie close; a dark line runs round the cup, and another round the ball in it.
    float cut = max(max(.85 * stroke(gap, .0025 + .06 * max(0., r - .12), s), ramp(s, -s, length(vec2(gap, .5 * (r - .092))) - .007)), .36 * ramp(.008, .001, abs(off - .22 * r)) * ramp(.165, .12, r));
    cut = max(cut, max(.5 * ramp(-.012, 0., rim), .45 * ramp(.088, .066, r)));
    if (r < .068) cut = max(max(.9 * stroke(r - .062, .0052, s), .9 * stroke(r - .033, .0045, s)), .15 + .3 * ramp(.045, .056, r));
    return .32 + .64 * cut;
  }

  /** A capital's flower, p from its middle: eight broad petals with pale lips, each of three fingers parted by dark grooves, with a drilled eye between each two and a line out from it. */
  float flowerCuts(vec2 p, float s) {
    float r = length(p), turn = atan(p.x, p.y) * ${f(4 / Math.PI)};
    float off = apart(turn) * ${f(Math.PI / 4)} * r, gap = ${f(Math.PI / 8)} * r - off;
    float cut = max(ramp(s, -s, length(vec2(gap, .5 * (r - .12))) - .015), stroke(gap, .0055, s) * step(.12, r));
    cut = max(cut, .95 * stroke(off - .2 * (r - .02), .0042 + .16 * max(0., r - .185), s) * step(.05, r));
    return mix(max(cut, .76 - .42 * ramp(.17, .2, r) + .2 * ramp(.105, .06, r)), .78, ramp(.012, .03, s));
  }

  /** The knob in the middle of a scroll, p from its own middle: a hollow winds in round a bead. Past it lies the channel out of which it stands, darkest under it. */
  float coilCuts(vec2 p, float s) {
    float r = length(p);
    if (r > .068) return .48 + .42 * ramp(.14, .07, length(p + vec2(0., .025)));
    return mix(max(.1, .95 * ramp(-s, s, .042 - r) * ramp(-s, s, length(p - vec2(.012, .009)) - .027)), .35, ramp(.01, .025, s));
  }

  /** Hair, x across its locks and h along them: a soft groove parts each lock from the next, cut deep only here and there, and two finer strands wander in it. */
  float hairCuts(float x, float h, float s) {
    float t = x * ${f(1 / LOCK)}, a = fract(t);
    float d = min(a, 1. - a) * ${f(LOCK)};
    float strand = abs((a - .47) * ${f(LOCK)} + .002 * sin(h * 40. + 2.4 * floor(t))) - .0052;
    float bite = .5 + .5 * sin(h * 23. + 2.1 * floor(t + .5));
    float cut = max(max((.28 + .5 * bite * bite) * stroke(d, .0036, s), .2 * ramp(.014, .003, d)), max(.26 * stroke(strand, .0012, s), .22 * ramp(.5, 1., a)));
    return mix(max(cut, .05), .17, ramp(.01, .025, s));
  }

  /** A face, p from its middle: the shade under the brow, deepest beside the nose, a heavy upper lid and a light lower one about a hollowed eye, nostrils and wings, a fold down to the corner of the lips, and the lips. */
  float faceCuts(vec2 p, float s) {
    p.x = abs(p.x);
    vec2 e = p - vec2(.077, .034);
    float arch = 1. - 500. * e.x * e.x, lid = e.y - .0175 * arch;
    float cut = arch < 0. ? 0. : max(max(.95 * stroke(lid, .0046, s), .4 * stroke(e.y + .0115 * arch, .0022, s)), .5 * ramp(.011, .004, length(e - vec2(-.003, .004))));
    // The brow throws its shade into the socket, over its whole breadth and most beside the nose.
    float under = .083 - 4.6 * (p.x - .082) * (p.x - .082) - p.y;
    cut = max(cut, (.52 + 3. * max(0., .09 - p.x)) * ramp(-.004, .012, under) * ramp(.056, .02, under) * ramp(.018, .036, p.x) * ramp(.144, .112, p.x) * (lid > 0. || arch < 0. ? 1. : .45));
    cut = max(cut, .8 * ramp(.032, .006, length((p - vec2(.043, .046)) * vec2(.8, 1.))));
    cut = max(cut, .34 * ramp(.012, 0., abs(p.x - .03 + .12 * (p.y + .02))) * ramp(-.05, -.02, p.y) * ramp(.05, .02, p.y));
    cut = max(cut, .95 * ramp(s, -s, length((p - vec2(.017, -.0585)) * vec2(.75, 1.4)) - .0065));
    cut = max(cut, .72 * ramp(.045, .028, p.x) * ramp(-.05, -.058, p.y) * ramp(-.084, -.068, p.y));
    cut = max(cut, .4 * stroke(length(p - vec2(.022, -.043)) - .0155, .002, s) * step(.024, p.x));
    cut = max(cut, .3 * ramp(.011, 0., abs(p.x - .043 + .28 * (p.y + .045))) * ramp(-.03, -.055, p.y) * ramp(-.13, -.1, p.y));
    cut = max(cut, .95 * stroke(p.y + .1215 + .0022 * cos(110. * p.x), .0044, s) * ramp(.06, .046, p.x));
    cut = max(cut, .48 * ramp(.038, .012, p.x) * ramp(.014, 0., abs(p.y + .15)));
    // Its sides turn away under the hair.
    float turned = p.y * 4.35 - .15;
    cut = max(cut, .55 * ramp(-.1, 0., p.x * 6.67 - 1. + .3 * turned * turned));
    // Under the jaw it lies in its own shade.
    cut = max(cut, .62 * ramp(0., -.03, p.y + .198 - 3.5 * p.x * p.x));
    // The rain thins soft shades, so they are laid on the stronger.
    return .04 + .96 * pow(cut, .6);
  }

  /** A lion's face, p from the middle of its head: the dark of the sockets under brows that slope down outward, a pale lid and ball in each, a line beside the bridge, the black of the nostrils and the parted lip under them, a fold down each cheek, and the mane's shade round it all. */
  float lionCuts(vec2 p, float s) {
    p.x = abs(p.x);
    // How far under the brow, and how far over the lower lid, which hangs from the brow's two ends; the ball lies between them in the dark.
    float brow = .158 - .34 * max(0., p.x - .055) - p.y, across = (p.x - .062) / .108, lid = .1 * (1. - across * across) - brow;
    float cut = p.x < .046 ? 0. : ramp(-s, s, brow) * ramp(-s, s, lid) * (1. - .5 * ramp(.004, -.004, length((p - vec2(.106, .094 - .3 * (p.x - .106))) * vec2(.45, 1.)) - .014));
    // The lid is pale and casts a shade under its inner half.
    cut = max(cut, .55 * ramp(.034, .014, -lid) * ramp(.013, .017, -lid) * ramp(.145, .09, p.x) * ramp(.046, .056, p.x));
    cut = max(cut, .5 * ramp(.012, 0., abs(p.x - .049 - .12 * max(0., .06 - p.y))) * ramp(-.085, -.05, p.y) * ramp(.09, .05, p.y));
    // The black of the nostrils under the end of the bridge, the shade of the muzzle, and the fold beside it.
    cut = max(cut, .95 * ramp(.06, .053, p.x) * ramp(s, -s, p.y + .088 + .08 * p.x) * ramp(-.13, -.116, p.y - .5 * p.x));
    cut = max(cut, .55 * ramp(-.085, -.13, p.y + .25 * p.x));
    cut = max(cut, .6 * ramp(.011, 0., abs(p.x - .085 + .5 * (p.y + .06))) * ramp(-.135, -.11, p.y) * ramp(.01, -.03, p.y));
    cut = max(cut, max(ramp(.15, .176, p.x - .1 * p.y), ramp(-.152, -.2, p.y)));
    // The first small locks along the forehead's upper edge.
    cut = max(cut, .8 * ramp(.262, .3, p.y + .12 * p.x + .012 * abs(sin(88. * p.x))));
    // It hangs in the same air as the gutter; the rain keeps the bridge palest.
    float worn = mix(.3, .12, ramp(.05, .03, p.x) * ramp(.12, .02, p.y));
    return worn + (1. - worn) * cut;
  }

  /** Hair that is only seen from far below: beside each lock a black groove that opens to a hole here and there, and a finer line along it. */
  float curlCuts(float x, float h, float s) {
    float t = x * ${f(1 / LOCK)}, a = fract(t);
    float d = min(a, 1. - a) * ${f(LOCK)};
    float bite = .5 + .5 * sin(h * 31. + 2.1 * floor(t + .5));
    float cut = max(.97 * stroke(d, .0025 + .0095 * bite * bite, s), .34 * ramp(.017, .004, d));
    return max(max(cut, .4 * stroke((a - .5) * ${f(LOCK)} + .003 * sin(h * 40. + 2.4 * floor(t)), .0014, s)), .07);
  }

  /** A shell's bowl, x from its middle and h out toward the rim: a spoon with a round inner end, brown where its rim overhangs it, inside a dark line and a worn rim. Or three ribs side by side, parted by black grooves, each with a knob at the rim. */
  float shellCuts(float x, float h, float s) {
    x = abs(x);
    float t = (h - (h > ${f((SHELL.out + SHELL.ribs) / 2)} ? ${f(SHELL.ribs)} : 0.)) * ${f(1 / SHELL.out)};
    if (h > ${f((SHELL.out + SHELL.ribs) / 2)}) {
      float cut = max(.97 * stroke(x - .054, .008 + .009 * t, s), .8 * ramp(.13, .148, x)) * ramp(-.05, .2, t);
      return max(max(cut, .7 * stroke((t - .84) * ${f(SHELL.out)}, .006, s)), .3 + .25 * ramp(.75, .95, t));
    }
    float past = (t < .36 ? length(vec2(x, .42 * (.36 - t))) : x) - .127;
    float cut = max(.9 * stroke(past, .007, s), past > 0. ? .1 : .46 + .42 * ramp(.15, .5, t) + .1 * ramp(-.05, 0., past));
    return t > .94 ? .42 : max(cut, .85 * stroke((t - .93) * ${f(SHELL.out)}, .006, s));
  }

  /**
   * The leaf under a bracket, x from its middle and h out from the wall: a stem of three ribs, broad lobes that only short black slots part, with a drop of dark
   * under each beside the stem, and at its end a pale curl with a deep hollow on either side.
   */
  float bracketCuts(vec2 at, float s) {
    if (at.y > .47) {
      float hollow = length((at - vec2(.086, .55)) * vec2(.56, 1.)) - .03;
      float cut = max(ramp(s + .002, -s - .002, hollow), max(.6 * ramp(.016, 0., hollow), .75 * ramp(.52, .48, at.y)));
      cut = max(cut, .5 * stroke(at.x - .022, .0045, s) * ramp(.58, .54, at.y));
      // Its lip is notched.
      cut = max(cut, .7 * stroke(apart(at.x * 26. + .5) * .0385, .0035, s) * ramp(.6, .62, at.y));
      return max(max(cut, .08), ramp(.655, .685, at.y));
    }
    float side = at.x - .064 + .045 * at.y;
    // At a distance a pixel spans several fingers and their gaps. Keep the broad stem and the parting of the lobes,
    // and average the little cuts between them before they can flash in and out as the visitor walks sideways.
    float farLeaf = smoothstep(.007, .025, s);
    float stem = .15 * stroke(side, .012, s);
    if (side < 0.) {
      float rib = max(.6 * stroke(at.x - .019, .003, s), max(.3 * ramp(.012, .002, abs(at.x - .019)), .85 * ramp(-.006, 0., side)));
      return mix(.3 + .7 * rib, .37 + stem + .13 * stroke(at.x - .019, .007, s), farLeaf);
    }
    // One lobe parts from the next every 16.8 cm, along a line that climbs outward; the fingers of each fan out from beside the stem.
    float over = fract((at.y - .6 * side - .04) * 5.952) * .168, under = .168 - over, line = .857 * min(over, under), slot = 1.17 * (side - .062);
    vec2 from = vec2(side + .015, over + .03);
    float cut = max(.4 * ramp(.014, .001, apart(atan(from.x, from.y) * 3.1) * length(from) * .3226) * ramp(.004, .022, under), .45 * ramp(.006, .014, over) * ramp(.045, .014, over));
    cut = max(cut, max(.5 * stroke(line, .0022, s), .35 * ramp(.105, .135, side)));
    cut = max(cut, ramp(s, -s, line - .0095 * sqrt(max(0., 1. - 1500. * slot * slot))) * step(abs(slot), .0258));
    cut = max(cut, ramp(s, -s, length(vec2(side - .014 + .12 * (under - .036), .42 * (under - .036))) - .0078));
    float broad = .395 + stem + .18 * stroke(line, .019, s) + .1 * ramp(.094, .145, side);
    return mix(.3 + .7 * cut, broad, farLeaf);
  }

  /**
   * The cuts in a leaf, marked 'code' with its kind and how far across it a point lies, 'along' from its foot: a smooth midrib between two black lines, a finer rib
   * that leans out from it, and past that the lobes, each a fan of soft fingers, parted by blunt black slots and drilled eyes.
   */
  float leafCuts(float code, float along, vec2 cell) {
    float kind = floor((code - ${f(FIRST - SPACE / 2)}) * ${f(1 / SPACE)});
    float x = (code - ${f(FIRST)} - kind * ${f(SPACE)}) * ${f(LEAF.across)}, h = along * ${f(LEAF.along)};
    if (kind > ${f(KINDS.indexOf('rosette') - 0.5)}) {
      vec2 at = vec2(x, h - ${f(LEAF.along / 2)});
      float size = max(.0015, .6 * max(cell.y * ${f(LEAF.across)}, cell.x * ${f(LEAF.along)}));
      if (${is('shell')}) return shellCuts(x, h, size);
      if (${is('lion')}) return lionCuts(at, size);
      if (${is('curls')}) return curlCuts(x, h, size);
      if (${is('boss')}) {
        // A clean central boss ringed by a dozen small beads, each dark along its foot. From the street only the dark ring remains.
        float r = length(at), arc = atan(at.y, at.x + .00001) * 1.90986;
        float bead = length(vec2(apart(arc) * .052, r - .101));
        float dark = ramp(.06, .08, r) * mix(.89, .08, ramp(.023 + size, .008 - size, bead));
        return mix(max(.08, dark), .16 + .44 * ramp(.05, .09, r), ramp(.007, .022, size));
      }
      if (kind > ${f(KINDS.indexOf('hair') - 0.5)}) return ${is('face')} ? faceCuts(at, size) : hairCuts(x, h, size) * (${is('mane')} ? .55 : 1.) + (${is('mane')} ? .42 : 0.);
      return ${is('rosette')} ? cofferCuts(at, size) : ${is('flower')} ? flowerCuts(at, size) : coilCuts(at, size);
    }
    x = abs(x);
    float s = max(.0015, .6 * cell.y * ${f(LEAF.across)});
    // A roll keeps its own soot between the rim at each end and the clean strap round its middle.
    if (${is('roll')}) return x < .036 ? .3 + .5 * stroke(x, .003, s) : max(max(.95 * ramp(.064, .034, x), .8 * stroke(x - .17, .004, s)), x > .174 ? .25 : along);
    s = max(s, .6 * cell.x * ${f(LEAF.along)});
    if (${is('tip')}) {
      // Black notches part its lobes, 4.6 cm apart at the lip, and run on as fine lines that draw together toward the crest.
      float notch = apart(x / (1. - 2.2 * min(h, .2)) * 21.7 + .5) * .046;
      return max(max(stroke(notch, max(.0022, .0148 - .22 * h), s) * ramp(.15, .05, h), .3 * stroke(.023 - notch, .002, s) * ramp(.012, .03, h)), .06 + .3 * ramp(.1, .17, h));
    }
    if (${is('sheath')} || ${is('frond')}) {
      // A rib between two lines, and lobes nicked into both edges.
      float nick = apart(h * 14.3) * .07;
      float lines = max(.9 * stroke(x - .011, .0024, s), .6 * stroke(x - .029, .002, s) * step(.1, h));
      lines = max(lines, .95 * stroke(nick, max(.0005, (${is('frond')} ? .3 : .5) * (x - .024)), s) * step(.024, x));
      return max(lines, ${is('frond')} ? .05 : .25 + .3 * ramp(.06, .2, h));
    }
    if (${is('bracket')}) return bracketCuts(vec2(x, h), s);
    float up = h / (${is('lower')} ? ${f(LEAF_KINDS.lower)} : ${f(LEAF_KINDS.upper)});
    float rib = .025 + .02 * up * up;
    float side = x - rib - .021 - .05 * up * up;
    float cut = max(.9 * stroke(x - rib, .004, s) + .4 * ramp(.016, .003, abs(x - rib)), max(.75 * stroke(side, .003, s), .35 * ramp(.012, .002, abs(side))));
    if (side > 0.) {
      // One lobe parts from the next every 12.5 cm, along a line that climbs outward. Under it a lobe turns out its pale lip; over it the next one rises out of a hollow.
      float over = fract((h - .65 * side + .03) * 8.) * .125, under = .125 - over;
      // Its fingers fan out from under the rib, soft grooves between them.
      vec2 from = vec2(side + .012, over + .03);
      float lobe = .61 + .35 * ramp(.013, .001, apart(atan(from.x, from.y) * 3.1) * length(from) * .3226) * ramp(.004, .022, under);
      lobe = max(lobe, .94 * ramp(.004, .012, over) * ramp(.056, .02, over));
      lobe *= 1. - .74 * ramp(.014, .003, abs(under - .013));
      // A black slot lies on the line, and beside the rib a drilled eye hangs under it like a drop.
      float line = min(over, under) * .84, slot = abs(side - .07) * 1.19;
      lobe = max(lobe, .55 * stroke(line, .002, s) * ramp(.13, .1, side));
      lobe = max(lobe, ramp(s, -s, line - .0085 * sqrt(max(0., 1. - slot * slot * 770.))) * step(slot, .036));
      lobe = max(lobe, ramp(s, -s, length(vec2(side - .02 + .1 * (under - .03), .3 * (under - .035))) - .0065));
      cut = max(cut, mix(lobe, .7, ramp(.007, .02, s)));
    } else {
      // A rounded rib, lit at its middle and falling into shade at both edges.
      float roll = x < rib ? x / rib : abs(2. * (x - rib) / (.021 + .05 * up * up) - 1.);
      cut = max(cut, .42 * ramp(.36, 1., roll));
    }
    // Dirt gathers toward the tip, which keeps the rain off, and first at the sides, where the leaf draws in to its neck.
    return max(max(cut, .95 * ramp(.58, .88, up) * ramp(-.004, .012, side)), .04 + .06 * up + .85 * ramp(.7, 1., up));
  }
`;
