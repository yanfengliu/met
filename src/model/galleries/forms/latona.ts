/** Rinehart's Latona, gallery 703 (docs/research/interior-images.md #223). Metres, front to +Z. */
import { tilt } from '../../collection/roman/frame.js';
import { basisFrom, cross, I3, lerp, mix, norm, rotY, smooth } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { rock } from './bases.js';
import { flesh, foot, hand, headAt } from './body.js';
import type { Cast } from './cast.js';
import { kneeling, robe } from './dress.js';
import { hair } from './hair.js';
import { face } from './head.js';
import type { HeadSpec } from './head.js';
import { board } from './joint.js';
import { bones, type Bones, type Limb } from './pose.js';
import { readFigure } from './words.js';
import type { Maker } from './work.js';

/** The folds beneath the twins rise more under the head of the farther child. */
function bedding(c: Cast): void {
  c.lattice(7, 24, (i, j) => {
    const a = Math.PI * j / 12, lift = Math.min(1, i / 2);
    const r = (1 - Math.max(0, (i - 2) / 4) ** 1.3) * (.96 + .028 * Math.sin(7 * a + lift));
    const reach = (s: number): number => Math.sign(s) * Math.abs(s) ** .62 * r;
    const x = -.476 + .35 * reach(Math.sin(a)), z = .284 * reach(Math.cos(a));
    const high = .137 + .03 * smooth(-.61, -.79, x) + smooth(-.56, -.33, x) * (.053 + .062 * smooth(.10, -.10, z));
    return [x, mix(.055, high, lift) - .025 * r ** 4 + .007 * r * Math.sin(9 * a + i), z];
  }, { wrap: true });
}

/** The near twin curls one arm toward the cheek. The other reaches over that shoulder. */
function sleeper(c: Cast, seed: number, near: boolean): void {
  const rise = near ? .034 : .077;
  c.bar([[-.04, 0, 0], [0, 0, 0], [.058, rise * .25, 0], [.104, rise * .74, 0], [.133, rise * .99, 0], [.17, rise * .99, 0]],
    [.055, .078, .069, .073, .072, .046], 18, { flat: .95 });
  for (const side of [-1, 1]) {
    const s = side * .043, bent = (side > 0) === near, knee: V3 = [bent ? -.066 : -.088, bent ? .09 : .041, s * 1.2];
    c.stem([[.018, -.004, s], [-.025, knee[1] * .4, s * 1.12], knee, [knee[0] - .034, knee[1] * .5, s * 1.3],
      [-.132, -.027, s * 1.25], [-.154, -.018, s * 1.25], [-.166, .019, s * 1.29]], [.043, .041, .035, .032, .02, .022, .014], 16, {}, 2);
    const root: V3 = [.116, rise * .59, s];
    const [joint, end, tip]: [V3, V3, V3] = side < 0 ?
      [[.095, .074, -.097], [.131, .105, -.048], [-.26, -.12, 1]] :
      near ? [[.078, .008, .103], [.137, .038, .087], [.84, .48, -.31]] :
        [[.133, .043, .099], [.18, .113, .13], [.74, -.18, .67]];
    c.stem([root, lerp(root, joint, .6), joint, lerp(joint, end, .45), end], [.033, .028, .024, .022, .014], 17, {}, 2);
    const cheek = near && side > 0;
    hand(c, { root, joint, end, tip: norm(tip), face: cheek ? [0, -.3, -1] : [0, -1, 0], grip: cheek ? 'open' : 'soft', left: 1 }, side, .34, side > 0 ? 1 : 0);
  }
  const spec: HeadSpec = { look: 'greek', child: true, eyes: 'shut', seed };
  c.put([near ? .195 : .19, rise + (near ? .03 : .023), .009], basisFrom([1, rise * 5.6, .06], [0, near ? .97 : .5, 1]), .0007, () => {
    face(c, spec, { skin: c.paint }, false, false, true);
    hair(c, spec, 'curls', c.paint, false);
  });
}

/** Carry the sole and its two straps in the same frame as the foot. */
function sandal(c: Cast, leg: Limb): void {
  const up: V3 = [0, 1, 0];
  c.put(leg.end, [cross(up, leg.tip), up, leg.tip], 1, () => {
    c.put([0, -.084, .065], I3, [.052, 1, .139], () => {
      c.turn([[0, -.002], [1, -.002, 1], [1, .01, 1], [.94, .014, 1], [0, .014]], 20);
    });
    for (const [z, top] of [[.048, .006], [.113, -.035]] as const) {
      c.bar([[-.04, -.074, z], [-.032, top - .022, z], [0, top, z], [.032, top - .022, z], [.04, -.074, z]],
        [.007, .007, .007, .007, .007], 5);
    }
  });
}

/** Cloth sweeping across the near thigh and pooling beside the sandals. Both edges turn back into the stone. */
function mantle(c: Cast): void {
  c.grid(9, 20, (i, j) => {
    const t = i / 8, u = j / 19, sweep = .54 * (1 - t) ** 2 + .1 * t;
    const x = mix(.14, .522, u) - .06 * t - .105 * u * t ** 3, y = .064 + t * mix(.451, .366, u);
    const rim = Math.max(smooth(.14, 0, u), smooth(.86, 1, u));
    const z = mix(.288, mix(.238, .128, u), t) + .021 * Math.sin(29 * (u + sweep * (.45 - u))) - .105 * rim - .076 * t ** 8;
    return [x, y, z];
  });
}

/** Bend one elbow over the higher knee and plant the opposite hand on the ledge. */
function seated(c: Cast, b: Bones): Bones {
  const [right, left] = b.arms, [far, near] = b.legs;
  if (!right || !left) return b;
  const reach = (limb: Limb, joint: V3, end: V3, tip: V3): Limb => ({ ...limb, joint, end, tip: norm(tip) });
  const legs: [Limb, Limb] = [
    reach(far, [-.122, .537, .351], [-.129, .084, .269], [-.15, 0, 1]),
    reach(near, [.106, .488, .371], [.134, .084, .319], [.13, 0, 1]),
  ];
  const arms: Limb[] = [
    { ...reach(right, [-.145, .686, .414], [-.073, .456, .494], [.42, -.92, .02]), face: [0, 0, -1] },
    { ...reach(left, [.376, .65, -.036], [.32, .35, -.20], [.87, -.145, -.47]), face: [-.15, -1, -.28], grip: 'open' },
  ];
  // The chiton covers both thighs. A continuous taper runs inside each fold to the ankle.
  legs.forEach((leg, i) => {
    sandal(c, leg);
    c.bar([leg.root, lerp(leg.root, leg.joint, .68), leg.joint, lerp(leg.joint, leg.end, .34), leg.end],
      [.063, .057, .049, .041, .026], 16, { front: [1, 0, 0] });
    foot(c, leg, i === 0 ? -1 : 1, 1, 0);
  });
  arms.forEach((l, i) => {
    c.stem([lerp(b.neck, l.root, .71), l.root, lerp(l.root, l.joint, .45), lerp(l.root, l.joint, .86),
      l.joint, lerp(l.joint, l.end, .24), lerp(l.joint, l.end, .7), l.end],
      [.054, .061, .049, .036, .035, .041, .029, .023], 18, { front: l.face }, 2);
    hand(c, l, i === 0 ? -1 : 1);
  });
  return { ...b, legs, arms };
}

export const latona: Maker = (c, w, told) => {
  const { spec, paints } = readFigure(w.list.join(' '), told.sample, told.seed);
  c.use(paints.skin);
  // The object includes a continuous marble slab above the museum pedestal.
  board(c, [-.835, 0, -.3935], [.835, .069, .3935], .007, .13);
  c.put([.506, .06, -.034], I3, 1, () => { rock(c, .623, .304, .593, told.seed); });
  bedding(c);
  c.put([-.518, .171, .071], rotY(-9), 1, () => { sleeper(c, told.seed + 101, true); });
  c.put([-.615, .177, -.072], rotY(5), 1, () => { sleeper(c, told.seed + 202, false); });
  mantle(c);
  c.put([.295, .069, -.069], rotY(-52), .84, () => {
    const b = seated(c, bones(spec.stance, spec.arms, spec)), body = flesh(b, spec.build ?? {});
    const cloth = { q: Math.max(c.fine, .56), seed: spec.seed, deep: .017, folds: 'pleat' as const };
    robe(c, body, { ...cloth, arms: false, grow: .014, hem: .345, cling: .35, taut: .38 });
    kneeling(c, body, { ...cloth, seed: spec.seed + 7, grow: .023, hem: .05 });
    c.put([0, 0, b.pelvis[2] - .02], I3, 1, () => { rock(c, .62, .4, .5, spec.seed); });
    if (!spec.head) return;
    const h = spec.head, lean = h.tilt ? tilt(...h.tilt) : I3;
    const head: HeadSpec = { look: h.look, seed: spec.seed, female: true, eyes: 'low' };
    c.put(headAt(b, lean), lean, .001, () => {
      face(c, head, { skin: c.paint }, false, false, true);
      hair(c, head, h.hair, c.paint, false);
    });
  });
};
