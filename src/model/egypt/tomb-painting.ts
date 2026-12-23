/**
 * Flat works of the Egyptian galleries whose records come without colour samples, drawn by the galleries' canvas (src/model/galleries/material.ts), where a
 * blue just under 1 marks them. What one sees is a drawing of the kind of thing each is, on the record's own mean colour:
 * - The Museum's painted facsimiles of tomb paintings, framed in galleries 103, 132 and 135: men and women with raised hands before a god under columns of
 *   signs, a papyrus thicket, geese, a patterned ceiling, or the circles of an astronomical one, inside the painters' border of coloured blocks. Each is drawn
 *   with a narrow frame of its own.
 * - Stelae and reliefs: rows of signs over figures at an offering table, cut in the stone with a breath of paint left; the chapel of Raemkai, in registers;
 *   the Metternich Stela, with its small gods and spells; and a sculptor's model of a lion's head.
 * - Letters and accounts on papyrus, under glass: a torn leaf with close lines of ink.
 * - Square coffins and sarcophagi: a lid's joint, bands of signs along and down the sides, and the pair of eyes that looks out near the head.
 */
import type { InstanceColour } from '../../build/types.js';
import type { PlaceholderEntry } from '../collection/types.js';

/** What a sheet shows, in the order of the shader's numbers; the first six are the facsimiles'. Then the kinds of chest, and those of relief: spells with a number of their own are a papyrus. */
export const SHEET = { gods: 4, figures: 5, relief: 6, chest: 7, wood: 0, slabs: 1, cut: 2, model: 3, stela: 0, spells: 1, registers: 2, lion: 3 } as const;
/** How far a facsimile's sheet goes on beyond the painting on each side, for its margin and its frame. */
export const FRAMED = 0.02;
/** Which picture a facsimile's record names; the first that fits. */
const SCENES: readonly RegExp[] = [/geese/i, /astronom/i, /ceiling|decoration/i, /green room|papyrus|marsh|fishing|netting|birds/i, /osiris|anubis|gods?\b|deit|horus|hathor|amun|mentu|sun/i];
export const isFacsimile = ({ objectName }: PlaceholderEntry): boolean => /^facsimile\b/i.test(objectName);

/** The colour's three bytes, which scene, its kind (0 to 3) and a number of its own (0 to 7). */
export function sheet(colour: string, scene: number, kind: number, own: number): InstanceColour {
  const rgb = Number.parseInt(colour.slice(1), 16);
  return [(rgb >>> 8) / 65536, ((rgb & 255) * 256 + scene * 32 + kind * 8 + (own % 8)) / 65536, 0.99];
}

export function facsimileColour({ colour, title, objectName, id }: PlaceholderEntry): InstanceColour {
  const found = SCENES.findIndex((words) => words.test(title) || words.test(objectName));
  return sheet(colour, found < 0 ? SHEET.figures : found, (id >> 3) % 4, id);
}

/** Strokes, dice and the painters' four colours, and columns of signs between thin rules, each sign a few strokes thrown by dice. */
export const strokes = /* glsl */ `
  float tpLimb(vec2 p, vec2 a, vec2 b, float r) {
    vec2 d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)) - r;
  }
  float tpDice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float tpNoise(vec2 p) {
    vec2 i = floor(p), f = p - i;
    f = f * f * (3. - 2. * f);
    return mix(mix(tpDice(i), tpDice(i + vec2(1., 0.)), f.x), mix(tpDice(i + vec2(0., 1.)), tpDice(i + 1.), f.x), f.y);
  }
  float tpInk(float d, float soft) { return 1. - smoothstep(-soft, soft, d); }
  vec3 tpHue(float k) { return k < .25 ? vec3(.055, .13, .21) : k < .5 ? vec3(.5, .29, .07) : k < .75 ? vec3(.3, .055, .025) : vec3(.07, .16, .075); }
  float tpSign(vec2 c, float k, float m) {
    float d = tpLimb(c, vec2(-.28 + .4 * k, -.26 + .3 * m), vec2(.26 - .3 * m, .28 - .4 * k), .05);
    if (k < .28) d = min(abs(length(c - vec2(0., .06)) - .17) - .05, tpLimb(c, vec2(-.2, -.3), vec2(.2, -.3), .035));
    else if (k < .5) d = min(d, min(tpLimb(c, vec2(-.3, -.27), vec2(.3, -.27), .045), length(c - vec2(.18, .2)) - .09));
    else if (k < .72) d = min(tpLimb(c, vec2(-.05, -.3), vec2(-.05, .12), .05), tpLimb(c, vec2(-.05, .1), vec2(.2, .28), .07));
    return d;
  }
  vec3 tpSigns(vec3 paper, vec2 at, float wide, float soft) {
    vec2 q = at / vec2(wide, wide * .92);
    vec2 id = floor(q);
    float m = tpDice(id + 7.7);
    paper = mix(paper, tpHue(m) * .7, tpInk(tpSign(q - id - .5, tpDice(id), m), soft / wide));
    float rule = abs(abs(fract(q.x) - .5) - .5) * wide - .0012;
    return mix(paper, vec3(.1, .09, .09), .8 * tpInk(rule, soft));
  }
`;

/**
 * `tombPainting` gives a drawn work's colour at `p` in the unit box of its `whole` metres, on the face that looks along `n`; `fine` is how far `p` moves
 * from one pixel to the next. Figures are drawn in shares of their own height. What is cut in stone leaves in `carved` its place on the face, its height
 * there and how much that shows, for `tpRelief`, which shades it from the change between pixels. The compiler writes out every use of a function in full,
 * and both ways of a branch that asks for such a change: so signs and figures are drawn in one place each, and changes are asked for outside, or the page
 * would wait seconds for this shader.
 */
export const tombPainting = /* glsl */ `
  ${strokes}
  float tpHump(vec2 p, vec2 at, vec2 r) {
    p = (p - at) / r;
    return exp(-dot(p, p));
  }
  /** A lion's head modelled full face in plaster (Met 591138): how high it stands at "p", in shares of its height from its middle. */
  float tpLion(vec2 p) {
    p.x = abs(p.x);
    float h = .5 * smoothstep(1., .45, length((p - vec2(0., .1)) / vec2(.36, .36)));
    h = max(h, .5 * smoothstep(1., .35, length((p - vec2(0., -.24)) / vec2(.25, .27))));
    h += .28 * smoothstep(1., .7, length((p - vec2(.3, .34)) / vec2(.115, .12))) * (1. - .75 * smoothstep(1., .1, length((p - vec2(.305, .33)) / vec2(.085, .09))));
    // The broad bridge of the nose down to its square end, the brows, the eyes in their hollows, the two pads of the muzzle and the chin.
    h += .2 * smoothstep(.115, .05, p.x + .1 * p.y) * smoothstep(.36, .12, p.y) * smoothstep(-.135, -.1, p.y);
    h += .1 * tpHump(p, vec2(.17, .2 + .15 * p.x), vec2(.1, .03)) - .2 * tpHump(p, vec2(.155, .115), vec2(.075, .04)) + .13 * tpHump(p, vec2(.16, .112), vec2(.036, .021));
    h += .2 * tpHump(p, vec2(.095, -.215), vec2(.085, .075)) + .13 * tpHump(p, vec2(0., -.43), vec2(.1, .045)) - .1 * tpHump(p, vec2(.045, -.12), vec2(.026, .016));
    // The mouth: down from the nose, then under each pad.
    float mouth = abs(p.y + .3 + .045 * sin(p.x * 15.7)) + max(0., p.x - .19), cleft = p.x + max(0., p.y + .16) + max(0., -.3 - p.y);
    return clamp(h - .1 * exp(-mouth * mouth / .0002) - .07 * exp(-cleft * cleft / .0001), 0., 1.);
  }
  vec3 tpFigure(vec3 paper, vec2 p, float soft, vec3 skin, vec3 cloth, float raised, bool god) {
    const vec3 black = vec3(.018, .014, .012);
    float legs = min(tpLimb(p, vec2(-.01, .45), vec2(-.1, .03), .032), tpLimb(p, vec2(.03, .45), vec2(.11, .03), .032));
    legs = min(legs, min(tpLimb(p, vec2(-.1, .014), vec2(-.02, .014), .014), tpLimb(p, vec2(.11, .014), vec2(.2, .014), .014)));
    float body = min(tpLimb(p, vec2(-.1, .79), vec2(.1, .79), .026), tpLimb(p, vec2(0., .76), vec2(0., .57), .06));
    vec2 hand = mix(vec2(.21, .56), vec2(.24, .88), raised);
    float arms = min(min(tpLimb(p, vec2(-.11, .78), vec2(-.15, .62), .02), tpLimb(p, vec2(-.15, .62), mix(vec2(-.12, .47), vec2(.12, .74), raised * .8), .017)),
      min(tpLimb(p, vec2(.11, .78), vec2(.17, .68), .02), tpLimb(p, vec2(.17, .68), hand, .016)));
    float kilt = god ? max(abs(p.x) - .085 - .05 * (.8 - p.y), abs(p.y - .4) - .39) : max(abs(p.x - .015) - .07 - .26 * (.58 - p.y), abs(p.y - .44) - .14);
    float face = tpLimb(p, vec2(.03, .905), vec2(.048, .93), .04);
    float wig = min(tpLimb(p, vec2(-.008, .945), vec2(.012, .957), .045), tpLimb(p, vec2(-.028, .93), vec2(-.045, .84), .032));
    float crown = god ? tpLimb(p, vec2(-.005, .99), vec2(-.03, 1.13), .036) : 1.;
    paper = mix(paper, skin, tpInk(min(legs, body), soft));
    paper = mix(paper, cloth, tpInk(kilt, soft));
    paper = mix(paper, skin, tpInk(min(arms, face), soft));
    paper = mix(paper, tpHue(.1), tpInk(tpLimb(p, vec2(-.05, .81), vec2(.055, .81), .017), soft));
    paper = mix(paper, god ? vec3(.62, .55, .42) : black, tpInk(min(wig, crown), soft));
    return mix(paper, black, tpInk(length(p - vec2(.056, .937)) - .007, soft));
  }
  vec3 tombPainting(vec3 p, vec3 n, vec3 whole, vec2 packed, vec3 fine, inout vec4 carved) {
    packed = round(packed * 65536.);
    float low = mod(packed.y, 256.), own = mod(low, 32.), kind = floor(own / 8.);
    int scene = int(low / 32. + .01);
    vec3 mean = pow(vec3(floor(packed.x / 256.), mod(packed.x, 256.), floor(packed.y / 256.)) / 255., vec3(2.2));
    bool cut = scene > 5, chest = scene == 7, spells = scene == 6 && kind == 1., leaf = spells && own > 8.5, registers = scene == 6 && kind == 2., lion = scene == 6 && kind == 3.;
    // The face: 0 the front, the back or an end, 1 a side, 2 the top.
    int face = abs(n.y) > .5 ? 2 : abs(n.x) > .5 ? 1 : 0;
    vec2 size = face == 2 ? whole.xz : face == 1 ? whole.zy : whole.xy;
    vec2 at = (face == 2 ? p.xz + .5 : vec2((face == 1 ? p.z : p.x) + .5, p.y)) * size, spot = at;
    vec2 pixel = (face == 2 ? fine.xz : face == 1 ? fine.zy : fine.xy) * size;
    float soft = max(leaf ? .0004 : cut && !(chest && face > 0) ? .0018 : .0007, .5 * (pixel.x + pixel.y));
    // The mean takes in the dark of the figures; the ground itself is lighter. A papyrus shows the crossed fibres of its two layers.
    vec3 ground = cut ? mean * 1.1 : mix(mean, vec3(.62, .56, .45), .3) * 1.12;
    float blotch = tpNoise(leaf ? at * vec2(9., 500.) : at * 9. + own), grain = tpNoise(leaf ? at * vec2(420., 7.) : at * 41.), wear = tpNoise(leaf ? at * 27. + own : at * 65.);
    vec3 stone = ground * (.86 + .2 * blotch + .1 * grain);
    if (n.z < .5 && !chest && !(registers && face == 1)) return cut ? stone : vec3(.09, .075, .06);
    if (lion) {
      // Lit from above and a little to the left, by the height a hair's breadth away.
      vec2 q = (at - .5 * size) / size.y;
      float high = tpLion(q), falls = (tpLion(q + vec2(.0024, .0055)) - high) / .006;
      return stone * (1. - clamp(.13 * falls, -.4, .55)) * mix(.62, 1., smoothstep(0., .45, high));
    }
    if (registers) {
      // Registers of about half a metre, one over the other.
      float tier = size.y / max(1., round(size.y / .44));
      own += 5. * floor(at.y / tier);
      at.y = mod(at.y, tier);
      size.y = tier;
    }
    vec3 paper = stone;
    float u = min(size.x, size.y), margin = cut ? 0. : .03, band = clamp(.052 * u, .014, .05) * (cut ? .4 : 1.);
    vec2 edge = min(at, size - at), field = at - margin - band * vec2(1., .9), room = size - 2. * (margin + band);
    float rim = min(edge.x, edge.y), inX = min(field.x, room.x - field.x), wordy = .3 * room.y, tall = room.y - wordy - .03;
    // Signs are written at "book" where "cell", their width, is set; a figure stands where "stand" says, and between two of them offerings lie at "heap".
    vec2 stand = vec2(9.), heap = vec2(9.), book = field;
    float cell = 0., raised = 0.;
    vec3 skin = vec3(0.), cloth = vec3(.2);
    bool god = false;
    // A chest's lid, the band of signs under it, and where the four columns on a wooden one's side stand.
    float lid = .85 * size.y, frieze = clamp(.12 * size.y, .03, .1), foot = lid - .045 - frieze, column = (fract(at.x / size.x * 4. + .5) - .5) * size.x * .25;
    if (chest) {
      if (kind > 2.5) {
        // A mastaba in small: courses of blocks, and a dark door in the front.
        vec2 q = at / vec2(.075, .034);
        q.x += .5 * mod(floor(q.y), 2.);
        vec2 d = (.5 - abs(fract(q) - .5)) * vec2(.075, .034);
        if (face < 2) paper *= (.88 + .2 * tpDice(floor(q))) * (1. - .45 * tpInk(min(d.x, d.y) - .0012, soft)) * (face == 0 && abs(at.x - .5 * size.x) < .035 && at.y < .5 * size.y ? .2 : 1.);
      } else if (face == 2) {
        book = vec2(at.x - .5 * size.x + .05, at.y);
        cell = abs(book.x - .05) < .05 ? .1 : 0.;
      } else if (at.y > foot) {
        book = vec2(at.y - foot, at.x);
        cell = book.x < frieze ? frieze : 0.;
      } else if (kind > 1.5) {
        book = at;
        cell = at.y > .22 * size.y ? .062 : 0.;
      } else if (kind < .5) {
        book = vec2(column + .035, at.y);
        cell = abs(column) < .035 ? .07 : 0.;
      }
    } else if (spells) {
      // Half of the Metternich Stela is spells, half rows of small gods.
      book = at;
      if (leaf) paper = mix(mean, vec3(.44, .32, .18), .5) * (.86 + .14 * blotch + .14 * grain);
      else paper = vec3(1.);
      cell = leaf ? .0085 : size.y < .3 || at.y < .5 * size.y ? .013 : 0.;
      vec2 q = at / vec2(.027, .05), id = floor(q);
      if (cell == 0.) {
        stand = (q - id - vec2(.5, 0.)) * vec2(.6, 1.1111);
        tall = .045;
        raised = step(.5, tpDice(id));
        god = tpDice(id + 3.) > .6;
      }
    } else if (scene == 0) {
      // Geese walking in file, three facing three.
      float count = max(2., floor(size.x / (size.y * 1.05)));
      float i = floor(at.x / size.x * count);
      vec2 b = vec2((at.x / size.x * count - i - .5) * size.x / count, at.y) / size.y;
      b.x *= i < count * .5 ? -1. : 1.;
      float d = min(length((b - vec2(-.05, .46)) / vec2(1., .55)) - .27, tpLimb(b, vec2(.15, .52), vec2(.27, .76), .055));
      vec3 bird = mix(vec3(.4, .33, .24), vec3(.13, .1, .08), smoothstep(.0, .3, sin(b.x * 60. + b.y * 25.) * .5 + tpDice(vec2(i, own)) - .3));
      paper = mix(paper, bird, tpInk(d, soft / size.y));
      paper = mix(paper, vec3(.3, .09, .04), tpInk(min(tpLimb(b, vec2(-.06, .2), vec2(-.03, .06), .014), tpLimb(b, vec2(.04, .2), vec2(.09, .06), .014)), soft / size.y));
      paper = mix(paper, vec3(.05, .04, .035), tpInk(min(tpLimb(b, vec2(.27, .78), vec2(.36, .75), .035), tpLimb(b, vec2(-.3, .5), vec2(-.4, .44), .03)), soft / size.y));
      paper = mix(paper, tpHue(.8), .6 * step(at.y, .08 * size.y));
    } else if (scene == 1) {
      // The months as spoked circles, in rows between files of small gods.
      float month = room.x / 4.;
      vec2 c = (fract(field / month) - .5) * month;
      float r = length(c), d = min(abs(r - .4 * month) - .003, abs(r - .1 * month) - .002);
      d = min(d, max(abs(sin(atan(c.y, c.x) * 12.)) * r / 12. - .0012, max(r - .4 * month, .1 * month - r)));
      if (field.y > room.y * .62 || field.y < month * .15) cell = .035;
      else paper = mix(paper, vec3(.13, .07, .05), tpInk(d, soft));
    } else if (scene == 2) {
      // A ceiling's pattern: lozenges of zigzags with a rosette in each.
      vec2 c = abs(fract(field / .13) - .5);
      float d = c.x + c.y;
      paper = mix(paper, tpHue(fract(floor(d * 6.) * .27 + .1)), .82 * step(.12, d));
      paper = mix(paper, vec3(.6, .53, .4), tpInk(abs(fract(d * 6.) - .5) - .07, .1));
      paper = mix(paper, tpHue(.6), tpInk(length(c) - .1 - .02 * cos(8. * atan(c.y, c.x)), .02));
    } else {
      if (scene == 3) {
        // Papyrus standing close over water, birds above it.
        float stem = .035 * u;
        float i = floor(field.x / stem);
        vec2 q = vec2(field.x - (i + .5) * stem, field.y - room.y * (.5 + .28 * tpDice(vec2(i, own))));
        paper = mix(paper, vec3(.1, .17, .06), .85 * tpInk(max(abs(q.x) - .08 * stem, q.y), soft));
        paper = mix(paper, vec3(.16, .24, .08), tpInk(max(length(q) - stem * .95, -q.y - .1 * stem), soft));
        paper = mix(paper, tpHue(.1) * (1. + .5 * sin(field.y * 420. + 2. * sin(field.x * 160.))), .9 * step(field.y, .11 * room.y));
        vec2 b = field / (.16 * u), id = floor(b), bird = b - id - .5;
        if (field.y > room.y * .7 && tpDice(id) > .35) paper = mix(paper, tpHue(tpDice(id + 3.)), tpInk(min(length(bird / vec2(1., .5)) - .2, tpLimb(bird, vec2(0.), vec2(-.2, .3), .06)), .05));
        wordy = 0.;
        tall = .8 * (room.y - .03);
      }
      if (field.y > room.y - wordy) {
        cell = inX > 0. ? clamp(.06 * u, .03, .06) : 0.;
        if (cut) book = vec2(field.y - room.y, field.x);
      } else if (inX > 0. && field.y > 0.) {
        float count = max(1., floor(floor(room.x / (tall * .5)) * (scene == 3 ? .4 : 1.)));
        float w = room.x / count, i = floor(field.x / w), k = tpDice(vec2(i, own));
        stand = vec2(field.x - (i + .5) * w, field.y - .012) / tall;
        god = scene == 4 && i > count - 1.5;
        if (i >= count * .5 && (scene != 4 || god) && own < 32.) stand.x = -stand.x;
        skin = god ? vec3(.06, .14, .1) : k > .6 ? vec3(.5, .3, .11) : vec3(.27, .075, .035);
        cloth = cut ? stone * .55 : vec3(.66, .62, .52);
        raised = step(.35, tpDice(vec2(i, own + 5.)));
        if (field.x > .5 * w && field.x < room.x - .5 * w) heap = vec2(field.x - floor(field.x / w + .5) * w, field.y) / tall;
      }
    }

    vec2 q = book / vec2(cell > 0. ? cell : 1., leaf ? .0125 : cell > 0. ? .92 * cell : 1.), id = floor(q);
    if (cell > 0.) {
      float hue = tpDice(id + 7.7), d = tpSign(q - id - .5, tpDice(leaf ? id + own : id), hue);
      if (leaf) {
        // A scribe's close lines, in blocks a hand and a half wide, a word in red here and there; from afar they run together.
        float page = floor(at.x / .17), along = at.x - .17 * page, far = soft / .0125;
        float written = step(.012, along) * step(along, .158 - .035 * tpDice(vec2(id.y, page + own))) * step(.026, edge.y) * step(.1, tpDice(vec2(page, id.y + own)));
        vec3 ink = tpDice(vec2(id.y + own, floor(id.x / 5.))) > .94 ? vec3(.3, .05, .03) : vec3(.028, .022, .018);
        paper = mix(paper, ink, .88 * written * tpInk(d, far) * mix(1., .3, smoothstep(.08, .5, far)));
      } else {
        paper = mix(paper, tpHue(hue) * .7, tpInk(d, soft / cell));
        paper = mix(paper, vec3(.1, .09, .09), .8 * tpInk(abs(abs(q.x - id.x - .5) - .5) * cell - .0012, soft));
      }
    }
    if (stand.x < 5.) paper = tpFigure(paper, stand, soft / tall, skin, cloth, raised, god);
    if (heap.x < 5.) {
      // Offerings on a stand between two figures.
      paper = mix(paper, vec3(.25, .1, .05), tpInk(min(tpLimb(heap, vec2(0., .04), vec2(0., .28), .014), tpLimb(heap, vec2(-.07, .3), vec2(.07, .3), .012)), soft / tall));
      paper = mix(paper, tpHue(tpDice(floor(heap * 28.) + own)), tpInk(max(abs(heap.x) - .065, abs(heap.y - .36) - .045), soft / tall));
    }

    if (chest) {
      if (kind > 2.5) return paper;
      if (face == 2) paper *= kind > .5 ? 1. - .6 * tpInk(abs(at.y - .45 * size.y) - .003, soft) : 1.;
      else {
        vec2 e = at - vec2(.125 * size.x, .56 * size.y);
        e.x = abs(e.x) - .075;
        if (kind < .5 && face == 1 && at.y < foot && abs(e.x) < .075 && abs(e.y) < .07) {
          // The pair of eyes that looks out near the head.
          float eye = min(min(abs(length(e / vec2(.056, .026)) - 1.) * .026 - .004, length(e) - .016), tpLimb(e, vec2(-.05, .045), vec2(.05, .042), .005));
          paper = mix(vec3(.55, .5, .4), vec3(.02, .018, .016), tpInk(eye, soft));
        }
        if (kind > .5 && kind < 1.5) paper *= 1. - .7 * tpInk(abs(at.x - .54 * size.x) - .0025, soft) * step(at.y, lid);
        paper *= 1. - .75 * tpInk(abs(at.y - lid) - .003, soft);
        float border = min(edge.x, at.y);
        if (kind < .5 && border < .036) paper = mix(tpHue(floor(border / .012) * .3), stone, .25);
      }
      if (kind < .5) return paper;
    } else if (leaf) {
      // The torn leaf lies on a pale mount in a thin dark frame.
      float torn = rim - .013 - .015 * wear - .005 * grain;
      vec3 mount = vec3(.56, .51, .42) * (1. - .3 * smoothstep(-.006, 0., torn));
      return rim < .007 ? vec3(.05, .038, .03) : mix(mount, paper, smoothstep(-soft, soft, torn));
    } else if (spells) {
      // The Metternich Stela (Met 546037), greywacke whose cut lines show pale; and in a niche Horus the Child on two crocodiles, between others.
      paper = stone * (1.9 - .9 * paper.g);
      vec2 b = (at - vec2(.5, .6) * size) / (.26 * size.y);
      b.x = abs(b.x);
      if (size.y > .3 && b.y > 0. && b.y < 1. && b.x < .66) {
        float d = min(min(tpLimb(b, vec2(.05, .2), vec2(.05, .45), .04), tpLimb(b, vec2(0., .5), vec2(0., .7), .075)), min(tpLimb(b, vec2(.07, .72), vec2(.24, .5), .025), length(b - vec2(0., .84)) - .075));
        d = min(d, min(tpLimb(b, vec2(0., .11), vec2(.3, .11), .045), min(tpLimb(b, vec2(.27, .2), vec2(.27, .62), .014), tpLimb(b, vec2(.5, .1), vec2(.5, .72), .055))));
        paper = mix(stone * .42, stone * 1.35, tpInk(d, soft / (.26 * size.y))) * mix(1., .5, smoothstep(.9, 1., b.y));
      }
      return paper;
    } else if (scene > 2) paper = mix(paper, vec3(.05, .04, .035), tpInk(abs(field.y) - .0016, soft));

    if (cut) {
      // Cut in stone: raised by a few millimetres on a stela or a wall, sunk in a sarcophagus, with a share of the paint left.
      if (!chest) paper = mix(paper, stone * .4, tpInk(abs(rim - .7 * band) - .0012, soft));
      float high = 1. - clamp(dot(paper, vec3(.3, .6, .1)) / max(.001, dot(stone, vec3(.3, .6, .1))), 0., 1.);
      carved = vec4(spot, high, chest ? -.0032 : .0032);
      return mix(stone, paper, chest ? .1 : kind < 1. ? .16 : .05) * mix(1., chest ? .72 : .9, high);
    }
    // The painters' border of blocks up the sides and along the top, stripes along the foot, and the sheet's own pale margin.
    float top = size.y - at.y, outer = min(edge.x, top);
    if (scene == 0) band = 0.;
    else if (outer < margin + band) {
      float k = (edge.x < top ? at.y : at.x) / (band * 1.7);
      paper = tpHue(fract(floor(k) * .25)) * (.85 + .3 * wear);
      paper = mix(paper, vec3(.6, .55, .45), tpInk((.5 - abs(fract(k) - .5)) * band * 1.7 - .0024, soft));
      paper = mix(paper, vec3(.03, .025, .02), tpInk(abs(outer - margin - band) - .0013, soft));
    } else if (at.y < margin + band * .9) paper = tpHue(at.y < margin + band * .45 ? .6 : .3);
    paper = mix(vec3(.6, .55, .45), paper, step(margin, rim));
    // A narrow frame of dark wood, which shades the top of the sheet behind it.
    return rim < .015 ? vec3(.11, .068, .04) * (.75 + .5 * wear) : paper * (1. - .45 * exp(-(top - .015) * 60.));
  }
  /** The light on what is carved: its edges toward the lamps, above and a little to the left, catch it, and the others lie in shade. */
  float tpRelief(vec4 carved) {
    vec3 ax = dFdx(carved.xyz), ay = dFdy(carved.xyz);
    float across = ax.x * ay.y - ax.y * ay.x;
    vec2 slope = vec2(ax.z * ay.y - ay.z * ax.y, ay.z * ax.x - ax.z * ay.x) / (abs(across) < 1e-12 ? 1e-12 : across);
    return 1. + clamp(-dot(slope, vec2(.4, .92)) * carved.w, -.62, .5);
  }
`;
