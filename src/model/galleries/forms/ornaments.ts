/**
 * Forms read from individual Met records in scripts/forms/extra.ts. A repeated motif uses the same section in different materials.
 * As in work.ts these proportions describe the natural form. Its recorded measurements set the final scale.
 */
import { I3, rotX, rotY, rotZ } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, flat } from './brush.js';
import type { Cast, Paint } from './cast.js';
import { board } from './joint.js';
import { painted, paintOf } from './palette.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';

const TAU = 2 * Math.PI;
const GOLD = paintOf('gilt'), INK = painted('#312421'), IVORY = paintOf('ivory'), RUBY = painted('#942636', '#471424', .15);
const sides = [-1, 1] as const;

/** A wire loop or a bead moulding, in the plane of the face. */
export function rim(c: Cast, at: V3, r: number, wire: number, n = 24, tall = 1): void {
  c.put(at, rotX(90), [1, 1, tall], () => {
    c.turn(Array.from({ length: 9 }, (_, i) => [r + wire * Math.cos(i * TAU / 8), wire * Math.sin(i * TAU / 8)] as const), n);
  });
}

export function bead(c: Cast, at: V3, size: number): void {
  c.ball(at, [size, size, size], 7, 5);
}

/** A hoop of thick sheet gold opening into two opposing scrolls. The granulation follows both rims. */
const kundala: Maker = (c, w, told) => {
  c.use(paintsOf(w, told).skin);
  c.put([0, .5, 0], rotZ(w.has('reverse') ? -90 : 90), [1, 1, .512], () => {
    const on = (a: number, r: number, x: number): V3 => [x, r * Math.cos(a), r * Math.sin(a)];
    const point = (i: number): V3 => on(.45 + i * .135, .347, 0);
    const path = Array.from({ length: 41 }, (_, i) => point(i));
    c.bar(path, path.map((_, i) => .105 + .05 * Math.abs(i / 20 - 1) ** 3), 18, { front: [1, 0, 0], flat: 1.12 });
    for (const e of sides) {
      const head = point(e > 0 ? 0 : 40);
      c.ball(head, [.177, .145, .124], 16, 9);
      for (const f of sides) {
        c.put([f * .159, head[1], head[2]], rotY(90), 1, () => { rim(c, [0, 0, 0], .068, .014, 15); });
        bead(c, [f * .168, head[1], head[2]], .042);
      }
      for (let i = 0; i < 24; i += 1) bead(c, on(.68 + i * .214, .437, e * .063), .023);
    }
    for (const a of [1.9, 2.13, 4.1, 4.33]) c.put(on(a, .347, 0), rotX(a * 360 / TAU), 1, () => { rim(c, [0, 0, 0], .11, .014, 16); });
  });
};

/** The centre of the ring stone is pierced. Small figures alternate with the radiating leaves. */
const ringstone: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin).put([0, .5, 0], rotX(90), 1, () => {
    c.turn([[.45, -.13], [.5, -.085], [.5, .072], [.44, .115], [.2, .072], [.12, .09], [.12, -.08], [.16, -.13], [.45, -.13]], 44);
  });
  rim(c, [0, .5, .11], .45, .018, 42);
  rim(c, [0, .5, .085], .17, .018, 32);
  for (let k = 0; k < 12; k += 1) c.put([0, .5, 0], rotZ(k * 30), 1, () => {
    if (k % 2 === 0) {
      c.ball([0, .296, .112], [.037, .095, .032], 8, 6);
      c.ball([0, .393, .12], [.04, .036, .03], 8, 6);
      for (const s of sides) c.bar([[0, .34, .12], [s * .064, .365, .12]], [.017], 5);
    } else for (const s of [-1, 0, 1]) c.stem([[0, .19, .087], [s * .04, .31, .11], [s * .081, .396, .125]], [.012, .028, .003], 6);
  });
};

/** A carved reliquary shown open. Life scenes fill two registers on each leaf. */
const reliquary: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin);
  for (const i of [-1, 0, 1]) {
    const width = i === 0 ? .39 : .25, x = width / 2;
    c.put([i * .294, 0, Math.abs(i) * .072], rotY(-i * 36), 1, () => {
      board(c, [-x, .02, -.072], [x, .91, 0], .014);
      c.ball([0, .899, -.035], [x, .093, .045], 14, 8);
      for (const y of [.04, .46]) {
        const b = new Brush(c, flat(width * .88, .4, y, 0), .003);
        b.person(p.skin, INK, .45, .055, .76, told.seed + 3 * i + (y > .1 ? 2 : 0), painted('#9f6352'));
        c.as(GOLD, () => { rim(c, [0, y + .312, .009], .062, .008, 16); });
      }
      for (const y of [.022, .451, .89]) c.box([-x, y, -.01], [x, y + .021, .026]);
      for (const s of sides) c.bar([[s * (x - .014), .02, .008], [s * (x - .014), .91, .008]], [.018], 8);
    });
  }
  c.turn([[0, 0], [.34, 0], [.35, .03], [.315, .075], [0, .075]], 30);
};

/** A small scene in coloured wax, in a shadow box. The child stands between the adults. */
const familypark: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin);
  board(c, [-.99, 0, -.126], [.99, 1, .024], .018, .16);
  for (const s of sides) {
    const y = .5 + s * .462;
    board(c, [-.994, y - .044, .02], [.994, y + .044, .119], .012);
    board(c, [s * .95 - .046, .072, .02], [s * .95 + .046, .928, .119], .012);
  }
  const b = new Brush(c, flat(1.814, .846, .077, .025), .002);
  b.field(painted('#97b6ba'), 0, 1, 0, 1).over().field(painted('#798047'), 0, 1, 0, .37);
  const bark = painted('#684630');
  for (const s of sides) {
    const x = .5 + s * .395;
    b.over().stroke(bark, [[x, .13], [x - s * .055, .63], [x + s * .02, .83]], [.061, .025, .01]);
    for (let i = 0; i < 6; i += 1) b.over().blot(painted(i % 2 ? '#49552b' : '#6a7435'), x + .044 * Math.cos(i * 2.3), .72 + .11 * Math.sin(i), (a) => .123 + .027 * Math.sin(7 * a + i), 28);
  }
  const skin = painted('#e3b995'), blue = painted('#35485a');
  for (const s of [-1, 0, 1]) {
    const cloth = s < 0 ? blue : s > 0 ? IVORY : RUBY, tall = s < 0 ? .684 : s > 0 ? .662 : .417;
    c.put([s * .339, .158, .055], I3, tall, () => {
      c.use(cloth).ball([0, .638, 0], [.106, .201, .052], 12, 8);
      if (s < 0) {
        c.ball([-.04, .471, 0], [.103, .189, .05], 12, 8, rotZ(-19));
        for (const e of sides) {
          c.use(painted('#a99163')).bar([[e * .042, .511, 0], [e * .052, .305, 0], [e * .066, .052, 0]], [.045, .036, .025], 8);
          c.use(INK).ball([e * .066 + .026, .033, 0], [.056, .027, .029], 8, 5);
        }
      } else {
        c.put([0, 0, 0], I3, [1, 1, .46], () => {
          c.turn([[0, .047], [.197, .047], [.201, .107], [.125, .422], [.09, .66], [0, .67]], 18);
        });
        c.as(s ? RUBY : IVORY, () => { c.bar([[-.104, .617, .023], [.104, .608, .021]], [.021], 7); });
      }
      c.use(skin).ball([0, .87, 0], [.079, .099, .065], 11, 7);
      c.ball([-.074 * s, .868, .016], [.024, .017, .014], 7, 5);
      c.use(INK).ball([s * .022, .926, -.013], [.086, .065, .072], 12, 7);
      if (s > 0) c.ball([.075, .965, 0], [.054, .058, .048], 10, 6);
      bead(c, [-s * .043, .879, .053], .009);
      if (s < 0) {
        c.bar([[-.121, .964, 0], [.13, .964, 0]], [.018], 8);
        c.turn([[0, .966], [.078, .966], [.086, 1.082], [0, 1.082]], 14);
      }
      for (const e of sides) {
        const toward = s === 0 || e !== s;
        const hand: V3 = toward ? [e * (s === 0 ? .253 : .348), s === 0 ? .81 : .505, .045] : [e * .157, .402, .039];
        c.use(cloth).stem([[e * .061, .751, 0], [e * .173, s === 0 ? .696 : .586, .013], hand], [.047, .035, .029], 8);
        c.as(skin, () => { bead(c, hand, .037); });
      }
    });
  }
};

/** A bearded sitter in a narrow stepped frame, on a wooden easel. The back panel fills the frame. */
const poet: Maker = (c, w, told) => {
  const wood = paintsOf(w, told).skin, flesh = painted('#cea182'), light = painted('#bdb8a5');
  c.use(wood);
  board(c, [-.375, 0, -.036], [.375, 1, 0], .014);
  for (const s of sides) {
    const x = .343 * s, y = .5 + .469 * s;
    board(c, [x - .032, 0, -.012], [x + .032, 1, .032], .01);
    board(c, [-.312, y - .032, -.012], [.312, y + .032, .032], .01);
    c.as(GOLD, () => {
      c.bar([[.312 * s, .063, .011], [.312 * s, .937, .011]], [.006], 6);
      c.bar([[-.313, .5 + .437 * s, .011], [.313, .5 + .437 * s, .011]], [.006], 6);
    });
  }
  c.bar([[0, .694, -.021], [0, .008, -.101]], [.016], 8);
  const b = new Brush(c, flat(.63, .88, .06, 0), .0013);
  b.field(painted('#615143'), 0, 1, 0, 1).over().field(painted('#4b4038'), 0, 1, 0, .43);
  b.over().stroke(painted('#201d20'), [[.5, .004], [.5, .376], [.486, .479]], [.701, .677, .286]);
  b.over().stroke(IVORY, [[.513, .198], [.484, .475]], [.034, .212]);
  b.over().blot(light, .495, .699, (a) => .156 + .006 * Math.cos(18 * a), 42);
  b.over().blot(flesh, .461, .69, (a) => .137 + .021 * Math.cos(2 * a), 23);
  for (const s of sides) {
    const x = .45 + .072 * s;
    b.over().blot(INK, x, .702, () => .011, 8);
    b.over().stroke(INK, [[x - .043, .73], [x, .739], [x + .043, .732]], [.005, .012, .006]);
    b.over().curve(painted('#494445'), [[.5 + .332 * s, .389], [.5 + .224 * s, .291], [.5 + .086 * s, .107]], [.011, .041, .012]);
  }
  b.over().stroke(painted('#8e6045'), [[.439, .703], [.402, .651], [.457, .647]], .01);
  b.over().stroke(light, [[.466, .632], [.467, .53], [.519, .394]], [.269, .222, .082]);
  b.over().stroke(INK, [[.403, .605], [.499, .607]], .009);
  for (let i = 0; i < 7; i += 1) b.over().stroke(painted('#928c80'), [[.31 + .05 * i, .576], [.444 + .027 * i, .434 - .007 * (i % 2)]], .007);
};

/** The flood. Slanted rain occupies the upper lights, and curved strips of dark and pale glass follow the hull. */
const floodglass: Maker = (c, w, told) => {
  const lead = paintsOf(w, told).skin, amber = painted('#e69a3a'), lake = painted('#832431'), sea = painted('#196183'), sky = painted('#24355a');
  c.use(lead).box([-.235, 0, -.008], [.235, 1, .001]);
  const b = new Brush(c, flat(.446, .98, .01, .001), .00077);
  b.field(sky, 0, 1, 0, 1).over().field(sea, 0, 1, 0, .472);
  b.over().blot(amber, .507, .825, () => .093, 36).over().blot(lake, .507, .825, () => .069, 32);
  b.over().curve(IVORY, [[.391, .867], [.492, .813], [.632, .852]], [.002, .031, .003]);
  b.over().stroke(IVORY, [[.496, .785], [.555, .84]], [.024, .012]);
  for (let i = 0; i < 9; i += 1) {
    const u = .063 + .102 * i;
    b.over().blot(painted('#425379'), u, .933 + .008 * Math.sin(i), () => .026, 12);
    b.over().stroke(painted('#98aac3'), [[u + .056, .765 - .035 * Math.sin(i)], [u - .043, .641 - .044 * Math.cos(i)]], [.004, .001]);
  }
  b.over().stroke(painted('#88422c'), [[.5, .391], [.5, .478], [.5, .502]], [.144, .319, .337]);
  b.over().field(amber, .252, .747, .494, .579).over().stroke(lake, [[.5, .579], [.5, .67]], [.286, .004]);
  for (let i = 0; i < 5; i += 1) b.over().field(INK, .279 + .092 * i, .346 + .092 * i, .517, .555, 1, 2);
  for (let i = 0; i < 8; i += 1) {
    const v = .406 - .049 * i;
    b.over().curve(i % 2 ? painted('#588da7') : sky, [[.04, v], [.197, v + .01], [.427, v - .025], [.656, v + .025], [.853, v], [.96, v + .016]], [.012, .033, .008]);
  }
  for (const [x, y, e] of [[.331, .265, 1], [.691, .149, -1]] as const) {
    const skin = painted('#d69765');
    b.over().blot(INK, x, y + .011, () => .033).over().blot(skin, x, y, () => .028);
    b.over().stroke(lake, [[x, y - .026], [x + e * .05, y - .098]], [.04, .089]);
    b.over().stroke(skin, [[x, y - .045], [x + e * .124, y + .014], [x + e * .15, y + .066]], [.033, .022, .01]);
    b.over().curve(sea, [[x - .233, y - .112], [x, y - .09], [x + .224, y - .101]], .023);
  }
  for (const s of sides) for (let i = 0; i < 24; i += 1) {
    const x = .21 * s, y = .029 + i * .041;
    c.as(i % 2 ? amber : lake, () => { c.box([x - .011, y - .019, .002], [x + .011, y + .019, .013]); });
  }
  for (let i = 0; i < 6; i += 1) c.box([-.235, .196 * i + .006, 0], [.235, .196 * i + .014, .015]);
  for (const s of sides) c.box([.23 * s - .005, 0, -.008], [.23 * s + .005, 1, .016]);
};

/** A round stained-glass panel, the prophet's tablets set against a ring of leaded blue and amber lights. */
const roundel: Maker = (c, w, told) => {
  const iron = paintOf('iron'), blue = painted('#344f86'), gold = painted('#d5a745');
  c.use(paintsOf(w, told).skin).put([0, .5, 0], rotX(90), 1, () => {
    c.turn([[0, -.018], [.485, -.018, 1], [.485, .018, 1], [0, .018]], 48);
  });
  c.use(iron);
  for (const r of [.485, .374]) rim(c, [0, .5, .018], r, .014, 48);
  for (let k = 0; k < 20; k += 1) c.put([0, .5, .019], rotZ(k * 18), 1, () => {
    c.bar([[0, .37, 0], [0, .486, 0]], [.006], 5);
    c.as(k % 2 ? GOLD : blue, () => { c.ball([.065, .421, .001], [.055, .047, .01], 8, 4); });
  });
  const b = new Brush(c, flat(.66, .68, .159, .019), .001);
  b.person(painted('#ab704a'), INK, .43, .071, .856, 3, painted('#8b372d')).over();
  b.blot(IVORY, .443, .754, (a) => .076 + .022 * Math.cos(3 * a), 18);
  b.over().curve(blue, [[.32, .69], [.416, .477], [.615, .231]], [.051, .16, .053]);
  for (const s of sides) {
    const x = .694 + s * .073;
    b.over().field(iron, x - .074, x + .074, .392, .692).over().field(gold, x - .065, x + .065, .403, .681);
    for (let i = 0; i < 5; i += 1) b.over().stroke(INK, [[x - .044, .464 + i * .04], [x + .037, .464 + i * .04]], .009);
  }
};

/** Short links carry a row of little fish and pierced drops. */
const fishchain: Maker = (c, w, told) => {
  c.use(paintsOf(w, told).skin);
  for (let i = -8; i <= 8; i += 1) {
    const x = i * .059, y = .141 + .032 * (i / 8) ** 2;
    c.put([x, y, 0], rotY(i % 2 ? 32 : -32), 1, () => { rim(c, [0, 0, 0], .036, .006, 10); });
    if (i % 2) continue;
    c.bar([[x, y - .034, 0], [x, y - .066, 0]], [.005], 5);
    if (i % 4) {
      c.ball([x, y - .093, 0], [.022, .043, .046], 10, 6);
      c.bar([[x, y - .121, 0], [x, y - .151, 0]], [.006, .021], 7, { flat: .38 });
    } else rim(c, [x, y - .095, 0], .03, .008, 12);
  }
};

/** The enamel sits in a filigree surround with cabochons. Charity and the centaur have pendant pearls. */
const pendantwork: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin);
  rim(c, [0, .924, 0], .065, .016, 16);
  const gem = (x: number, y: number, r: number, paint: Paint): void => {
    c.ball([x, y, .016], [1.16 * r, 1.16 * r, .79 * r], 10, 6);
    c.as(paint, () => { c.ball([x, y, .042], [r, r, .75 * r], 8, 6); });
  };
  if (w.has('medal')) {
    rim(c, [0, .468, 0], .41, .044, 36);
    c.ball([0, .468, -.016], [.353, .353, .137], 22, 8);
    c.as(painted('#33716f'), () => { c.ball([0, .468, .082], [.259, .259, .139], 16, 7); });
    for (let i = 0; i < 16; i += 1) {
      const a = i * TAU / 16;
      gem(.362 * Math.sin(a), .468 + .362 * Math.cos(a), .059, i % 2 ? RUBY : IVORY);
    }
    return;
  }
  if (w.has('cross')) {
    c.box([-.063, .071, -.043], [.063, .868, .039]);
    c.box([-.301, .527, -.044], [.301, .663, .04]);
    for (const y of [.083, .229, .407, .599, .782]) gem(0, y, .064, y < .4 ? IVORY : RUBY);
    for (const s of sides) for (const x of [.15, .282]) gem(s * x, .595, .063, IVORY);
    return;
  }
  const centaur = w.has('centaur'), green = painted('#187455'), blue = painted('#2a4c93');
  rim(c, [0, .54, 0], .32, .029);
  for (let i = 0; i < 12; i += 1) {
    const a = i * TAU / 12;
    gem(.32 * Math.sin(a), .54 + .32 * Math.cos(a), .039, i % 2 ? (centaur ? blue : RUBY) : IVORY);
  }
  if (centaur) {
    c.as(IVORY, () => {
      c.ball([-.009, .493, 0], [.206, .084, .063], 18, 9, rotZ(12));
      for (const s of sides) {
        const z = .034 * s;
        c.stem([[-.121, .489, z], [-.114 + s * .04, .388, z], [-.192 + s * .047, .313 + s * .026, z]], [.041, .023, .013], 7);
        c.bar([[.13, .539, z], [.252, .489 + s * .049, z], [.218 + s * .04, .382 + s * .037, z]], [.032, .022, .015], 7);
      }
    });
    c.stem([[-.16, .484, 0], [-.243, .459, 0], [-.258, .384, 0], [-.214, .401, 0]], [.03, .019, .013, .005], 8);
    c.ball([.13, .612, 0], [.064, .118, .064], 12, 8, rotZ(-14));
    bead(c, [.133, .719, .048], .062);
    c.as(RUBY, () => { c.ball([.104, .761, .048], [.069, .032, .059], 10, 6, rotZ(23)); });
    for (const s of sides) {
      c.bar([[.12, .669, 0], [.12 + s * .147, .623 + s * .049, .041]], [.026, .017], 7);
    }
  } else {
    c.as(green, () => { c.ball([0, .492, 0], [.126, .193, .078], 16, 9); });
    bead(c, [0, .721, 0], .071);
    for (const s of sides) {
      c.stem([[0, .644, 0], [s * .106, .56, .018], [s * .177, .54, .024]], [.03, .026, .021], 7);
      c.as(IVORY, () => { c.ball([s * .154, .464, 0], [.043, .104, .041], 10, 6, rotZ(-s * 18)); });
      bead(c, [s * .185, .596, 0], .044);
    }
    gem(0, .415, .077, green);
  }
  for (const s of [-1, 0, 1]) {
    const y = s === 0 ? .204 : .264, x = s * .178;
    c.bar([[x, y + .021, 0], [x, y - .092, 0]], [.01], 6);
    c.as(IVORY, () => { c.ball([x, y - .127, 0], [.048, .07, .044], 10, 7); });
  }
};

/** A domed ivory casket. Gilt straps follow the lid, meeting the four feet below a pierced hasp. */
const jewelcase: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin);
  board(c, [-.362, .078, -.36], [.362, .528, .36], .021);
  board(c, [-.364, .517, -.362], [.364, .579, .362], .016);
  c.ball([0, .553, 0], [.352, .315, .352], 32, 16);
  c.use(p.gilt ?? GOLD);
  for (const y of [.098, .526]) board(c, [-.37, y - .011, -.368], [.37, y + .011, .368], .005);
  for (const s of sides) {
    const x = .268 * s;
    for (const t of sides) {
      c.ball([x, .062, t * .274], [.052, .062, .052], 12, 8);
      board(c, [x - .02, .076, t * .36 - .012], [x + .02, .569, t * .36 + .012], .006);
      for (const y of [.13, .376, .49]) bead(c, [x, y, .373 * t], .017);
    }
    c.bar([[x, .563, .36], ...Array.from({ length: 17 }, (_, i): V3 => {
      const a = i * Math.PI / 16;
      return [x, .57 + .19 * Math.sin(a), .223 * Math.cos(a)];
    }), [x, .563, -.36]], [.018], 8);
  }
  rim(c, [0, .419, .37], .062, .015, 18);
  board(c, [-.039, .476, .349], [.039, .565, .382], .009);
  c.turn([[0, .823], [.096, .849], [.073, .874], [.039, .882], [.037, .917], [.06, .932], [0, .945]], 16);
  c.use(RUBY).ball([0, .956, 0], [.044, .041, .044], 12, 7);
};

/** Porcelain boxes. The overglaze flowers and portrait sit on the flat lid within its metal lip. */
const snuffbox: Maker = (c, w, told) => {
  const p = paintsOf(w, told), enamel = p.cloth ?? RUBY, mount = p.gilt ?? GOLD, portrait = w.has('portrait');
  c.use(p.skin);
  c.turn([[0, 0], [.428, 0], [.465, .013], [.482, .042], [.482, .265], [.466, .301], [.481, .342], [.463, .379], [.414, .391], [0, .391]], 44);
  c.use(mount);
  for (const y of [.044, .292, .32, .362]) c.turn([[.442, y - .009], [.482, y - .011], [.492, y], [.482, y + .01], [.444, y + .01]], 44);
  board(c, [-.151, .232, -.502], [.151, .361, -.447], .021);
  c.ball([0, .302, .488], [.124, .024, .038], 15, 8);
  for (let i = 0; i < 16; i += 1) c.put([0, 0, 0], rotY(i * 22.5), 1, () => {
    c.as(enamel, () => { c.ball([0, .171, .477], [.039, .064, .014], 9, 6, rotZ(i % 2 === 0 ? 32 : -32)); });
    c.ball([.09, .173, .473], [.014, .019, .014], 7, 4);
  });
  c.put([0, .392, 0], rotX(-90), 1, () => {
    rim(c, [0, 0, 0], .414, .012, 40);
    const b = new Brush(c, flat(.714, .714, -.357, 0), .002);
    if (portrait) {
      b.blot(enamel, .5, .5, () => .478, 36);
      b.over().stroke(painted('#789ba3'), [[.5, .147], [.5, .252], [.5, .405]], [.38, .633, .154]);
      b.over().stroke(IVORY, [[.29, .326], [.5, .192], [.689, .331]], .045);
      const flesh = painted('#ebbd93');
      b.over().stroke(flesh, [[.48, .298], [.521, .538]], [.128, .112]);
      for (let i = 0; i < 12; i += 1) b.over().blot(IVORY, .5 + .175 * Math.cos(.367 * i), .625 + .165 * Math.sin(.367 * i), () => .089, 12);
      b.over().blot(flesh, .443, .577, (a) => .162 + .023 * Math.cos(2 * a), 16);
      b.over().blot(INK, .368, .599, () => .019, 10).stroke(RUBY, [[.322, .503], [.39, .496]], .014);
    } else for (const [x, y, r, a] of [[.42, .639, .199, 0], [.745, .515, .114, 1], [.196, .441, .094, -1]] as const) {
      b.over().flower(enamel, mount, painted('#396e50'), x, y, r, a, 7);
    }
  });
};

export const ORNAMENTS: Readonly<Record<string, Maker>> = {
  kundala, ringstone, reliquary, familypark, roundel, fishchain, pendantwork, jewelcase, snuffbox, floodglass, poet,
};
