/**
 * A horse's armour, laid on the horse's own surfaces (horse.ts): the shaffron over the face with its rondel, eye and ear guards and cheek
 * plates (./shaffron.ts), the crinet's lames down the crest of the neck over a mail curtain, the peytral round the chest with its bosses, the crupper over the
 * quarters (whole plates, or steel straps over velvet), the flanchards under the saddle, and the war saddle with its steel bow and cantle plates.
 */
import { Vector3 } from './vec.js';
import { smooth, span } from './curve.js';
import { rivets } from './fittings.js';
import type { HorseLofts } from './horse.js';
import { lames, plate, ringNormal, ringPoint } from './loft.js';
import { etched } from './roles.js';
import { ETCHED } from './sculpt.js';
import type { Sculpt } from './sculpt.js';
import { bolsters } from './bolster.js';

export interface Bard {
  /**
   * The shaffron's rondel: a spike in a star, a twisted spike, or a plain boss; cheek plates; a curled lip over the nose; how much larger its ear
   * cups are, how far its lip stands out (metres), and the role its bridle's straps are drawn in, if not leather.
   */
  readonly shaffron: { readonly spike: 'star' | 'twist' | 'boss'; readonly cheeks: boolean; readonly curl: boolean; readonly ears?: number; readonly lip?: number; readonly bridle?: string };
  /** The crinet: its lames, how far they reach round the neck (radians from the crest), and a mail curtain under them. */
  readonly crinet: { readonly count: number; readonly reach: number; readonly mail: boolean };
  /**
   * The peytral: side bosses, a scalloped lower edge, and how far it flares; how much deeper its lower edge hangs (metres), and flat medallions low
   * on each side of the breast in place of the bosses.
   */
  /** The peytral; `wrap` fits it to the horse's chest with a swelling, flaring section (35739, DT271714). */
  readonly peytral: { readonly bosses: boolean; readonly scallop: boolean; readonly flare: number; readonly drop?: number; readonly medallions?: boolean; readonly wrap?: boolean };
  /**
   * The crupper: whole plates, steel straps over velvet, or none; or 'skirted', a dome over the quarters etched in rays from the tail above a skirt of
   * panels flaring out to its lower border (35739).
   */
  readonly crupper: 'plate' | 'straps' | 'none' | 'skirted';
  readonly flanchards: boolean;
  /** Etched bands along the borders and in panels; rivets along the borders. Etched all over instead, in abutting rows of bands (35739). */
  readonly banded: boolean;
  readonly field?: boolean;
  /** Every rim rolled and roped steel, with no cloth edging (35739). */
  readonly roped?: boolean;
  readonly rivets: boolean;
  /** The rivets' heads: brass ('gilt') or steel. */
  readonly rivetRole?: string;
  /** The role of the saddle's cloth, and of the cloth edging that shows under the plates' borders. */
  readonly cloth: string;
  readonly edging: string;
  /** The saddle's side panel: from and to along the horse (metres), how far down (radians from the top), and quilted in channels or plain. */
  readonly panel?: { readonly from: number; readonly to: number; readonly reach: number; readonly channels: boolean; readonly bolster?: boolean };
}

export const Zs = new Vector3(0, 0, 1);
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
      // Roped (35739): a curtain of 72 columns hanging in deeper folds, its hem more ragged (DT271714).
      const columns = b.roped === true ? 72 : 28;
      const ragged = (a: number): number => {
        const x = Math.sin(Math.round((a * columns) / (2 * Math.PI)) * 12.9898) * 43758.5453;
        return (b.roped === true ? 0.045 : 0.022) * (x - Math.floor(x));
      };
      const low = (a: number): number => foot + 0.3 * smooth((turn(a) - 0.9) / (Math.PI - 0.9)) + ragged(a);
      const high = (a: number): number => 0.97 - 0.04 * smooth((turn(a) - 1.2) / 0.4) - 0.07 * smooth((turn(a) - 1.6) / (Math.PI - 1.6));
      sc.as('mail', () => {
        plate(sc, {
          loft: h.neck,
          ts: [0, 0.1, 0.28, 0.5, 0.72, 0.9, 1],
          as: FULL(columns),
          wrap: true,
          warp: (v, a) => [low(a) + (high(a) - low(a)) * v, a],
          off: (v, a) =>
            b.roped === true
              ? 0.008 + 0.016 * (0.5 + 0.5 * Math.sin(a * 9 + v * 2)) * (0.65 + 0.35 * Math.sin(a * 23 + 1)) * (1 - 0.8 * v)
              : 0.008 + 0.006 * (0.5 + 0.5 * Math.sin(a * 13 + v * 2)) * (1 - v),
          // Roped (35739): the grid as given, its folds drawn by its columns, which splitting where the surface turns would multiply.
          ...(b.roped === true ? { refine: false } : {}),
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
        // Etched all over (35739): each lame's face either side of its crest.
        if (b.field === true) return Math.abs(u) > 0.9 ? b.edging : etched(`lame ${String(Math.floor(lameAt(t)))} ${u < 0 ? 'left' : 'right'}`);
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
 * The war saddle: a quilted panel of cream cloth down each side, standing off the horse and over the crupper's front, with a rolled border and
 * upright channels; the seat; and the steel plates of the bow in front of the rider's thighs and of the cantle round his hips. Flanchards hang
 * under it when the bard has them.
 */
export function saddle(sc: Sculpt, h: HorseLofts, b: Bard): void {
  sc.part('saddle', () => {
    const roped = b.roped === true;
    if (b.panel?.bolster === true) sc.as(b.cloth, () => { bolsters(sc, h, 0.5, 1.45); });
    else sc.as(b.cloth, () => {
      // From in front of the rider's knee (x 0.28) to behind the cantle (x -0.36), down to about 1.1 m; its lower corners rounded. The channels
      // run down the panel 6 cm apart, each a soft ridge between two stitched lines; the border rolls round the edge.
      const panel = b.panel ?? { from: -0.13, to: 0.45, reach: 1.72, channels: true };
      const x0 = panel.from;
      const x1 = panel.to;
      const channel = 0.06;
      const xs = [x0, x0 + 0.008, x0 + 0.017, x0 + 0.026, x0 + 0.035, x0 + 0.043];
      for (let x = x0 + 0.05; x < x1 - 0.05; x += channel / 5) xs.push(x);
      xs.push(x1 - 0.05, x1 - 0.043, x1 - 0.035, x1 - 0.026, x1 - 0.017, x1 - 0.008, x1);
      // Down to 1.72 rad from the top, a third of the way from the knee to the ankle (DT271706), hanging plumb past the barrel's widest; its
      // border a padded roll.
      // Scaled to the panel's reach only where it is not the first panel's 1.72, whose angles stay as they were, bit for bit.
      const half = [...span(0.15, 1.5, 14), 1.55, 1.59, 1.63, 1.66, 1.69, 1.71, 1.72].map((a) => (panel.reach === 1.72 ? a : (a * panel.reach) / 1.72));
      const as = [...half.map((a) => -a).reverse(), ...half];
      // 1 inside the border, falling to 0 at the panel's edge across the 5 cm roll.
      const rim = (x: number, a: number): number => Math.max(0, Math.min(1, (x - x0) / 0.05, (x1 - x) / 0.05, (panel.reach - Math.abs(a)) / 0.2));
      const round = (x: number): number => 0.14 * (smooth((x - (x1 - 0.1)) / 0.1) + smooth((x0 + 0.12 - x) / 0.12));
      // Each channel a padded swell between two stitched lines, 2 cm high, flat across its crown and falling steeply into the stitching.
      const ridge = (x: number): number => (panel.channels ? Math.abs(Math.sin((Math.PI * (x - x0 - 0.05)) / channel)) ** 0.35 : 0.7);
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
    const arch = (x: number, height: number, lean: number, wrap: number, reach: number, name: string): void => {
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
      // Roped (35739): etched all over in the field, as the bard is.
      const role = b.banded && sc.level !== 'far' ? (_i: number, j: number): string | undefined => (roped ? (j >= 1 && j < 3 ? etched(`${name} ${String(j)}`, 'field') : undefined) : j >= 2 ? ETCHED : undefined) : undefined;
      // A plate 6 mm thick (35739): its inner face stands off the outer toward the seat, the two closed at its ends under the rim.
      const thick = roped ? 0.006 : 0;
      const inward = new Vector3(x > 0 ? -thick : thick, 0, 0);
      // Without thickness, the outer face's own points, untouched, so that the armours before 35739 keep their bytes.
      const inner = thick > 0 ? rows.map((row) => row.map((p) => p.clone().add(inward))) : rows;
      sc.patch(rows, role ? { role } : {});
      sc.patch(inner, { flip: true, ...(role ? { role } : {}) });
      if (thick > 0) for (const end of [0, as.length - 1]) sc.patch([rows.map((row) => row[end] ?? new Vector3()), inner.map((row) => row[end] ?? new Vector3())], { flip: end === 0 });
      // Its upper edge rolled: over both faces, 7 mm (35739).
      const top = rows[rows.length - 1] ?? [];
      const rim = thick > 0 ? top.map((p) => p.clone().addScaledVector(inward, 0.5)) : top;
      if (!sc.far) sc.tube(rim, as.map(() => (roped ? 0.007 : 0.004)), roped ? 10 : 6);
    };
    // The bow's steel stands high in front of the rider's thighs; the cantle's wraps round his hips.
    arch(0.25, 0.2, 0.03, -0.05, 1.35, 'bow');
    // Roped (35739), the cantle's plate stands 11 cm and wraps round the rider's hips (DT271714).
    arch(-0.19, roped ? 0.11 : 0.08, -0.01, roped ? 0.2 : 0.07, roped ? 1.0 : 0.5, 'cantle');
    if (b.flanchards) {
      for (const side of [-1, 1]) {
        plate(sc, {
          loft: h.trunk,
          ts: b.panel === undefined ? [-0.14, -0.1, 0.02, 0.14, 0.24, 0.28] : [-0.24, -0.2, -0.08, 0.04, 0.14, 0.18],
          as: (roped ? [...span(1.15, 1.93, 11), 2.04, 2.1] : [1.15, 1.25, 1.5, 1.8, 2.02, 2.1]).map((a) => side * a),
          off: (t, a) => 0.03 + 0.03 * smooth((Math.abs(a) - 1.4) / 0.7) + (roped ? 0 : 0.005 * tri(Math.abs(a), 2.02, 2.06, 2.101)),
          // Roped (35739): the field, a row of scales above the lower border, the border plain steel (DT271714).
          role: (t, a) =>
            roped
              ? Math.abs(a) > 2.04 ? undefined : Math.abs(a) > 1.93 ? etched('flanchard scales', 'scales') : etched(`flanchard ${String(Math.round(Math.abs(a) / 0.078))}`, 'field')
              : Math.abs(a) > 2.02 ? b.edging : b.banded && (Math.abs(a) > 1.8 || t < -0.1 || t > 0.24) ? ETCHED : undefined,
          edge: roped ? 0.01 : 0.006,
          roll: roped ? 0.008 : 0,
          roped: roped ? 150 : 0,
        });
      }
    }
  });
}
