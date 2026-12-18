/**
 * The horse's wraps: the grids of rays that mesh its masses. The trunk is one straight tube along the body with a fan at the buttocks and one at
 * the breast; the neck a bent tube up the armour's neck loft; the head a tube from the poll to the muzzle with a fan over the muzzle's end; each
 * bone of each leg a straight tube with fanned ends; each hoof a tube down to its sole with a fan across the sole; the tail a tube down its
 * hair, whose locks are a displacement along the rays; the ears and the eyes small wraps of their own. Each wrap draws only the surface its
 * owners are nearest to, so the parts divide every joint between them.
 */
import type { Out } from '../out.js';
import { density } from '../out.js';
import { fanRows, path, span, square, tubeRows, turn } from '../rows.js';
import type { Row, TubePoint } from '../rows.js';
import { add, cross, lerp, mul, norm, sub } from '../vec.js';
import type { V3 } from '../vec.js';
import { debugName, wrap } from '../wrap.js';
import type { WrapOptions } from '../wrap.js';
import type { Beast } from './beast.js';
import { earOf, eyeBalls, eyeOf, headFrame } from './head.js';
import { tailShape } from './trunk.js';
import { soleOf } from './legs.js';
import type { Leg } from './legs.js';
import { ringAt, v3 } from './rig.js';
import type { HorseRig } from './rig.js';

type Extra = Partial<Pick<WrapOptions, 'claims' | 'cedes' | 'except' | 'displace' | 'mode' | 'margin' | 'shade'>>;

/**
 * A straight tube of rings from `a` to `c` with fanned caps, drawing the surface of `owners` in `region`'s field. `dense` (0 to 1) crowds the
 * rings toward both ends, where a leg's bone turns into its joints, at the cost of its straight middle (at 0.5 twice as close at the ends).
 */
function tube(out: Out, b: Beast, region: string, owners: readonly string[], a: V3, c: V3, front: V3, reach: readonly [number, number], rows: number, cols: number, caps: readonly [number, number], extra: Extra & { readonly dense?: number; readonly tilt?: number } = {}): void {
  const { dense = 0, tilt = 0, ...rest } = extra;
  const axis = norm(sub(c, a));
  const f = square(axis, front);
  const pts: TubePoint[] = span(0, 1, rows).map((t0) => {
    const t = t0 - (dense * Math.sin(2 * Math.PI * t0)) / (2 * Math.PI);
    return { o: lerp(a, c, t), axis, front: f, reach: reach[0] + (reach[1] - reach[0]) * t };
  });
  const name = owners[0] ?? region;
  wrap(out, { field: b.field(region), rows: tubeRows(pts, { start: caps[0], end: caps[1], tilt }), thetas: turn(cols), occluder: b.occluder, owners: b.owners(...owners), debug: debugName(out, name), ...rest });
}

export function horseWraps(out: Out, b: Beast, rig: HorseRig, legs: readonly Leg[]): void {
  const d = (n: number, far: number): number => density(out, n, far);
  const up: V3 = [0, 1, 0];

  out.part('trunk', () => {
    // The rings stop well inside the breast and the buttocks, so the caps' fans see the breast, the points of the shoulders, the buttocks and
    // the backs of the thighs from within, at a fair angle.
    // Rows crowded toward both ends, where the shoulder, elbow, stifle and flank are modelled; the barrel between is smooth and under the saddle.
    tube(out, b, 'trunk', ['trunk'], [-0.54, 1.13, 0], [0.54, 1.12, 0], up, [0.55, 0.55], d(25, 6), d(36, 10), [d(10, 3), d(10, 3)], { dense: 0.3 });
  });

  out.part('neck', () => {
    const l = rig.lofts.neck;
    // Its rows close together at the poll, where the crest turns into the poll's back (6 cm apart there, they bridged the turn in slivers).
    const ts = [0, 0.16, 0.32, 0.48, 0.64, 0.78, 0.88, 0.95, 1];
    const pts = path(
      ts.map((t) => v3(l.ring(t).c)),
      ts.map((t) => v3(l.ring(t).f)),
      ts.map((t) => 0.5 - 0.25 * t),
      d(15, 4),
    );
    // The crest's rounded end stands bare between its last ring and the poll's back, and no one's rays met it there (a crescent of
    // background from behind): the end's fan draws all its rays meet in a ball over the crest's end, whoever's masses are nearest
    // (by those it was the head's, whose rays cannot see it). Tried and dropped: a ring 5 cm past the loft's end (it drew the crest's end
    // edge-on).
    const na = norm(sub(v3(l.ring(1).c), v3(l.ring(0.95).c)));
    const nape = { c: add(add(ringAt(l, 1, 0), mul(na, 0.025)), mul(v3(l.ring(1).f), -0.035)), r: 0.06 };
    wrap(out, { field: b.field('neck'), rows: tubeRows(pts, { end: d(4, 1), endReach: 0.15 }), thetas: turn(d(30, 8)), occluder: b.occluder, owners: b.owners('neck'), claims: [nape], debug: debugName(out, 'neck') });
  });

  out.part('head', () => {
    const h = headFrame(rig);
    // The muzzle has its own finer wrap, for the nostrils and the lips: it alone draws inside a ball whose surface crosses the head 0.5 m down
    // from the poll (an owner with no masses draws only what it claims), and the head's tube cedes that ball.
    const muzzle = { c: h.p(1.1, -0.02, 0), r: 0.6 };
    // The far form has no eye wraps, so its head's tube draws the eyeballs too; the near form's cedes the eyes' sockets to their own wraps.
    const own = out.far ? ['head', 'eyeL', 'eyeR'] : ['head'];
    const sockets = out.far ? [] : [...eyeBalls(eyeOf(rig, -1)), ...eyeBalls(eyeOf(rig, 1))];
    // It starts 5 cm down from the poll, so its cap's rays meet the poll's top and the ears' roots steeply: begun just under the poll's top,
    // its rays ran along the top, under the ears' roots, and drew a pale wedge at each.
    tube(out, b, 'head', own, h.p(0.05, 0, 0), h.p(0.58, -0.01, 0), h.face, [0.26, 0.2], d(18, 5), d(36, 8), [d(4, 1), 0], { cedes: [muzzle, ...sockets] });
    // The muzzle's end is 5 cm past its last ring, so the end's fan sees the nostrils and the lips from inside; its rays reach 16 cm to the
    // nostrils' wings (at 10 they stopped short of the wider muzzle's and left a hole).
    tube(out, b, 'head', ['muzzle'], h.p(0.44, -0.02, 0), h.p(0.62, -0.02, 0), h.face, [0.16, 0.14], d(10, 3), d(22, 8), [0, d(7, 2)], { claims: [{ c: muzzle.c, r: muzzle.r + 0.002 }], margin: 0 });
    for (const sd of [-1, 1] as const) {
      const e = earOf(h, sd);
      out.as('coat', () => {
        // Its rays lean 30° toward the tip, so near the root they leave the poll's top steeply rather than run along it (square to the ear,
        // they grazed the poll round the root and folded there).
        tube(out, b, 'head', [sd < 0 ? 'earL' : 'earR'], add(e.root, mul(e.dir, -0.015)), add(e.root, mul(e.dir, 0.13)), norm(add(h.face, mul(h.side, sd * 0.35))), [0.07, 0.05], d(9, 2), d(14, 4), [0, d(3, 1)], { tilt: 0.52 });
      });
      if (!out.far) {
        const eye = eyeOf(rig, sd);
        out.as('coat', () => {
          // The socket, lids and fold: rows along the eye's long axis from 3.5 cm under its point, each a fan of rays across the eye, closest
          // over the lids and the fold. It alone draws inside the two balls round the eye, but for the eyeball.
          const ax = norm(cross(eye.out, eye.v));
          // Its rays reach 2 cm past the claim: toward the forehead the head curves away fast, and a ray tipped 52 degrees off the eye's
          // normal met it only 4.9 cm out, short of the 5.2 cm where the head's tube stops (a crack, white against the background).
          const vs = [-0.046, -0.038, -0.029, -0.022, -0.016, -0.0105, -0.005, 0.0005, 0.006, 0.0115, 0.017, 0.0225, 0.028, 0.034, 0.041, 0.049, 0.06, 0.073, 0.088];
          const rows: Row[] = span(-0.072, 0.072, 19).map((a) => ({ o: add(add(eye.c, mul(ax, a)), mul(eye.out, -0.035)), axis: ax, front: eye.out, tilt: 0, reach: 0.12 }));
          // Its claim reaches 8 mm past the balls the head's tube cedes: the tube's 2.8 cm cells sag and cut chords across the balls' rim, and at 3 mm a
          // crack opened between them where the head curves away toward the face.
          const claims = eyeBalls(eye).map((c) => ({ c: c.c, r: c.r + 0.008 }));
          wrap(out, { field: b.field('head'), rows, thetas: vs.map((v) => Math.atan2(v, 0.047)), open: true, occluder: b.occluder, owners: b.owners(sd < 0 ? 'socketL' : 'socketR'), claims, except: b.owners(sd < 0 ? 'eyeL' : 'eyeR'), margin: 0, debug: debugName(out, 'socket') });
        });
        out.as('eye', () => {
          // From just under the ring plane, so its rays reach the eyeball's thin corners (from 0.12 they missed them: holes).
          const rows: Row[] = fanRows(eye.c, eye.out, eye.l, span(-0.08, Math.PI / 2, 7), 0.06);
          wrap(out, { field: b.field('head'), rows, thetas: turn(20), occluder: b.occluder, owners: b.owners(sd < 0 ? 'eyeL' : 'eyeR'), margin: 0.002, debug: debugName(out, 'eye') });
        });
      }
    }
  });

  out.part('tail', () => {
    out.as('hair', () => {
      const l = rig.lofts.tail;
      const shape = tailShape(rig);
      // The dock and the hair's mass in one tube, its locks cut as grooves that twist a little as they fall, none at the dock; then each lock
      // out of its end with its own rope, its tip drawn by the end's fan.
      const pts = [v3(l.ring(0).c), ...shape.spine];
      const rows = tubeRows(path(pts, pts.map((): V3 => [-1, 0, 0]), pts.map(() => 0.2), d(18, 5)), { end: d(3, 1) });
      const top = 1.22;
      const displace = out.far
        ? undefined
        : (_j: number, _i: number, theta: number, _t: number, p: V3): number => {
            const fall = Math.min(1, Math.max(0, (top - p[1]) / 0.12));
            const v = Math.cos(9 * theta + 2.6 * (top - p[1]) + 0.7 * Math.sin(theta * 3 + p[1] * 9));
            return fall * 0.022 * (Math.sqrt((1 + v) / 2) - 0.62);
          };
      wrap(out, { field: b.field('tail'), rows, thetas: turn(d(27, 6)), occluder: b.occluder, owners: b.owners('tail'), displace, debug: debugName(out, 'tail') });
      for (const lock of shape.locks) {
        const lr = tubeRows(path(lock.pts, lock.out, lock.pts.map(() => 0.075), d(6, 2)), { end: d(2, 1) });
        wrap(out, { field: b.field('tail'), rows: lr, thetas: turn(d(7, 3)), occluder: b.occluder, owners: b.owners(lock.name), debug: debugName(out, lock.name) });
      }
    });
  });

  for (const leg of legs) {
    const s = leg.name.slice(-1);
    const r = leg.region;
    // The line between the coat and the hoof's wall: a ring square to the wall's lean just under the coronet's band, which the hoof's wrap
    // claims and the pastern's cedes (left to nearest-owner, the line wanders round the band and shows as teeth).
    const hoofAxis = norm(sub(soleOf(leg.hoof), leg.hoof.c));
    const ring = { c: add(leg.hoof.c, mul(hoofAxis, 0.508)), r: 0.5 };
    out.part(leg.name, () => {
      if (leg.hind) {
        // The gaskin's wrap starts a little above the stifle and reaches far at its top, to draw the hamstrings' lower part behind it.
        tube(out, b, r, [`gaskin${s}`], add(leg.middle.a, mul(leg.middle.dir, -0.06)), leg.middle.b, leg.middle.front, [0.3, 0.15], d(13, 3), d(24, 6), [d(2, 1), d(2, 1)], { dense: 0.5 });
        tube(out, b, r, [`hcannon${s}`], leg.cannon.a, leg.cannon.b, leg.cannon.front, [0.16, 0.12], d(13, 3), d(16, 5), [d(3, 1), d(2, 1)], { dense: 0.5 });
        tube(out, b, r, [`hpastern${s}`], leg.pastern.a, leg.pastern.b, leg.pastern.front, [0.13, 0.1], d(6, 2), d(16, 5), [d(3, 1), d(2, 1)], { cedes: [ring] });
      } else {
        tube(out, b, r, [leg.name], leg.middle.a, leg.middle.b, leg.middle.front, [0.24, 0.12], d(11, 3), d(24, 6), [d(2, 1), d(2, 1)], { dense: 0.5 });
        tube(out, b, r, [`cannon${s}`], leg.cannon.a, leg.cannon.b, leg.cannon.front, [0.13, 0.12], d(11, 3), d(16, 5), [d(3, 1), d(2, 1)], { dense: 0.5 });
        tube(out, b, r, [`pastern${s}`], leg.pastern.a, leg.pastern.b, leg.pastern.front, [0.13, 0.1], d(6, 2), d(16, 5), [d(3, 1), d(2, 1)], { cedes: [ring] });
      }
    });
    out.part(`hoof ${leg.name}`, () => {
      out.as('hoof', () => {
        const h = leg.hoof;
        // Rings square to the hoof's way down, their middles leaning to the toe with the wall: a standing hoof's last ring lies along the
        // ground (which hides its sole); a raised hoof shows its sole, drawn by a fan from far enough back that its rays spread over all of it.
        // The hoof draws below the coronet's line and 2 mm past it (none past its own masses), so the coat and the hoof overlap by a hair, not
        // by the margin's band, where the two colours would fight.
        const a = add(add(h.c, mul(h.down, -0.03)), mul(h.toe, 0.008));
        const e = add(soleOf(h), mul(h.down, h.standing ? -0.0005 : -0.03));
        // Never coarser than 4 rings of 14 rays but on the far form: the mid form's 2 of 9 left a standing hoof a wedge of a few triangles.
        const pts: TubePoint[] = span(0, 1, out.far ? d(6, 2) : Math.max(4, d(6, 2))).map((t) => ({ o: lerp(a, e, t), axis: h.down, front: h.toe, reach: 0.14 }));
        wrap(out, { field: b.field(r), rows: tubeRows(pts, { end: h.standing ? 0 : d(10, 2) }), thetas: turn(out.far ? d(22, 6) : Math.max(14, d(22, 6))), occluder: b.occluder, owners: b.owners(leg.hind ? `hhoof${s}` : `hoof${s}`), claims: [{ c: ring.c, r: ring.r + 0.002 }], margin: 0, debug: debugName(out, `hoof${leg.name}`) });
      });
    });
  }
}
