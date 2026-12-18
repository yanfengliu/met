/**
 * A horse's armour, laid on the horse's own surfaces (horse.ts): the shaffron over the face with its rondel, eye and ear guards and cheek
 * plates (./shaffron.ts), the crinet's lames down the crest of the neck over a mail curtain, the peytral round the chest with its bosses, the crupper over the
 * quarters (whole plates, or steel straps over velvet), the flanchards under the saddle, and the war saddle with its steel bow and cantle plates.
 */
import { Vector3 } from './vec.js';

import { smooth, span } from './curve.js';
import { rivets } from './fittings.js';
import type { HorseLofts } from './horse.js';
import { along, lames, plate, ringNormal, ringPoint } from './loft.js';
import type { Loft } from './loft.js';
import { etched } from './roles.js';
import { ETCHED } from './sculpt.js';
import type { Sculpt } from './sculpt.js';

export interface Bard {
  /** The shaffron's rondel: a spike in a star, a twisted spike, or a plain boss; cheek plates; a curled lip over the nose. */
  readonly shaffron: { readonly spike: 'star' | 'twist' | 'boss'; readonly cheeks: boolean; readonly curl: boolean };
  /** The crinet: its lames, how far they reach round the neck (radians from the crest), and a mail curtain under them. */
  readonly crinet: { readonly count: number; readonly reach: number; readonly mail: boolean };
  /** The peytral: side bosses, a scalloped lower edge, and how far it flares. */
  readonly peytral: { readonly bosses: boolean; readonly scallop: boolean; readonly flare: number };
  /** The crupper: whole plates, steel straps over velvet, or none. */
  readonly crupper: 'plate' | 'straps' | 'none';
  readonly flanchards: boolean;
  /** Etched bands along the borders and in panels; rivets along the borders. */
  readonly banded: boolean;
  readonly rivets: boolean;
  /** The rivets' heads: brass ('gilt') or steel. */
  readonly rivetRole?: string;
  /** The role of the saddle's cloth, and of the cloth edging that shows under the plates' borders. */
  readonly cloth: string;
  readonly edging: string;
}

const Zs = new Vector3(0, 0, 1);
const tri = (x: number, a: number, b: number, c: number): number => (x <= a || x >= c ? 0 : x < b ? (x - a) / (b - a) : (c - x) / (c - b));
/** A list of values from 0 up, mirrored about 0: [0, a, b] gives [−b, −a, 0, a, b]. */
export const mirrorList = (half: readonly number[]): number[] => [...half.slice(1).map((u) => -u).reverse(), ...half];
const FULL = (n: number): number[] => span(0, 2 * Math.PI, n).slice(0, -1);

/**
 * A round boss: a low dome of radius `r` and height `h` standing on a plate at `p`, its axis along `n`, round to 48 sides, its foot turned out in a
 * small lip; `rays` flutes run out from its crown to its foot (the material draws them), as the Freyberg peytral's boss is worked in a sunburst.
 */
export function boss(sc: Sculpt, p: Vector3, n: Vector3, r: number, h: number, rays = 0): void {
  const axis = n.clone().normalize();
  const u = new Vector3().crossVectors(Math.abs(axis.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0), axis).normalize();
  const v = new Vector3().crossVectors(axis, u);
  // The mid form draws the dome as the near form does, round and rayed: it is the bard's boldest shape and is seen from the near form's reach out.
  const sides = sc.level === 'far' ? 12 : 48;
  const profile: readonly (readonly [number, number])[] =
    sc.level === 'far'
      ? [
          [1, 0],
          [0.6, 0.78],
          [0.04, 1],
        ]
      : [
          [1.07, -0.02],
          [1.03, 0.04],
          [1, 0.1],
          [0.93, 0.3],
          [0.8, 0.55],
          [0.62, 0.76],
          [0.41, 0.91],
          [0.2, 0.98],
          [0.02, 1],
        ];
  const rows = profile.map(([k, z]) =>
    Array.from({ length: sides }, (_, i) => {
      const a = (2 * Math.PI * i) / sides;
      return p
        .clone()
        .addScaledVector(u, r * k * Math.cos(a))
        .addScaledVector(v, r * k * Math.sin(a))
        .addScaledVector(axis, h * z);
    }),
  );
  // A sunburst etched round the dome's foot: sixteen rays from the rim 7 cm up toward the crown, each its own band, the crown bright and plain
  // (DT271706).
  const ring = rays > 0 && sc.level !== 'far' ? { role: (i: number, j: number): string | undefined => (j >= 1 && j <= 4 && i % 3 < 2 ? etched(`ray ${String(Math.floor(i / 3))}`) : undefined) } : {};
  sc.patch(rows, { wrap: true, ...ring });
  if (rays > 0 && !sc.far) {
    // The seam between the plates, down through the boss's crown.
    const meridian = [...profile].reverse().map(([k, z]) => p.clone().addScaledVector(v, r * k).addScaledVector(axis, h * z + 0.0012));
    const back = profile.slice(1).map(([k, z]) => p.clone().addScaledVector(v, -r * k).addScaledVector(axis, h * z + 0.0012));
    sc.as('void', () => {
      sc.tube([...meridian, ...back], [...meridian, ...back].map(() => 0.0011), 4);
    });
  }
}

/** The crinet: lames from the poll down the crest to the withers, over a mail curtain when there is one. */
export function crinet(sc: Sculpt, h: HorseLofts, b: Bard): void {
  sc.part('crinet', () => {
    // The lames end at the withers, in front of the saddle's bow.
    const foot = 0.2;
    if (b.crinet.mail) {
      // A curtain of mail from under the lames round the neck. Its lower edge runs from the withers under the lames' end up to the throat, as on
      // the photograph DT271706, and is ragged where its rows of rings end; at the head it is trimmed behind the jaw (0.93 of the neck at the
      // sides, 0.86 at the throat), and it hangs in shallow folds, deepest toward its lower edge.
      const turn = (a: number): number => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const ragged = (a: number): number => {
        const x = Math.sin(Math.round((a * 28) / (2 * Math.PI)) * 12.9898) * 43758.5453;
        return 0.022 * (x - Math.floor(x));
      };
      const low = (a: number): number => foot + 0.3 * smooth((turn(a) - 0.9) / (Math.PI - 0.9)) + ragged(a);
      const high = (a: number): number => 0.97 - 0.04 * smooth((turn(a) - 1.2) / 0.4) - 0.07 * smooth((turn(a) - 1.6) / (Math.PI - 1.6));
      sc.as('mail', () => {
        plate(sc, {
          loft: h.neck,
          ts: [0, 0.1, 0.28, 0.5, 0.72, 0.9, 1],
          as: FULL(28),
          wrap: true,
          warp: (v, a) => [low(a) + (high(a) - low(a)) * v, a],
          off: (v, a) => 0.008 + 0.006 * (0.5 + 0.5 * Math.sin(a * 13 + v * 2)) * (1 - v),
          farRows: 3,
          farColumns: 8,
        });
      });
    }
    const us = mirrorList(b.banded ? [0, 0.06, 0.4, 0.75, 0.9, 1] : [0, 0.22, 0.45, 0.75, 0.9, 1]);
    const reach = (t: number): number => b.crinet.reach * (1 - 0.18 * t);
    const warp = (t: number, u: number): readonly [number, number] => [t - 0.035 * u * u, u * reach(t)];
    // How many lames from the head a place lies (its whole part the lame, its fraction how far down that lame).
    const length = (0.985 - foot) / b.crinet.count;
    const lameAt = (t: number): number => (0.985 - t) / length;
    lames(sc, {
      loft: h.neck,
      as: us,
      warp: (t, u) => [t - 0.035 * u * u, u * reach(t)],
      from: 0.985,
      to: foot,
      count: b.crinet.count,
      base: 0.017,
      step: 0.007,
      lap: 0.25,
      edge: 0.006,
      roll: 0.0032,
      rollSides: 3,
      role: (t, u) => {
        if (b.banded) return Math.abs(u) > 0.9 ? b.edging : Math.abs(u) < 0.06 ? ETCHED : undefined;
        // A spray of foliage etched across the crest of each lame, on its face clear of the lame over it (DT271706).
        const at = lameAt(t);
        const inner = at - Math.floor(at);
        return Math.abs(u) < 0.22 && inner > 0.15 && inner < 0.85 ? etched(`crest ${String(Math.floor(at))}`) : undefined;
      },
      // Unbanded (DT271706): each lame's ends rounded, and an etched band along its lower edge.
      ...(b.banded ? {} : { round: { from: 0.55, to: 1, share: 0.4 } }),
      border: { share: b.banded ? 0.22 : 0.3, role: ETCHED },
    });
    if (!b.banded) {
      // The lames' ends are riveted to an etched strip running down each side of the neck, and under it hangs a fringe of velvet scalloped
      // between the lames, over the mail (DT271706).
      const ts = span(foot - 0.03, 0.985, sc.far ? 4 : 4 * b.crinet.count + 1);
      for (const side of [-1, 1]) {
        plate(sc, {
          loft: h.neck,
          ts,
          as: [0.98, 1.06, 1.14].map((u) => side * u),
          warp,
          off: 0.02,
          role: () => etched(`crinet side ${String(side)}`),
          edge: 0.004,
          roll: 0.002,
          refine: false,
          farRows: 3,
          farColumns: 2,
        });
        sc.as(b.edging, () => {
          plate(sc, {
            loft: h.neck,
            ts,
            as: [1.12, 1.2, 1.26].map((u) => side * u),
            warp: (t, u) => {
              const deep = Math.max(0, (Math.abs(u) - 1.2) / 0.06);
              const scallop = 0.06 * deep * Math.abs(Math.sin(Math.PI * lameAt(t)));
              return warp(t, u * (1 + scallop));
            },
            off: 0.015,
            edge: 0.003,
            refine: false,
            farRows: 3,
            farColumns: 2,
          });
        });
      }
    }
    if (b.rivets) {
      // A rivet near each lame's ends, where it is riveted to its strip (the banded crinet's at its crest too); on the lame's face, its
      // stand-off there (lames(): base + step·0.56 at 0.45 of the lame from its tucked edge with lap 0.25).
      const places: [number, number][] = [];
      for (let k = 0; k < b.crinet.count; k++) for (const u of b.banded ? [-0.55, 0, 0.55] : [-0.8, 0.8]) places.push([0.985 - (k + 0.45) * length, u]);
      rivets(sc, h.neck, places, 0.017 + 0.007 * 0.56, warp, 0.0036, b.rivetRole);
      if (!b.banded) {
        const strip: [number, number][] = [];
        for (let k = 0; k < b.crinet.count; k++) for (const u of [-1.08, 1.08]) strip.push([0.985 - (k + 0.7) * length, u]);
        rivets(sc, h.neck, strip, 0.022, warp, 0.0034, b.rivetRole);
      }
    }
  });
}

/**
 * The peytral: one bell of plate round the chest from shoulder to shoulder, its lower border turned out like a skirt and cut in lobes over a cloth
 * edging, with a great boss on each shoulder.
 */
/** How far round the chest the peytral reaches either side (radians from the front), and its upper edge's height at u, −1 to 1 round it. */
const PEYTRAL_REACH = 1.62;
// The top edge rises from the breast to the rear corner of each side plate, 1.4 to 1.64 m (the photograph DT271706 overlaid on the render).
const peytralTop = (u: number): number => 1.4 + 0.24 * Math.abs(u) ** 1.4;

/** The point `off` out from the peytral's loft on its upper edge at u (−1 to 1 round the chest, the right side positive). */
export function peytralEdge(b: Bard, u: number, off: number): Vector3 {
  return ringPoint(peytralLoft(b.peytral.flare).ring(peytralTop(u)), u * PEYTRAL_REACH, off);
}

function peytralLoft(f: number): Loft {
  return along(
      [
        [0.8, 0.4, 0.8, 0],
        [1.7, 0.4, 1.7, 0],
      ],
      // [height, half width, front, back]
      [
        [1.04, 0.32 + 0.05 * f, 0.53 + 0.14 * f, 0.34, 0, 0, 2.4, 2],
        [1.1, 0.318 + 0.03 * f, 0.525 + 0.09 * f, 0.33, 0, 0, 2.4, 2],
        [1.17, 0.315 + 0.012 * f, 0.52 + 0.04 * f, 0.32, 0, 0, 2.4, 2],
        [1.26, 0.31, 0.512, 0.31, 0, 0, 2.4, 2],
        [1.38, 0.3, 0.5, 0.3, 0, 0, 2.3, 2],
        [1.52, 0.285, 0.47, 0.29, 0, 0, 2.2, 2],
      ],
      Zs,
      new Vector3(1, 0, 0),
    );
}

export function peytral(sc: Sculpt, b: Bard): void {
  sc.part('peytral', () => {
    const loft = peytralLoft(b.peytral.flare);
    // The side plates end before the rider's knee, in front of the saddle's panel (DT271706).
    const reach = PEYTRAL_REACH;
    const us = mirrorList([0, 0.035, 0.07, 0.14, 0.2, 0.27, 0.34, 0.37, 0.4, 0.43, 0.47, 0.54, 0.6, 0.67, 0.74, 0.77, 0.8, 0.83, 0.87, 0.94, 1]);
    const top = peytralTop;
    // The lower border is cut in points hanging down at the middle and at 0.4 and 0.8 of each side, rising in round arcs between them.
    const lobes = (u: number): number => (b.peytral.scallop ? 0.034 * Math.abs(Math.sin(u * 2.5 * Math.PI)) ** 0.8 : 0);
    const bottom = (u: number): number => 1.085 + 0.05 * u * u + lobes(u);
    const warp = (v: number, u: number): readonly [number, number] => [bottom(u) + (top(u) - bottom(u)) * v, u * reach];
    plate(sc, {
      loft,
      ts: [0, 0.045, 0.1, 0.2, 0.36, 0.52, 0.68, 0.84, 0.93, 1],
      as: us,
      warp,
      // The cloth edging hangs just inside the border's turned edge.
      off: (v) => 0.012 - (v < 0.02 ? 0.007 : 0),
      role: (v, u) => {
        const a = Math.abs(u);
        if (v < 0.045) return b.edging;
        if (!b.banded) return v < 0.1 || v >= 0.93 ? ETCHED : undefined;
        return v < 0.2 || (v > 0.84 && v < 0.93) || a < 0.07 || (a > 0.34 && a < 0.4) || a > 0.94 ? ETCHED : undefined;
      },
      edge: 0.008,
      roll: 0.0048,
      farRows: 4,
      farColumns: 9,
    });
    if (b.peytral.bosses) {
      for (const side of [-1, 1]) {
        // A great round boss on each shoulder, low and worked in rays from a small rosette at its crown.
        // On the shoulder, 70° round from the breast (DT271706).
        const [y] = warp(0.5, side * 0.7);
        const a = side * 1.22;
        const p = ringPoint(loft.ring(y), a, 0.012);
        const n = ringNormal(loft.ring(y), a);
        boss(sc, p, n, 0.105, 0.04, 1);
      }
    }
    if (b.rivets) {
      if (b.banded) {
        const along1 = [-0.9, -0.74, -0.6, -0.47, -0.3, -0.14, 0, 0.14, 0.3, 0.47, 0.6, 0.74, 0.9];
        rivets(sc, loft, [...along1.map((u) => [0.13, u] as const), ...along1.map((u) => [0.9, u] as const), ...[0.3, 0.45, 0.6, 0.75].flatMap((v) => [[v, -0.37] as const, [v, 0.37] as const, [v, -0.97] as const, [v, 0.97] as const])], 0.013, warp, 0.0055, b.rivetRole);
      } else {
        // Close along both borders, about 5 cm apart, and down the seam through each boss (DT271706).
        const along1 = span(-0.97, 0.97, 37);
        const seam = [0.17, 0.26, 0.8, 0.88].flatMap((v) => [[v, -0.59] as const, [v, 0.59] as const]);
        rivets(sc, loft, [...along1.map((u) => [0.075, u] as const), ...along1.map((u) => [0.965, u] as const), ...seam], 0.013, warp, 0.0045, b.rivetRole);
      }
    }
  });
}

/** The crupper over the quarters: a dome closed behind, of whole plates or of steel straps over velvet, its lower border cut in lobes; a guard over the root of the tail. */
export function crupper(sc: Sculpt, h: HorseLofts, b: Bard): void {
  if (b.crupper === 'none') return;
  sc.part('crupper', () => {
    const loft = along(
      [
        // Its front edge 6 cm further forward than before, over the saddle panel's rear edge (DT271706 overlaid on the render).
        [0.8, -0.36, 0.8, 0],
        [1.7, -0.36, 1.7, 0],
      ],
      [
        [1.0, 0.375, 0.52, 0.27, 0, 0, 2.3, 2],
        [1.12, 0.37, 0.5, 0.26, 0, 0, 2.3, 2],
        [1.25, 0.358, 0.48, 0.25, 0, 0, 2.3, 2],
        [1.36, 0.325, 0.44, 0.24, 0, 0, 2.3, 2],
        [1.44, 0.25, 0.35, 0.21, 0, 0, 2.2, 2],
        [1.49, 0.14, 0.2, 0.13, 0, 0, 2, 2],
        [1.508, 0.03, 0.05, 0.04, 0, 0, 2, 2],
      ],
      Zs,
      new Vector3(-1, 0, 0),
    );
    const reach = 2.3;
    // Columns at the straps' edges: along the spine, three down each side and one along the front edge.
    const us = mirrorList([0, 0.025, 0.14, 0.278, 0.322, 0.45, 0.578, 0.622, 0.72, 0.808, 0.852, 0.95, 1]);
    const strapAt = (a: number): boolean => a < 0.025 || (a > 0.278 && a < 0.322) || (a > 0.578 && a < 0.622) || (a > 0.808 && a < 0.852) || a > 0.95;
    const straps = b.crupper === 'straps';
    // Over velvet, the lower border is cut in points hanging down between round arcs, as the peytral's is (DT271706: 1.3 m at the points).
    const bottom = (u: number): number => (straps ? 1.2 + 0.05 * Math.abs(Math.sin((u * Math.PI) / 0.3)) ** 0.7 : 1.04 - 0.022 * Math.abs(Math.sin((u * Math.PI) / 0.3))) + 0.05 * u * u;
    const top = 1.506;
    const vs = straps ? [0, 0.05, 0.09, 0.16, 0.23, 0.27, 0.36, 0.52, 0.68, 0.8, 0.9, 0.96, 1] : [0, 0.05, 0.1, 0.2, 0.36, 0.52, 0.68, 0.8, 0.9, 0.96, 1];
    const warp = (v: number, u: number): readonly [number, number] => {
      const y0 = bottom(u);
      // Rows gather toward the dome's top, where the surface turns over.
      return [y0 + (top - y0) * (1 - (1 - v) ** 1.6), u * reach];
    };
    plate(sc, {
      loft,
      ts: vs,
      as: us,
      warp,
      off: (v, u) => 0.012 - (v < 0.02 ? 0.007 : 0) + 0.012 * Math.max(0, 1 - Math.abs(u) / 0.05) * smooth(v / 0.3),
      role: (v, u) => {
        const a = Math.abs(u);
        if (v < 0.05) return b.edging;
        if (straps) {
          // The border 9 cm deep, etched along both its edges; the straps' plates etched down their middles.
          if (v < 0.27) return v < 0.09 || v >= 0.23 ? ETCHED : undefined;
          return strapAt(a) ? (a > 0.95 ? undefined : ETCHED) : 'velvet';
        }
        const band = v < 0.2 || strapAt(a);
        return b.banded && band ? ETCHED : undefined;
      },
      edge: 0.007,
      roll: 0.004,
      edges: 'slr',
      farRows: 4,
      farColumns: 9,
    });
    const crown = loft.ring(top);
    sc.cap(
      new Vector3(-0.36, top + 0.004, 0),
      (sc.far ? mirrorList([0, 0.3, 0.6, 1]) : us).map((u) => ringPoint(crown, u * reach, 0.012)),
    );
    // The tail guard: a hood of plate over the dock.
    if (!straps) plate(sc, { loft: h.tail, ts: [-0.05, 0.08, 0.2, 0.3], as: span(-1.9, 1.9, 8), off: 0.014, role: (t) => (b.banded && t > 0.2 ? ETCHED : undefined), edge: 0.006 });
    if (b.rivets) {
      const round = straps ? span(-0.95, 0.95, 29) : [-0.9, -0.72, -0.52, -0.38, -0.22, -0.08, 0.08, 0.22, 0.38, 0.52, 0.72, 0.9];
      rivets(sc, loft, [...round.map((u) => [straps ? 0.16 : 0.14, u] as const), ...[0.34, 0.5, 0.66, 0.8].flatMap((v) => [-0.83, -0.6, -0.3, 0.3, 0.6, 0.83].map((u) => [v, u] as const))], 0.013, warp, 0.0055, b.rivetRole);
    }
  });
}

/**
 * The war saddle: a quilted panel of cream cloth down each side, standing off the horse and over the crupper's front, with a rolled border and
 * upright channels; the seat; and the steel plates of the bow in front of the rider's thighs and of the cantle round his hips. Flanchards hang
 * under it when the bard has them.
 */
export function saddle(sc: Sculpt, h: HorseLofts, b: Bard): void {
  sc.part('saddle', () => {
    sc.as(b.cloth, () => {
      // From in front of the rider's knee (x 0.28) to behind the cantle (x -0.36), down to about 1.1 m; its lower corners rounded. The channels
      // run down the panel 6 cm apart, each a soft ridge between two stitched lines; the border rolls round the edge.
      const x0 = -0.13;
      const x1 = 0.45;
      const channel = 0.06;
      const xs = [x0, x0 + 0.008, x0 + 0.017, x0 + 0.026, x0 + 0.035, x0 + 0.043];
      for (let x = x0 + 0.05; x < x1 - 0.05; x += channel / 5) xs.push(x);
      xs.push(x1 - 0.05, x1 - 0.043, x1 - 0.035, x1 - 0.026, x1 - 0.017, x1 - 0.008, x1);
      // Down to 1.72 rad from the top, a third of the way from the knee to the ankle (DT271706), hanging plumb past the barrel's widest; its
      // border a padded roll.
      const half = [...span(0.15, 1.5, 14), 1.55, 1.59, 1.63, 1.66, 1.69, 1.71, 1.72];
      const as = [...half.map((a) => -a).reverse(), ...half];
      // 1 inside the border, falling to 0 at the panel's edge across the 5 cm roll.
      const rim = (x: number, a: number): number => Math.max(0, Math.min(1, (x - x0) / 0.05, (x1 - x) / 0.05, (1.72 - Math.abs(a)) / 0.2));
      const round = (x: number): number => 0.14 * (smooth((x - (x1 - 0.1)) / 0.1) + smooth((x0 + 0.12 - x) / 0.12));
      // Each channel a padded swell between two stitched lines, 2 cm high, flat across its crown and falling steeply into the stitching.
      const ridge = (x: number): number => Math.abs(Math.sin((Math.PI * (x - x0 - 0.05)) / channel)) ** 0.35;
      // The border a padded roll 5 cm wide, a stitched line along its middle.
      const roll = (x: number, a: number): number => {
        const r = rim(x, a);
        return Math.sin(Math.PI * Math.min(1, r)) ** 0.6 * (1 - 0.35 * Math.max(0, 1 - Math.abs(r - 0.55) / 0.1));
      };
      plate(sc, {
        loft: h.trunk,
        ts: xs,
        as,
        warp: (x, a) => [x, a * (1 - round(x) * smooth((Math.abs(a) - 0.9) / 0.8))],
        // Standing up beside the seat as a flap 10 cm over the back (DT271706: its top behind the rider at his hips).
        off: (x, a) => 0.036 + 0.1 * (1 - smooth((Math.abs(a) - 0.15) / 0.4)) + 0.02 * smooth((Math.abs(a) - 1.1) / 0.4) + 0.035 * smooth((Math.abs(a) - 1.45) / 0.4) + (rim(x, a) < 1 ? 0.026 * roll(x, a) : 0.02 * ridge(x)),
        shade: (x, a) => (rim(x, a) < 1 ? 0.6 + 0.4 * roll(x, a) : 0.45 + 0.55 * ridge(x) ** 1.5),
        // The panel's thickness shows at its edge, rounded; its grid is already as fine as its quilting needs, and the mid form keeps it (thinned,
        // the channels were gone and the panel read as a flat cream sheet from 3 m).
        edge: 0.03,
        roll: 0.012,
        refine: false,
        midFine: true,
        farRows: 3,
        farColumns: 6,
      });
    });
    sc.as('leather', () => {
      plate(sc, { loft: h.trunk, ts: [-0.19, -0.05, 0.12, 0.29], as: span(-0.5, 0.5, 6), off: 0.04, edge: 0.01, farRows: 2, farColumns: 3 });
    });
    // A plate standing across the horse at `x`: `height` at the middle, falling away to nothing `reach` radians down each side, sweeping round
    // the rider's thighs by `wrap` and leaning by `lean`.
    const arch = (x: number, height: number, lean: number, wrap: number, reach: number): void => {
      const ring = h.trunk.ring(x);
      const as = span(-reach, reach, sc.level === 'far' ? 4 : sc.far ? 9 : 18);
      const rows = (sc.level === 'far' ? [0, 1] : sc.far ? [0, 0.35, 0.7, 1] : [0, 0.35, 0.7, 0.92, 1]).map((r) =>
        as.map((a) => {
          const n = ringNormal(ring, a);
          const rise = height * Math.max(0.05, Math.cos((a / reach) * (Math.PI / 2))) ** 0.6 * r;
          return ringPoint(ring, a, 0.03)
            .addScaledVector(n, rise)
            .add(new Vector3(lean * r * r + wrap * (1 - Math.cos(a)) * r, 0, 0));
        }),
      );
      const role = b.banded && sc.level !== 'far' ? (_i: number, j: number): string | undefined => (j >= 2 ? ETCHED : undefined) : undefined;
      sc.patch(rows, role ? { role } : {});
      sc.patch(rows, { flip: true, ...(role ? { role } : {}) });
      // Its upper edge rolled.
      if (!sc.far) sc.tube(rows[rows.length - 1] ?? [], as.map(() => 0.004), 6);
    };
    // The bow's steel stands high in front of the rider's thighs; the cantle's wraps round his hips.
    arch(0.25, 0.2, 0.03, -0.05, 1.35);
    arch(-0.19, 0.08, -0.01, 0.07, 0.5);
    if (b.flanchards) {
      for (const side of [-1, 1]) {
        plate(sc, {
          loft: h.trunk,
          ts: [-0.14, -0.1, 0.02, 0.14, 0.24, 0.28],
          as: [1.15, 1.25, 1.5, 1.8, 2.02, 2.1].map((a) => side * a),
          off: (t, a) => 0.03 + 0.03 * smooth((Math.abs(a) - 1.4) / 0.7) + 0.005 * tri(Math.abs(a), 2.02, 2.06, 2.101),
          role: (t, a) => (Math.abs(a) > 2.02 ? b.edging : b.banded && (Math.abs(a) > 1.8 || t < -0.1 || t > 0.24) ? ETCHED : undefined),
          edge: 0.006,
        });
      }
    }
  });
}
