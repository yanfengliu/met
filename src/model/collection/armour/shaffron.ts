/**
 * The shaffron (./bard.ts `Bard`), laid on the horse's head (horse.ts `HorseLofts`) clear of the head's own surface (./head-surface.ts): its main
 * plate, rondel and spike, eye and ear guards and cheek plates.
 */
import { Vector3 } from './vec.js';

import { boss, mirrorList } from './bard.js';
import type { Bard } from './bard.js';
import { bump, smooth, span, step } from './curve.js';
import { ribbon, rivets } from './fittings.js';
import { clearHead } from './head-surface.js';
import { headward } from './horse.js';
import type { HorseLofts } from './horse.js';
import { along, plate, ringNormal, ringPoint } from './loft.js';
import { etched } from './roles.js';
import { ETCHED } from './sculpt.js';
import type { Sculpt } from './sculpt.js';

/** The shaffron, on the head: the main plate with its medial ridge, arched over each eye and flared over the nostrils, the rondel and its spike, ear guards and cheek plates. */
export function shaffron(sc: Sculpt, h: HorseLofts, b: Bard): void {
  sc.part('shaffron', () => {
    const us = mirrorList([0, 0.05, 0.2, 0.4, 0.6, 0.78, 0.9, 1]);
    // The plate's edge: over the brow 52° either side of the face, narrowed to 27° from just above the eyes (horse-1's eye is at 0.38 of the
    // head, 70° from the face: ../body/horse/head.ts EYE_T, EYE_A) to just under them, where the plate down the nose starts 60° wide with a
    // level top edge, and flared to 86° over the nostrils, as DT271706 shows it: the eye and the face round it bare, under the crown plate.
    const field = b.field === true;
    // Etched in the field (35739), one plate whose outline narrows and widens smoothly, as a plate beaten to the head does (DT271714).
    const reach = (t: number): number =>
      field ? 0.9 - 0.28 * step(0.2, 0.32, t) + 0.43 * step(0.42, 0.55, t) + 0.45 * step(0.7, 0.9, t) : 0.9 - 0.42 * step(0.22, 0.3, t) + 0.57 * step(0.43, 0.47, t) + 0.45 * step(0.76, 0.88, t);
    const warp = (t: number, u: number): readonly [number, number] => [t + (field ? 0.035 * Math.max(0, 1 - Math.abs(u) / 0.7) * smooth((t - 0.89) / 0.075) : 0), u * reach(t)];
    // The medial ridge, the flange standing out over each eye, and the lip over the nose; all laid outside horse-1's head by the head-surface
    // table (./head-surface.ts), which the plate clears by its own offset.
    const lay = (t: number, u: number): number =>
      clearHead(t, u * reach(t), 0.01 + (field ? 0.026 * (1 - smooth((t + 0.03) / 0.25)) * (1 - u * u) + 0.006 * Math.max(0, 1 - Math.abs(u) / 0.25) + 0.008 * Math.max(0, 1 - Math.abs(u) / 0.06) : 0) + (b.banded && !field ? 0.012 * Math.max(0, 1 - Math.abs(u) / 0.2) : b.banded ? 0 : 0.02 * (1 - u * u) + 0.005 * Math.max(0, 1 - Math.abs(u) / 0.12)) + (b.shaffron.curl ? (b.shaffron.lip ?? 0.032) * smooth((t - 0.84) / 0.09) : 0.03 * smooth((t - 0.86) / 0.1)));
    const ts = field ? [...span(-0.03, 0.825, 20), 0.86, 0.89, 0.93, 0.965] : [-0.03, 0.03, 0.1, 0.17, 0.22, 0.26, 0.3, 0.35, 0.39, 0.42, 0.435, 0.465, 0.5, 0.56, 0.68, 0.78, 0.84, 0.89, 0.93, 0.965];
    plate(sc, {
      loft: h.head,
      ts,
      as: us,
      warp,
      off: lay,
      // Unbanded (DT271706): a border band down each edge, and the plate down the nose etched across its middle with large foliage.
      // Etched all over (35739): panels down each side of the medial ridge, a band across every sixth of the head.
      role: (t, u) => (field ? (Math.abs(u) < 0.05 || Math.abs(u) > 0.9 ? undefined : etched(`face ${u < 0 ? 'left' : 'right'} ${String(Math.floor(t / 0.055))}`, 'field')) : b.banded ? ((Math.abs(u) > 0.6 && Math.abs(u) < 0.78) || Math.abs(u) < 0.05 || (t > 0.78 && t < 0.84) ? ETCHED : undefined) : Math.abs(u) >= 0.78 ? ETCHED : t > 0.5 && t < 0.84 && Math.abs(u) < 0.6 && Math.abs(u) > 0.05 ? etched(u < 0 ? 'face left' : 'face right') : undefined),
      edge: field ? 0.008 : 0.006,
      roll: field ? 0.006 : 0.003,
      roped: field ? 150 : 0,
      // In the field the grid is fine enough as given: splitting its cells where the surface turns would double them.
      ...(field ? { refine: false } : {}),
      farRows: 5,
      farColumns: 5,
    });
    // The rondel on the forehead and its spike, which stands up between the ears.
    const centre = ringPoint(h.head.ring(0.1), 0, clearHead(0.1, 0, 0.02));
    const up = h.face.clone().addScaledVector(h.axis, -0.9).normalize();
    if (field) {
      rondel(sc, h);
      for (const side of [-1, 1]) eyeFlange(sc, h, side);
    }
    else boss(sc, centre, up, 0.04, 0.014);
    if (b.shaffron.spike === 'twist') sc.tube([centre, centre.clone().addScaledVector(up, 0.06), centre.clone().addScaledVector(up, 0.12)], [0.012, 0.008, 0.002], 6);
    if (b.shaffron.spike === 'star') {
      const tip = centre.clone().addScaledVector(up, 0.1);
      sc.tube([centre, tip], [0.007, 0.005], sc.far ? 3 : 5);
      // A star of six points across the head, on the stalk.
      const at = (k: number, r: number): Vector3 => {
        const a = (k * Math.PI) / 6;
        return tip
          .clone()
          .addScaledVector(up, Math.cos(a) * r)
          .addScaledVector(h.side, Math.sin(a) * r);
      };
      for (let k = 0; k < 12; k += 2) {
        const kite = [tip, at(k - 1, 0.017), at(k, 0.046), at(k + 1, 0.017)];
        sc.polygon(kite);
        sc.polygon([...kite].reverse());
      }
    }
    if (b.rivets) rivets(sc, h.head, [0.05, 0.16, 0.42, 0.52, 0.62, 0.72].flatMap((t) => [[t, -0.9] as const, [t, 0.9] as const]), (t, u) => lay(t, u) + 0.003, warp, undefined, b.rivetRole);
    if (b.shaffron.spike === 'star') {
      // The rondel on the forehead above the eyes: a six-pointed star, domed, with a spike standing out of its middle (DT271706).
      const ring = h.head.ring(0.27);
      // On the face plate's crown there: the plate stands 3.5 cm off the head down its middle.
      const mid = ringPoint(ring, 0, clearHead(0.27, 0, b.banded ? 0.018 : 0.04));
      const out = ringNormal(ring, 0);
      const down = h.axis.clone().addScaledVector(out, -h.axis.dot(out)).normalize();
      const across = new Vector3().crossVectors(out, down);
      const tipAt = (k: number, r: number, lift: number): Vector3 => {
        const a = (k * Math.PI) / 6;
        return mid.clone().addScaledVector(down, Math.cos(a) * r).addScaledVector(across, Math.sin(a) * r).addScaledVector(out, lift);
      };
      const top = mid.clone().addScaledVector(out, 0.012);
      for (let k = 0; k < 12; k += 2) {
        const kite = [top, tipAt(k - 1, 0.02, 0.008), tipAt(k, 0.055, -0.002), tipAt(k + 1, 0.02, 0.008)];
        sc.polygon(kite);
        sc.polygon([...kite].reverse());
      }
      sc.tube([mid, top.clone().addScaledVector(out, 0.004), top.clone().addScaledVector(out, 0.05)], [0.011, 0.009, 0.001], sc.far ? 4 : 10);
    }
    // The ear guards: a steel tube over each ear's root.
    for (const side of [-1, 1]) {
      const base = h.poll.clone().addScaledVector(h.axis, 0.03).add(headward(h, -0.02, side * 0.062));
      // Along the horse's ear, 18 cm from its root (horse-1's body: its ears' tips 16 cm over the poll).
      const tip = base.clone().addScaledVector(h.axis, -0.18).add(headward(h, 0.02, side * 0.018));
      const ear = along(
        [
          [0, base.x, base.y, base.z],
          [1, tip.x, tip.y, tip.z],
        ],
        [
          [0, 0.036, 0.034, 0.03],
          [1, 0.012, 0.01, 0.01],
        ],
        h.side,
        h.face,
      );
      // A cup round the ear's root flaring out toward its rim, open in front so that the ear shows, its rim etched (DT271706).
      plate(sc, {
        loft: ear,
        // In the field (35739): a cup round the ear's root and up its back, open in front so that the ear shows, flaring and fluted in a twist,
        // its rim cut aslant from the front low to a point high at the back (DT271714).
        ts: field ? span(0.03, 1, 11) : [0.04, 0.18, 0.32, 0.45, 0.55].map((t) => t * Math.min(1.5, b.shaffron.ears ?? 1)),
        as: field ? span(0.9, 2 * Math.PI - 0.9, 19) : span(0.75, 2 * Math.PI - 0.75, 11),
        ...(field ? { warp: (t: number, a: number) => [0.03 + (t - 0.03) * (0.55 + 0.4 * ((1 - Math.cos(a)) / 2) ** 2), a] as const } : {}),
        off: field
          ? (t, a) => 0.004 + 0.016 * (t / 0.95) ** 1.4 + 0.0025 * Math.cos(5 * a + 9 * t)
          : (t) => 0.006 + 0.042 * (b.shaffron.ears ?? 1) * Math.max(0, (t - 0.04) / (0.51 * (b.shaffron.ears ?? 1))) ** 1.6,
        role: (t) => (field || t <= 0.5 ? undefined : ETCHED),
        edge: field ? 0.004 : 0.004,
        edges: 'elr',
        roll: field ? 0.003 : 0.0025,
        farRows: 2,
        farColumns: 4,
      });
    }
    // The bridle: a cheek strap down each side of the face behind the plate's edge to the bit, and a noseband under the plate's flare.
    const bridle = b.shaffron.bridle ?? 'leather';
    sc.as(bridle, () => {
      for (const side of [-1, 1]) {
        const ts = span(0.02, 0.86, sc.far ? 4 : 12);
        // From behind the ear, under the crown plate behind the eye, forward to the bit at the mouth's corner (DT271706).
        const angle = (t: number): number => side * (1.95 - 0.25 * smooth((t - 0.3) / 0.5));
        ribbon(
          sc,
          ts.map((t) => ringPoint(h.head.ring(t), angle(t), clearHead(t, angle(t), 0.006))),
          ts.map((t) => ringNormal(h.head.ring(t), angle(t))),
          0.024,
          bridle,
          0.003,
        );
      }
      const band = h.head.ring(0.8);
      const as = span(0.95, 2 * Math.PI - 0.95, sc.far ? 5 : 15);
      ribbon(
        sc,
        as.map((a) => ringPoint(band, a, clearHead(0.8, a, 0.006))),
        as.map((a) => ringNormal(band, a)),
        0.026,
        bridle,
        0.003,
      );
    });
    if (b.shaffron.cheeks) {
      // The crown plates: one each side over the brow and the side of the head from the ear down, its lower edge a long curve from the face's
      // front over the eye, down behind it and up again to the back; flaring out from the brow down, so that its edge stands over the eye as a
      // guard; rounded at its corners, bordered, rolled and riveted (DT271706).
      for (const side of [-1, 1]) {
        const places = field ? span(0.8, 2.58, 31) : [0.8, 0.95, 1.15, 1.35, 1.55, 1.75, 1.95, 2.15, 2.35, 2.5, 2.58];
        // Its lower edge: 0.36 of the head at the front, just over the eye's upper lid (0.3) across it, 0.43 behind it, 0.36 at the back.
        const lower = (a: number): number => 0.3 + 0.06 * (1 - smooth((Math.abs(a) - 0.8) / 0.2)) + 0.13 * smooth((Math.abs(a) - 1.5) / 0.3) - 0.07 * smooth((Math.abs(a) - 2.2) / 0.38);
        const flare = (t: number, a: number): number => 0.012 + 0.028 * smooth((t - 0.06) / 0.3) * smooth((Math.abs(a) - 0.8) / 0.3);
        // The grid's rows run 0 to 0.42 down the plate; each column's are drawn up to its lower edge, the corners rounded in.
        const cheek = (t: number, a: number): readonly [number, number] => [(t * lower(a)) / 0.42, a * (1 - 0.05 * smooth((t - 0.3) / 0.12) * (bump(Math.abs(a), 0.8, 0.2) + bump(Math.abs(a), 2.58, 0.2)))];
        plate(sc, {
          loft: h.head,
          ts: field ? [0, 0.035, 0.07, 0.105, 0.14, 0.175, 0.21, 0.245, 0.28, 0.315, 0.35, 0.385, 0.41, 0.42] : [0.0, 0.05, 0.12, 0.2, 0.28, 0.35, 0.41, 0.42],
          as: places.map((a) => side * a),
          warp: cheek,
          // Domed: standing up to 2 cm further off across its middle, as the photograph's crown is a helmet over the head.
          off: (t, a) => {
            const [tw, aw] = cheek(t, a);
            return clearHead(tw, aw, flare(tw, aw) + (field ? 0.03 : 0.02) * Math.sin(Math.PI * Math.min(1, t / 0.42)) * Math.sin(Math.PI * Math.min(1, Math.max(0, (Math.abs(a) - 0.8) / 1.78))));
          },
          // A border band etched along the plate's lower edge and up its back (the grid's last full row and its back column).
          role: (t, a) => (field ? (t < 0.41 && Math.abs(a) < 2.5 ? etched(`crown ${side < 0 ? 'left' : 'right'} ${String(Math.floor(t / 0.07))}`, 'field') : undefined) : (t > 0.35 && t < 0.41) || (Math.abs(a) > 2.35 && Math.abs(a) < 2.5 && t < 0.41) ? ETCHED : undefined),
          edge: field ? 0.007 : 0.005,
          roll: field ? 0.006 : 0.0028,
          roped: field ? 150 : 0,
          ...(field ? { refine: false, farRows: 3, farColumns: 6 } : {}),
        });
        if (b.rivets)
          rivets(
            sc,
            h.head,
            [
              ...[0.05, 0.13, 0.21, 0.28].map((t) => [t, side * 2.52] as const),
              ...[0.95, 1.15, 1.35, 1.55, 1.75, 1.95, 2.15, 2.35].map((a) => [lower(a) - 0.008, side * a] as const),
            ],
            (t, a) => clearHead(t, a, flare(t, a)) + 0.004,
            undefined,
            undefined,
            b.rivetRole,
          );
      }
    }
  });
}

/** The rondel on the brow between the eyes (35739, DT271714): a plate 10 cm across cusped in six lobes, domed, with a spike standing out of it. */
function rondel(sc: Sculpt, h: HorseLofts): void {
  const ring = h.head.ring(0.27);
  const mid = ringPoint(ring, 0, clearHead(0.27, 0, 0.034));
  const out = ringNormal(ring, 0);
  const down = h.axis.clone().addScaledVector(out, -h.axis.dot(out)).normalize();
  const across = new Vector3().crossVectors(out, down);
  const sides = sc.far ? 12 : 48;
  const at = (k: number, q: number, lift: number): Vector3 => {
    const r = 0.05 * k * (0.78 + 0.22 * Math.abs(Math.cos(3 * q)) ** 0.5);
    return mid.clone().addScaledVector(down, Math.cos(q) * r).addScaledVector(across, Math.sin(q) * r).addScaledVector(out, lift);
  };
  const rows = [1, 0.9, 0.6, 0.3, 0].map((k) => Array.from({ length: sides }, (_, i) => at(k, (2 * Math.PI * i) / sides, k >= 1 ? 0 : 0.003 + 0.007 * (1 - k * k))));
  const [p0, p1, q0] = [rows[0]?.[0], rows[0]?.[1], rows[1]?.[0]];
  const facing = p0 !== undefined && p1 !== undefined && q0 !== undefined ? new Vector3().subVectors(p1, p0).cross(new Vector3().subVectors(q0, p0)).dot(out) : 1;
  sc.patch(rows, { wrap: true, flip: facing < 0 });
  // Its back, so that the plate standing off the face is not hollow.
  const back = [rows[0] ?? [], Array.from({ length: sides }, () => mid.clone().addScaledVector(out, -0.004))];
  sc.patch(back, { wrap: true, flip: facing >= 0 });
  sc.tube([mid.clone().addScaledVector(out, 0.008), mid.clone().addScaledVector(out, 0.03), mid.clone().addScaledVector(out, 0.058)], [0.009, 0.005, 0.0008], sc.far ? 4 : 8);
}

/**
 * The flange round each eye (35739, DT271714): standing up to 5 cm out of the head in an arch over the eye's front, top and back, open toward
 * the cheek and the nose, flaring as it rises, its rim rolled and roped. On the head's own grid: rows from its foot (on the head) to its rim,
 * columns round the arch, laid by the head's metric at the eye (horse-1's EYE_T 0.38, EYE_A 1.22).
 */
function eyeFlange(sc: Sculpt, h: HorseLofts, side: number): void {
  const T = 0.38;
  const A = side * 1.22;
  const on = (t: number, a: number): Vector3 => ringPoint(h.head.ring(t), a, clearHead(t, a, 0));
  // Metres per unit of t and per radian at the eye.
  const dt = on(T + 0.01, A).distanceTo(on(T - 0.01, A)) / 0.02;
  const da = on(T, A + 0.02).distanceTo(on(T, A - 0.02)) / 0.04;
  // Its middle 4 cm behind the eye and 0.5 cm above it; its arch's crown toward the poll and up, (0.85, 0.5) of (caudal, dorsal).
  const [cx, cy] = [0.04, 0.005];
  const ex = [0.85, 0.5] as const;
  const ey = [-0.5, 0.85] as const;
  const radius = (t: number): number => 0.07 + 0.02 * t;
  const place = (t: number, q: number): readonly [number, number] => {
    const r = radius(t);
    const x = cx + r * (Math.cos(q) * ex[0] + Math.sin(q) * ey[0]);
    const y = cy + r * (Math.cos(q) * ex[1] + Math.sin(q) * ey[1]);
    return [T - x / dt, A - (side * y) / da];
  };
  // Lower toward its ends, where it meets the face plate in front and dies into the head behind.
  const rise = (t: number, q: number): number => 0.004 + 0.048 * t ** 0.8 * (1 - 0.75 * smooth((Math.abs(q) - 1.6) / 0.7));
  plate(sc, {
    loft: h.head,
    ts: [0, 0.25, 0.5, 0.75, 1],
    as: span(-2.3, 2.3, sc.far ? 7 : 31),
    warp: place,
    off: (t, q) => {
      const [tw, aw] = place(t, q);
      return clearHead(tw, aw, rise(t, q));
    },
    role: (t) => (t < 0.8 ? etched(`eye ${side < 0 ? 'left' : 'right'}`, 'field') : undefined),
    edge: 0.006,
    edges: 'e',
    roll: 0.008,
    roped: 150,
    refine: false,
    farRows: 2,
    farColumns: 4,
  });
}
