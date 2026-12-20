/**
 * The armours for man and horse of the Arms and Armor Court, each as itself: one geometry in metres, hooves on y = 0, facing +X, the horse's
 * middle over the origin. Horse, bard, saddle, rider, reins, stirrups and lance are built apart and merged. The Freyberg armour (22874) is built
 * from The Met's photographs of it (docs/research/interior-images.md #95, #96, #97, #98 and #99); the horse's body is the sculpture kit's
 * (../sculpture/horse/horse.ts), in this kit's frame and pose. The armour for man and horse 35739 (its man 23198, Kunz Lochner, 1548) is built from
 * The Met's photographs of it, of its rider standing, and of the court in 2025 (docs/research/interior-images.md #100, #101, #102, #103, #104 and #105).
 */
import { Matrix4, Vector3 } from './vec.js';
import { HORSE_ROLES, horseBody } from '../sculpture/horse/horse.js';
import { crinet, saddle } from './bard.js';
import { peytral } from './peytral.js';
import { crupper } from './crupper.js';
import type { Bard } from './bard.js';
import { man, topOf } from './figure.js';
import type { Suit } from './figure.js';
import { horseJoints, horseLofts } from './horse.js';
import { fitTo } from './wrap.js';
import type { HorsePose } from './horse.js';
import { ringPoint } from './loft.js';
import { palette } from './roles.js';
import { riding, trunkMatrix } from './rig.js';
import type { Pose } from './rig.js';
import { Sculpt } from './sculpt.js';
import type { Built, Level, Palette } from './sculpt.js';
import { shaffron } from './shaffron.js';
import { BRIGHT, GERMAN, LOCHNER, LOCHNER_COLOURS, MILANESE, WORKED } from './riders.js';
import { tack } from './tack.js';

export interface Mounted {
  readonly id: number;
  readonly title: string;
  /** The rider's armour, and its height standing (helmet top to sole), in metres. */
  readonly suit: Suit;
  readonly riderHeight: number;
  readonly bard: Bard;
  readonly pose: HorsePose;
  /** The tail's hair, where it is not the horse body's own brown (35739, DT271714: near black). */
  readonly hair?: string;
  readonly colours: Palette;
  /** The reins' role (leather, or steel for a chain), and whether the rider carries a lance. */
  readonly reins: string;
  readonly lance: boolean;
  /** How much further out to his right, and forward, a rider who carries a lance holds it than the riding pose does, if not `OUT`: metres in his frame, x to his left, z forward. */
  readonly grip?: readonly [number, number, number];
  /** True draws the far form's etched bands as their mean tone on each plate's coarse grid, with no grid lines of their own (Sculpt `meanBands`). */
  readonly meanFarBands?: boolean;
  /** The far form's colours multiplied by part, where its coarse grid reads lighter than the mid form at the hand-over (`tone`). */
  readonly farTones?: Readonly<Record<string, number>>;
  /** How the rider sits, where it differs from the kit's riding pose: the trunk's lean and the head's nod (radians), the left knee and ankle. */
  readonly seat?: {
    /** How much further forward than the kit's seat the rider sits, metres. */
    readonly forward?: number;
    readonly lean: number;
    readonly pitch: number;
    /** The head's turn to the rider's left on the trunk, and the trunk's own turn to his left about the spine, radians. */
    readonly yaw?: number;
    readonly twist?: number;
    readonly knee: readonly [number, number, number];
    readonly ankle: readonly [number, number, number];
    /** The hands on the reins: the left elbow, wrist and knuckles; the right arm mirrors it, unless the rider carries a lance. */
    readonly reins?: readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
  };
}

/**
 * The kit's riding pose, with the trunk, head and legs as `seat` gives them; the right leg mirrors the left. A rider who carries a lance holds it in
 * his right fist as the riding pose does, kept where that pose puts it beside the horse's neck however his trunk turns, and `out` further out to
 * his right, so that the shaft clears the saddle and the horse's barrel.
 */
/**
 * How much further out to his right a seated rider holds his lance than the riding pose does: 13 cm, the least that keeps the shaft 8 mm clear of
 * the saddle's flap and the sabaton by his stirrup, as 22874 measured at 1 cm steps (./mounted.test.ts holds 5 mm).
 */
const OUT = new Vector3(-0.13, 0, 0);

function seated(seat: Mounted['seat'], lance: boolean, out = OUT): Pose {
  const base = riding();
  if (seat === undefined) return base;
  const knee = new Vector3(...seat.knee);
  const ankle = new Vector3(...seat.ankle);
  const mirror = (p: Vector3): Vector3 => new Vector3(-p.x, p.y, p.z);
  const left = { ...base.left, knee, ankle };
  const right = { ...base.right, knee: mirror(knee), ankle: mirror(ankle) };
  const head = { yaw: seat.yaw ?? base.head.yaw, pitch: seat.pitch };
  const twist = seat.twist ?? 0;
  if (seat.reins === undefined) return { ...base, lean: seat.lean, twist, head, left, right };
  const [elbow, wrist, knuckle] = seat.reins.map((p) => new Vector3(...p));
  if (elbow === undefined || wrist === undefined || knuckle === undefined) throw new Error('the reins need an elbow, a wrist and the knuckles');
  // The hands stay on the reins as the trunk turns: their places are given as if it did not, so each is turned back by the trunk's turn.
  const unturn = new Matrix4().makeRotationY(-twist);
  const back = (p: Vector3): Vector3 => p.clone().applyMatrix4(unturn);
  return {
    ...base,
    lean: seat.lean,
    twist,
    head,
    left: { ...left, elbow: back(elbow), wrist: back(wrist), knuckle: back(knuckle) },
    right: lance
      ? { ...right, elbow: back(base.right.elbow.clone().add(out.clone().multiplyScalar(0.6))), wrist: back(base.right.wrist.clone().add(out)), knuckle: back(base.right.knuckle.clone().add(out)) }
      : { ...right, elbow: back(mirror(elbow)), wrist: back(mirror(wrist).add(new Vector3(0, -0.01, -0.03))), knuckle: back(mirror(knuckle).add(new Vector3(0, -0.01, -0.03))), curl: base.left.curl, thumb: mirror(base.left.thumb) },
  };
}

export const MOUNTED: readonly Mounted[] = [
  {
    id: 22874,
    title: 'Armor for Man and Horse Presumably Made for Baron Pankraz von Freyberg',
    suit: GERMAN,
    riderHeight: 1.75,
    bard: { shaffron: { spike: 'star', cheeks: true, curl: false }, crinet: { count: 10, reach: 1.15, mail: true }, peytral: { bosses: true, scallop: true, flare: 1 }, crupper: 'straps', flanchards: false, banded: false, rivets: true, rivetRole: 'steel', cloth: 'saddle', edging: 'velvet' },
    // The head and neck as horse-1 fitted them to the Freyberg photograph (2026-12-17): the poll 8 cm forward and 2 cm up, the head bent 4° at
    // the poll, turned 45° to the horse's left, 0.63 m from poll to chin.
    pose: { raised: -1, lift: 1, tuck: 0.2, head: { poll: [0.94, 2.23], bend: (4 * Math.PI) / 180, turn: Math.PI / 4, length: 0.63 } },
    colours: BRIGHT,
    reins: 'plated',
    // The court's photographs show its rider with a lance upright in his right fist (docs/research/interior-images.md #P7 and #27), though The
    // Met's own photographs of the object show none.
    lance: true,
    // Leaning forward over the reins, the trunk turned 26° to his left (the breastplate seen nearly square in DT271706) and the head 9° back
    // from it, bowed; the knee out to the side over the horse's barrel and a little forward of the hip, the foot
    // under it; the hands 0.3 m before the elbows on the reins over the withers (DT271706 overlaid on the render).
    seat: { lean: 0.2, pitch: 0.12, yaw: -0.15, twist: 0.45, knee: [0.34, 0.615, 0.1], ankle: [0.32, 0.2, 0.05], reins: [[0.27, 1.1, 0], [0.15, 1.06, 0.25], [0.11, 1.03, 0.33]] },
  },
  {
    id: 35739,
    title: 'Armor for Man and Horse',
    suit: LOCHNER,
    riderHeight: 1.75,
    bard: {
      // Its bridle the reins' olive cloth (DP272451).
      shaffron: { spike: 'boss', cheeks: true, curl: true, ears: 1.25, lip: 0.075, bridle: 'rein' },
      crinet: { count: 8, reach: 1.15, mail: true },
      peytral: { bosses: false, scallop: false, flare: 1.1, drop: 0.13, medallions: true, wrap: true },
      crupper: 'skirted',
      flanchards: true,
      banded: true,
      field: true,
      roped: true,
      rivets: true,
      rivetRole: 'steel',
      cloth: 'saddle',
      edging: 'velvet',
      panel: { from: -0.2, to: 0.03, reach: 1.2, channels: false, bolster: true },
    },
    // The left foreleg raised as high as the Freyberg horse's: so the court's photographs of 2025 show it (interior-images.md #104 and #105, the parade
    // from the front left and from the balcony), its knee a quarter to a third of the way down from the peytral's edge to the floor. They win over
    // DT271714, whose camera fit would have the right one raised.
    pose: { raised: -1, lift: 1, tuck: 0.2, head: { poll: [0.96, 2.03], bend: -0.06, turn: 0.1, length: 0.63, sink: 0.15 } },
    hair: '#1a1714',
    colours: LOCHNER_COLOURS,
    reins: 'broad',
    lance: true,
    // The lance held 3 cm further back than the riding pose holds it: at `OUT` alone its shaft passes through the peytral's right wing, which flares
    // wider than 22874's. 3 cm, at 1 cm steps, is the least that keeps it 8 mm clear (9.1 mm, of the sabaton by his stirrup; ./lochner.test.ts holds
    // 5 mm), and the court's photographs show the lance passing by the peytral's rear edge (docs/research/interior-images.md #104).
    grip: [-0.13, 0, -0.03],
    // Its far form, drawn from 12 m out, keeps no grid lines for its many bands and draws them as their mean tone: 4,021 triangles, against
    // 22874's 4,325, where its bands as stripes made it 7,221 before a run's rows lay at its lames' boundaries (src/model/mmw/mmw.test.ts holds
    // the wing's 500,000).
    meanFarBands: true,
    // Its far peytral and crupper read lighter than its mid form's etched grey at the hand-over, 12 m: each part's tone matched to the mid
    // form's in the court's render, the light of each within 1%, under the court's overhead as the page draws it (work unit 35, the parade's
    // pass: far over mid 1.002 and 1.004). Under the photographs' skylight and lamps, brighter than white, 0.645 and 0.765 matched it (the
    // court-colour pass), and under the page's own they left it at 0.608 and 0.771.
    farTones: { peytral: 0.94, crupper: 0.95 },
    seat: { forward: 0.08, lean: 0.12, pitch: 0.1, yaw: -0.1, twist: 0.3, knee: [0.34, 0.615, 0.1], ankle: [0.32, 0.2, 0.05], reins: [[0.22, 1.06, -0.02], [0.12, 1.0, 0.22], [0.08, 0.98, 0.3]] },
  },
  {
    id: 35772,
    title: 'Armor for Man and Horse',
    suit: MILANESE,
    riderHeight: 1.75,
    bard: { shaffron: { spike: 'twist', cheeks: true, curl: true }, crinet: { count: 12, reach: 1.35, mail: false }, peytral: { bosses: false, scallop: true, flare: 0.8 }, crupper: 'plate', flanchards: true, banded: true, rivets: true, cloth: 'saddle', edging: 'strap' },
    pose: { raised: 1, lift: 0.7, tuck: 0.6 },
    colours: WORKED,
    reins: 'steel',
    lance: true,
  },
];

/** Builds one armour for man and horse. */
export function mountedArmour(piece: Mounted, overrides: Palette = {}, level: Level = 'near'): Built {
  const sc = new Sculpt('steel', level);
  sc.meanBands = piece.meanFarBands === true;
  // The horse's body is the sculpture kit's (./body/horse), built on this kit's joints and lofts, which the bard is laid on.
  const lofts = horseLofts(piece.pose);
  const hair = HORSE_ROLES['hair'];
  const body = horseBody({ joints: horseJoints(piece.pose), lofts }, level, piece.hair === undefined || hair === undefined ? {} : { hair: { ...hair, colour: piece.hair } });
  sc.mergeFinished(body, 'coat', body.partRanges, 'horse ');
  // The fitted plates stand clear of the body itself: its trunk, neck and forelegs.
  // Each triangle gives its corners, its edges' middles and its middle, so that the surface is sampled more closely than its vertices.
  const position = body.mesh.position;
  const index = body.mesh.index;
  const ranges = ['trunk', 'neck', 'foreL', 'foreR'].flatMap((name) => body.partRanges[name] ?? []);
  const vertex = (i: number): Vector3 => new Vector3(position[3 * i] ?? 0, position[3 * i + 1] ?? 0, position[3 * i + 2] ?? 0);
  const surface: Vector3[] = [];
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [index[k] ?? 0, index[k + 1] ?? 0, index[k + 2] ?? 0];
    if (!ranges.some(([from, to]) => a >= from && a < to)) continue;
    const [p, q, r] = [vertex(a), vertex(b), vertex(c)];
    surface.push(p, p.clone().add(q).multiplyScalar(0.5), p.clone().add(r).multiplyScalar(0.5), q.clone().add(r).multiplyScalar(0.5), p.clone().add(q).add(r).multiplyScalar(1 / 3));
  }
  fitTo(lofts, surface);
  shaffron(sc, lofts, piece.bard);
  crinet(sc, lofts, piece.bard);
  // The fitted peytral stands 3 cm clear of each foreleg's elbow (a ball 16 cm round it) and forearm (10 cm round it at the elbow, 7 at the knee).
  const forelegs = horseJoints(piece.pose).map((j) => [new Vector3(j.fore.elbow[0], j.fore.elbow[1], j.foreZ), new Vector3(j.fore.knee[0], j.fore.knee[1], j.foreZ)] as const);
  const clearLegs = (p: Vector3): void => {
    for (const [elbow, knee] of forelegs) {
      const along = knee.clone().sub(elbow);
      const s = Math.min(1, Math.max(0, p.clone().sub(elbow).dot(along) / along.lengthSq()));
      const axis = elbow.clone().addScaledVector(along, s);
      const reach = (s === 0 ? 0.16 : 0.1 - 0.03 * s) + 0.03;
      const out = p.clone().sub(axis);
      out.y = 0;
      const d = p.distanceTo(axis);
      if (d < reach && out.lengthSq() > 1e-8) p.addScaledVector(out.normalize(), reach - d);
    }
  };
  peytral(sc, piece.bard, lofts, clearLegs);
  crupper(sc, lofts, piece.bard);
  saddle(sc, lofts, piece.bard);
  const pose = seated(piece.seat, piece.lance, piece.grip === undefined ? OUT : new Vector3(...piece.grip));
  const k = piece.riderHeight / topOf(piece.suit);
  // The rider faces +X and sits with the fork of the body on the saddle's seat.
  const forward = 0.03 + (piece.seat?.forward ?? 0);
  const seat = ringPoint(lofts.trunk.ring(forward), 0, 0.034).y;
  const matrix = new Matrix4()
    .makeTranslation(forward, seat - (piece.suit.trunk.fork + 0.03) * k, 0)
    .multiply(new Matrix4().makeRotationY(Math.PI / 2))
    .multiply(new Matrix4().makeScale(k, k, k));
  sc.merge(man(piece.suit, pose, level, sc.meanBands), matrix);
  // The hands lean with the trunk (./figure.ts `man`).
  const waist = piece.suit.trunk.waist;
  const lean = trunkMatrix(pose, waist);
  tack(
    sc,
    piece,
    lofts,
    pose,
    (p) => p.clone().applyMatrix4(matrix),
    (p) => p.clone().applyMatrix4(lean).applyMatrix4(matrix),
  );
  const built = sc.finish(palette({ ...piece.colours, ...overrides }));
  if (level === 'far') for (const [part, factor] of Object.entries(piece.farTones ?? {})) tone(built, part, factor);
  return built;
}

/** Multiplies the colour of every vertex of `built`'s part `name` by `factor` (Mounted `farTones`). */
function tone(built: Built, name: string, factor: number): void {
  const part = built.partNames.indexOf(name);
  if (part < 0) throw new Error(`mountedArmour: no part "${name}" to tone; it has ${built.partNames.join(', ')}.`);
  for (let k = 0; k < built.partOf.length; k++) {
    if (built.partOf[k] !== part) continue;
    for (let c = k * 3; c < k * 3 + 3; c++) built.colour[c] = (built.colour[c] ?? 0) * factor;
  }
}
