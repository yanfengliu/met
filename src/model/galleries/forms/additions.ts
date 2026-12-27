/**
 * Forms read from individual Met records in scripts/forms/extra.ts. A repeated motif uses the same section in different materials.
 * As in work.ts these proportions describe the natural form. Its recorded measurements set the final scale.
 */
import { bend } from '../../collection/roman/frame.js';
import { cross, dot, I3, lerp, mad, norm, rotX, rotY, rotZ, sub } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { bead, ORNAMENTS, rim } from './ornaments.js';
import { figure } from './figure.js';
import { board, turned } from './joint.js';
import { painted, paintOf } from './palette.js';
import type { Bones, Limb } from './pose.js';
import { readFigure } from './words.js';
import { inner, paintsOf } from './work.js';
import type { Maker } from './work.js';

const TAU = 2 * Math.PI;
const GOLD = paintOf('gilt');
const sides = [-1, 1] as const;

/** The bowl and its domed cover rest on carved figures around a pierced waist. */
const saltcup: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin).turn([[0, 0], [.186, 0, 1], [.19, .027], [.171, .05], [.145, .066], [.135, .105], [.07, .134], [.052, .175], [.048, .47], [.11, .51], [.167, .54], [.2, .598], [.209, .67], [.213, .707, 1], [.2, .721], [.15, .795], [.065, .833], [.04, .86], [0, .86]], 32);
  for (const y of [.036, .695, .719]) turned(c, [0, y, 0], [[.18, -.015], [y > .2 ? .216 : .192, 0], [.18, .013]], 30);
  for (let k = 0; k < 4; k += 1) c.put([0, 0, 0], rotY(k * 90 + 24), 1, () => {
    c.put([0, .095, .119], I3, [.34, .42, .33], () => { inner(c, 'idol oval cap straight arms:crossed beard head:.24 skin:ivory', told); });
    c.bar([[0, .072, .135], [0, .135, .106]], [.039], 7);
  });
  c.use(p.skin);
  for (let i = 0; i < 24; i += 1) c.put([0, 0, 0], rotY(i * 15), 1, () => {
    c.ball([0, .627, .199], [.014, .055, .016], 5, 4, rotX(12));
  });
  c.turn([[0, .82], [.027, .831], [.018, .89], [.047, .93], [.036, .971], [0, 1]], 16);
};

/** A narrow upright with three heads sharing one neck. */
const threeheads: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.put([0, 0, 0], I3, [.752, 1, .806], () => { inner(c, 'idol oval cap straight arms:belly head:.19 girth:.69 scars skin:dark-wood', told); });
  for (const s of sides) {
    c.put([s * .047, .793, -.024], rotY(s * 105), [.122, .187, .102], () => { inner(c, 'mask oval wall skin:#92583f', told); });
  }
  c.use(p.cloth ?? p.skin);
  for (const y of [.442, .46, .788, .805]) turned(c, [0, y, 0], [[0, -.007], [y > .6 ? .065 : .082, -.007], [y > .6 ? .067 : .084, .007], [0, .007]], 18);
  c.use(p.dark ?? p.skin).turn([[0, .952], [.083, .96], [.081, .989], [.063, 1.014], [0, 1.021]], 22);
};

/** Raffia, a stitched zigzag through diamonds. The pleats slacken from the waistband towards the fringed edge. */
const overskirt: Maker = (c, w, told) => {
  const p = paintsOf(w, told), band = p.cloth ?? p.skin, edge = p.dark ?? band;
  const at = (v: number, a: number): V3 => {
    const r = 1.04 - .49 * v + .052 * Math.sin(a * 18 + v * 1.7) + .018 * Math.sin(a * 32 - v);
    return [r * Math.sin(a), v + .033 * (1 - v) * Math.cos(a * 9), r * Math.cos(a)];
  };
  c.use(p.skin).grid(23, 84, (i, j) => at(i / 22, j * TAU / 84), {
    wrap: true, lined: 1,
    paint: (i, j) => {
      if (i < 2 || i > 20 || i === 11) return edge;
      const x = Math.abs((j + (i > 11 ? 3 : 0)) % 7 - 3), y = Math.abs(i % 11 - 5);
      return x + y === 4 ? edge : x + y < 3 || (j + i) % 7 < 2 ? band : p.skin;
    },
  });
  for (let i = 0; i < 42; i += 1) {
    const [x, y, z] = at(0, i * TAU / 42);
    c.bar([[x, y + .025, z], [x * 1.012, y - .071 + .013 * Math.sin(i), z * 1.012]], [.019, .011], 5);
  }
};

/** Flint flakes. Both faces descend from an uneven ridge to the same sharp edge. */
const biface: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin);
  const face = (a: V3, b: V3, d: V3, shade: number): void => {
    const n = norm(cross(sub(b, a), sub(d, a)));
    const corner = (q: V3): number => c.vertex(q[0], q[1], q[2], n[0], n[1], n[2], shade);
    c.tri(corner(a), corner(b), corner(d));
  };
  const at = (i: number, ring: number, s: number): V3 => {
    const k = (i + 34) % 34, a = TAU * k / 34 + s * ring * .046, t = Math.sin(a), r = (1 - .32 * ring) * (1 + .051 * Math.sin(k * 13.7));
    return [.224 * (1 - .48 * t) * Math.cos(a) * r, .5 + .49 * t * r, .014 * Math.sin(k * 2.3) + s * .039 * ring];
  };
  for (const s of sides) for (let i = 0; i < 34; i += 1) {
    for (let k = 0; k < 2; k += 1) {
      const a = at(i, k, s), b = at(i + s, k, s), d = at(i + s, k + 1, s), e = at(i, k + 1, s);
      face(a, b, d, .86 + .14 * Math.cos(i));
      face(a, d, e, .94 + .1 * Math.sin(i * 4));
    }
    face(at(i, 2, s), at(i + s, 2, s), [.015, .47, .091 * s], .95);
  }
};

/** Turned staves with their own finials, iron jaws or a hollow blade. */
const staffwork: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  const pole = w.has('pole'), tongs = w.has('tongs'), mace = w.has('mace');
  c.use(p.skin);
  if (pole) {
    c.turn([[0, .037], [.011, .037], [.011, .963], [0, .963]], 18);
    c.use(p.gilt ?? p.skin);
    for (const s of sides) c.put([0, s === 1 ? 0 : 1, 0], rotX(s === 1 ? 0 : 180), 1, () => {
      c.turn([[0, 0], [.009, .005], [.016, .016], [.015, .023], [.009, .031], [.015, .035], [.015, .041], [.012, .044], [.013, .051], [.011, .052]], 18);
    });
    return;
  }
  if (tongs) {
    c.turn([[0, .715], [.02, .725], [.009, .774], [.014, .79], [.009, .94], [.017, .952], [.008, .966], [.017, .978], [0, 1]], 14);
    c.use(p.dark ?? p.skin);
    for (const s of sides) {
      c.stem([[0, .74, 0], [s * .047, .7, 0], [s * .036, .58, 0], [s * .021, .18, 0], [s * .056, .066, 0], [s * .017, .01, 0]], [.013, .009, .007, .007, .012, .013], 8);
      c.ball([s * .014, .018, 0], [.009, .018, .028], 10, 7);
    }
    return;
  }
  c.turn([[0, mace ? .02 : .154], [.019, mace ? .02 : .154], [.021, .208], [.012, .238], [.009, .7], [.014, .737], [.012, .91], [.023, .925], [.018, .94], [.024, .97], [0, 1]], 18);
  if (mace) {
    c.use(p.gilt ?? p.skin);
    c.turn([[0, .684], [.059, .726], [.082, .795], [.066, .883], [.025, .927], [0, .927]], 22, { bend: ([x, y, z], a) => [x * (1 + .09 * Math.sin(10 * a)), y, z * .3] });
    for (const y of [.052, .095, .16, .25, .64]) turned(c, [0, y, 0], [[0, -.008], [.021, -.008], [.023, 0], [.021, .008], [0, .008]], 14);
  } else {
    c.grid(13, 23, (i, j) => {
      const u = j / 11 - 1, v = i / 12;
      return [u * (.085 - .042 * v ** 3), .008 + v * .18 + .009 * u * u, .026 * u * u - .012 * v];
    }, { lined: 1 });
    c.stem([[0, .095, -.004], [0, .175, -.011], [0, .231, 0]], [.004, .014, .01], 10);
  }
};

/** A cradle seen from the long side, carried by two curved rockers and a pivot at either end. */
const cradle: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  const wood = p.skin, trim = { ...wood, hex: '#785134' };
  c.use(wood);
  for (const s of sides) {
    const x = s * .345;
    c.stem([[x, .143, -.314], [x, .069, -.229], [x, .035, 0], [x, .069, .229], [x, .143, .314]], [.023, .035, .042, .035, .023], 10, { front: [1, 0, 0] });
    turned(c, [x, 0, 0], [[0, .051], [.066, .056], [.056, .12], [.079, .18], [.051, .215], [.038, .272], [.05, .31], [.041, .81], [.062, .857], [.032, .9], [.043, .94], [0, 1]], 18);
    c.bar([[x, .73, 0], [s * .237, .73, 0]], [.032], 10);
    board(c, [s * .25 - .02, .38, -.202], [s * .25 + .02, .792, .202], .012);
    c.ball([s * .25, .792, 0], [.021, .077, .196], 16, 8);
    const z = s * .19;
    board(c, [-.261, .369, z - .014], [.261, .664, z + .014], .009);
    c.as(trim, () => {
      for (const y of [.41, .629]) c.bar([[-.27, y, z * 1.064], [.27, y, z * 1.064]], [.014], 8);
      for (const a of [-.159, 0, .159]) {
        rim(c, [a, .521, z * 1.064], .065, .007, 15);
        for (let i = 0; i < 6; i += 1) c.put([a, .521, z * 1.08], rotZ(i * 60), 1, () => { c.ball([0, .027, 0], [.013, .024, .009], 6, 4); });
      }
    });
  }
  board(c, [-.35, .132, -.034], [.35, .197, .034], .011);
  board(c, [-.25, .355, -.19], [.25, .41, .19], .015);
  c.use(painted('#b7a685')).ball([0, .467, 0], [.251, .09, .189], 18, 9);
};

/** Raised cast decoration on a fireback. A hob grate carries the coal behind heavy bars, with a ledge on either side. */
const hearth: Maker = (c, w, told) => {
  const p = paintsOf(w, told), back = w.has('back');
  c.use(p.skin);
  if (back) {
    board(c, [-.42, 0, -.024], [.42, .86, .024], .015);
    c.ball([0, .848, 0], [.413, .152, .023], 38, 12);
    for (const s of sides) {
      c.bar([[s * .39, .024, .029], [s * .39, .84, .029]], [.014], 8);
      c.stem([[s * .36, .067, .021], [s * .3, .18, .029], [s * .28, .475, .031], [s * .312, .667, .025], [s * .22, .823, .022]], [.023, .012, .015, .017, .011], 7);
      for (let i = 0; i < 7; i += 1) c.ball([s * (.312 + .026 * Math.cos(i * 3)), .19 + i * .083, .027], [.028, .057, .016], 8, 5, rotZ(s * (i % 2 ? 37 : -36)));
    }
    for (const y of [.053, .833]) c.bar([[-.39, y, .026], [.39, y, .026]], [.013], 8);
    rim(c, [0, .48, .032], .214, .016, 36);
    c.ball([0, .48, .025], [.058, .058, .03], 12, 8);
    for (let i = 0; i < 12; i += 1) c.put([0, .48, .026], rotZ(30 * i), 1, () => {
      c.ball([0, .124, 0], [.026, .076, .021], 10, 6);
    });
  } else {
    board(c, [-.58, 0, -.28], [.58, .94, -.23], .021);
    for (const s of sides) {
      const x = s * .55;
      board(c, [x - .119, .014, -.26], [x + .119, .73, .241], .02);
      board(c, [x - .163, .721, -.28], [x + .163, .79, .289], .015);
      for (let i = -2; i <= 2; i += 1) c.bar([[x + .04 * i, .052, .24], [x + .04 * i, .679, .24]], [.011], 7);
      turned(c, [s * .365, 0, .255], [[0, .018], [.064, .018], [.052, .072], [.025, .127], [.032, .679], [.05, .704], [.032, .722], [.06, .765], [.038, .8], [0, .818]], 16);
    }
    for (let i = 0; i < 5; i += 1) c.bar([[-.381, .217 + .099 * i, .256], [.381, .217 + .099 * i, .256]], [.021], 8);
    for (let i = -4; i <= 4; i += 1) c.bar([[i * .083, .201, -.24], [i * .083, .201, .26]], [.017], 8);
    for (const y of [.86, .914]) c.bar([[-.583, y, -.226], [.583, y, -.226]], [.018], 8);
  }
};

/** Shell dishes with ribs spreading from the hinge. A second skin runs continuously from the rolled lip back to the foot. */
const scallops: Maker = (c, w, told) => {
  c.use(paintsOf(w, told).skin);
  for (const s of sides) c.put([s * .54, 0, 0], rotY(s * 9), 1, () => {
    c.grid(19, 72, (i, j) => {
      const a = (j / 72) * TAU, r = 1 - Math.abs(i / 9 - 1), rib = Math.cos(14 * a), wide = .48 + .019 * rib;
      const z = Math.cos(a), taper = 1 - .39 * Math.max(0, -z);
      return [r * wide * Math.sin(a) * taper, .036 + .257 * r ** 2 + .02 * rib * r + (i > 9 ? .029 : 0), .53 * z * r];
    }, { wrap: true });
    c.turn([[.194, .081], [.193, .018], [.206, 0], [.216, .017], [.207, .081]], 24);
    for (const e of sides) c.ball([.104 * e, .276, -.501], [.137, .027, .071], 16, 7, rotY(e * 11));
  });
};

/** A drinking trough open at the top. Degas's horse stands on the same bronze base. */
const trough: Maker = (c, w, told) => {
  c.use(paintsOf(w, told).skin);
  board(c, [-.39, 0, -.194], [.39, .091, .194], .021);
  for (const s of sides) {
    board(c, [-.39, .07, s * .175 - .024], [.39, .431, s * .175 + .024], .012);
    board(c, [s * .367 - .021, .07, -.18], [s * .367 + .021, .434, .18], .012);
  }
  c.use(paintOf('dark bronze')).box([-.35, .21, -.151], [.35, .327, .151]);
};

/** A wrought bracket projects a hanging sign on a pair of short chains. */
const shopsign: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin);
  board(c, [-.285, 0, -.027], [-.248, .99, .027], .009);
  c.bar([[-.269, .888, 0], [.274, .888, 0]], [.012], 8);
  c.stem([[-.268, .4, 0], [-.219, .608, 0], [-.093, .775, 0], [.107, .85, 0], [.268, .893, 0]], [.013, .015, .011, .01, .012], 8);
  for (const [x, y, r] of [[-.174, .779, .104], [-.073, .846, .046], [.194, .899, .065]] as const) {
    c.bar(Array.from({ length: 29 }, (_, i): V3 => {
      const a = i * .341, size = r * (1 - .027 * i);
      return [x + size * Math.sin(a), y + size * Math.cos(a), 0];
    }), [.009], 7);
  }
  for (const s of sides) {
    const x = .063 + .105 * s;
    c.bar([[x, .889, 0], [x, .627, 0]], [.006], 6);
    rim(c, [x, .627, 0], .019, .006, 12);
  }
  c.use(painted('#394c4c')).put([.063, .369, 0], I3, [.186, .327, .021], () => { c.ball([0, 0, 0], [1, 1, 1], 36, 18); });
  c.use(p.gilt ?? GOLD);
  for (const s of sides) c.put([.063, .369, .008 * s], I3, 1, () => {
    rim(c, [0, 0, 0], .169, .006, 32, 1.73);
    c.put([0, -.108, .014 * s], I3, [.1, .196, .018], () => {
      c.turn([[0, 0], [.48, 0], [.45, .11], [.12, .18], [.1, .55], [.53, .651], [.74, .897], [.77, 1], [0, 1]], 20);
    });
  });
  for (const at of [[-.267, .986, 0], [.269, .896, 0]] as const) bead(c, at, .028);
};

/** A bell-shaped wire aviary. Wool birds sit on forks in the branches above a moss-covered base. */
const aviary: Maker = (c, w, told) => {
  const p = paintsOf(w, told), branch = p.dark ?? p.skin;
  c.use(branch).turn([[0, 0], [.241, 0, 1], [.27, .031], [.27, .074], [.247, .093], [0, .093]], 32);
  c.use(painted('#626339')).ball([0, .086, 0], [.239, .074, .235], 24, 8);
  c.use(branch).stem([[0, .12, 0], [.066, .28, -.052], [-.051, .454, 0], [-.014, .598, .041], [.081, .735, .061]], [.037, .032, .024, .017, .006], 9);
  for (const s of sides) {
    const y = .452 + s * .123;
    c.stem([[s > 0 ? -.031 : .042, y - .052, s > 0 ? 0 : -.04], [s * .094, y, 0], [s * .209, y - .005, 0]], [.02, .011, .004], 8);
    c.put([s * .115, y - .008, 0], rotY(-s * 58), .26, () => {
      inner(c, s > 0 ? 'bird parrot skin:#56826b dark:#972d22' : 'bird dove skin:#d2b393 dark:#493923', told);
    });
  }
  c.use(p.skin);
  for (let i = 0; i < 21; i += 1) c.put([0, 0, 0], rotY(i * 360 / 21), 1, () => {
    c.bar([[0, .061, .258], [0, .695, .258], [0, .77, .229], [0, .83, .187], [0, .888, .114], [0, .902, .025]], [.0032], 6);
  });
  for (const y of [.12, .396, .69]) turned(c, [0, y, 0], [[.253, -.006], [.264, -.006], [.264, .006], [.253, .006], [.253, -.006]], 36);
  c.turn([[0, .887], [.061, .887], [.051, .92], [.012, .929], [0, .936]], 18);
  rim(c, [0, .965, 0], .04, .008, 16);
};

/** Silver, with a separate ebony handle on two sockets. The mouth of the swan-neck spout tips away from the lid. */
const silverpot: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin);
  c.turn([[0, .021], [.143, .021], [.165, .001], [.172, .008], [.177, .031], [.143, .052], [.135, .085], [.192, .127], [.246, .19], [.272, .275], [.276, .37], [.252, .469], [.199, .582], [.168, .692], [.177, .747], [.198, .776], [.2, .791], [.17, .792], [0, .78]], 36, {
    bend: ([x, y, z], a) => {
      const k = 1 + .023 * Math.cos(12 * a - 3 * y) * Math.sin(Math.PI * y / .795);
      return [x * k, y, z * k];
    },
  });
  c.turn([[0, .779], [.172, .789], [.195, .797], [.191, .813], [.147, .823], [.101, .864], [.061, .89], [.029, .896], [.022, .924], [.041, .959], [.033, .987], [0, 1]], 30);
  c.stem([[-.217, .289, 0], [-.322, .385, 0], [-.365, .534, 0], [-.372, .679, 0], [-.428, .753, 0], [-.477, .783, 0]], [.095, .073, .051, .04, .04, .057], 15, { front: [0, 0, 1] });
  c.put([-.476, .783, 0], rotZ(58), 1, () => {
    c.turn([[0, -.012], [.053, -.012], [.065, 0], [.055, .013], [0, .013]], 22);
    c.as(paintOf('iron'), () => { c.turn([[0, .009], [.044, .012], [.04, .014], [0, .014]], 22); });
  });
  for (const [x, y] of [[.164, .739], [.22, .226]] as const) {
    c.bar([[x - .015, y, 0], [x + .071, y, 0]], [.059, .041], 12);
    c.ball([x + .059, y, 0], [.018, .052, .052], 14, 7);
  }
  c.bar([[.149, .81, 0], [.227, .81, 0], [.228, .758, 0]], [.019], 9);
  c.use(p.cloth ?? p.skin).stem([[.218, .739, 0], [.339, .769, 0], [.462, .732, 0], [.484, .59, 0], [.441, .409, 0], [.364, .237, 0], [.278, .223, 0]], [.035, .04, .043, .038, .03, .033, .038], 12);
};

/** The owl perches above the opening. Coils and feet rest on the rock either side of it. */
const grotto: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin).turn([[0, 0], [.481, 0], [.504, .038], [.477, .086], [.43, .138], [0, .158]], 29, {
    bend: ([x, y, z]) => [x, y, z * .718],
  });
  for (const s of sides) {
    const k = s === 1 ? .127 : 0;
    c.stem([[s * .263, .081, -.072], [s * .322, .222 + k, -.104], [s * .182, .457, -.082], [0, .487, -.091]], [.205, .139, .153, .138], 12);
    c.ball([s * .205, .137, .143], [.189, .086, .128], 12, 8);
    for (let i = 0; i < 5; i += 1) c.ball([s * (.233 + .059 * Math.sin(i)), .233 + .063 * i, -.012], [.046, .078, .081], 9, 6);
  }
  c.put([0, .565, -.082], rotY(-12), .854, () => { inner(c, 'bird owl skin:!#a58761 dark:!#48312b', told); });
  c.put([-.206, .18, .154], rotY(21), .491, () => { inner(c, 'snake skin:!#567347', told); });
  c.put([.174, .197, .146], rotY(-21), .419, () => { inner(c, 'lizard skin:!#68703c', told); });
};

/** A recumbent buffalo with a heavy shoulder hump below the goddess. */
const mahisha: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin).put([0, 0, 0], rotY(90), .75, () => { inner(c, 'beast buffalo lie skin:schist', told); });
  c.use(p.skin).ball([.337, .383, 0], [.232, .174, .18], 18, 11);
};

/** A small shrine, the beaded arch and its terminals rising from the lotus. */
const shrinearch: Maker = (c, w, told) => {
  const { spec, paints } = readFigure(w.list.join(' '), told.sample, told.seed);
  c.use(paints.skin);
  figure(c, spec, paints, told.size.w, told.size.h, told.size.d);
  const h = c.bounds().max[1];
  c.use(paints.skin);
  for (const s of sides) {
    const arch: V3[] = [[s * .191, .275, -.134], [s * .296, .542, -.172], [s * .322, h * .54, -.183], [s * .309, h * .84, -.173], [s * .229, h * .987, -.16], [0, h * 1.063, -.156]];
    c.stem(arch, [.046, .039, .043, .033, .026, .021], 9);
    c.as(paints.gilt ?? GOLD, () => {
      for (let i = 0; i < 11; i += 1) {
        const t = i / 10;
        bead(c, [s * (.314 + .017 * Math.sin(3 * t)), .607 + t * 1.121, -.148], .023);
      }
    });
  }
  bead(c, [0, h * 1.062, -.156], .052);
};

/** The terracotta's hair falls behind both ears and the diadem has long pendants. Head measures are in millimetres. */
const earrings: Maker = (c, w, told) => {
  const p = paintsOf(w, told);
  c.use(p.skin);
  inner(c, `head ${w.list.join(' ')}`, told);
  c.use(p.skin);
  for (const s of sides) c.ball([s * 76, -18, -27], [12.7, 29, 13], 12, 8, rotX(-13));
};

/** The painted king's sleeve ends in a gilt cuff at the wrist. */
const cuffed: Maker = (c, w, told) => {
  const { spec, paints } = readFigure(w.list.join(' '), told.sample, told.seed);
  c.use(paints.skin);
  const cuffs = (b: Bones): Bones => {
    const share = spec.high ?? 0, lift = (b.neck[1] + .3) * share / (1 - share);
    c.use(paints.gilt ?? GOLD).put([0, lift, 0], I3, 1, () => {
      for (const a of b.arms) c.bar([lerp(a.joint, a.end, .79), lerp(a.joint, a.end, .89), a.end], [.041, .044, .037], 12);
    });
    c.use(paints.skin);
    return b;
  };
  figure(c, { ...spec, limbs: cuffs }, paints, told.size.w, told.size.h, told.size.d);
};

/** A folded cloth between the tucked leg and the seat of the bronze. */
const padded: Maker = (c, w, told) => {
  const { spec, paints } = readFigure(w.list.join(' '), told.sample, told.seed);
  c.use(paints.skin);
  figure(c, spec, paints, told.size.w, told.size.h, told.size.d);
  c.use(paints.skin).ball([0, (spec.high ?? 0) * 1.52, -.034], [.228, .098, .196], 16, 8);
};

/** Degas's two balances. One knee comes across the other leg. The bather lifts hers over the tub. */
const stepover: Maker = (c, w, told) => {
  const { spec, paints } = readFigure(w.list.join(' '), told.sample, told.seed);
  const dance = spec.stance === 'dance';
  c.use(paints.skin);
  const sole = (l: Limb): void => {
    const z = l.tip, y = norm(mad([0, 1, 0], z, -dot([0, 1, 0], z)));
    c.put(l.end, [cross(y, z), y, z], 1, () => {
      c.bar([[0, -.059, -.058], [0, -.066, -.031], [0, -.067, .084], [-.007, -.065, .142]], [.019, .033, .044, .043], 10, { front: [0, 1, 0], flat: .3 });
    });
  };
  const pose = (b: Bones): Bones => {
    const [stay, raised] = b.legs;
    const bent = (l: Limb, p: V3, v: V3, tip: V3): Limb => ({ ...l, ...bend(l.root, p, .444, .426, v), tip: norm(tip) });
    const legs: [Limb, Limb] = dance ? [stay, raised] : [
      bent(stay, [-.11, .081, -.113], [0, 0, 1], [.02, 0, 1]),
      bent(raised, [.197, .229, .236], [.23, .1, .94], [.39, -.318, .86]),
    ];
    legs.forEach(sole);
    return { ...b, legs };
  };
  figure(c, { ...spec, limbs: pose }, paints, told.size.w, told.size.h, told.size.d);
  c.use(paints.skin);
  if (dance) {
    board(c, [-.351, -.069, -.183], [.351, .008, .296], .012);
  } else {
    c.put([-.065, -.022, -.104], I3, [1, 1, .816], () => {
      c.turn([[0, 0], [.287, 0], [.324, .025], [.368, .154], [.382, .162], [.375, .181], [.352, .173], [.31, .042], [0, .042]], 33);
    });
    board(c, [-.433, -.067, -.33], [.37, -.014, .357], .021);
  }
};

export const ADDITIONS: Readonly<Record<string, Maker>> = {
  ...ORNAMENTS, saltcup, threeheads, overskirt, biface, staffwork, cradle, hearth, scallops, trough, shopsign, aviary, silverpot, grotto, padded, stepover, mahisha, shrinearch, earrings, cuffed,
};
