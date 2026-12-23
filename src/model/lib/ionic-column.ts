/**
 * An Ionic column to be read from arm's length, for the few that visitors walk between: base and shaft turned in 48 steps (./turned-column.ts), and an angular
 * capital, a volute at each corner, so that every side of the column shows two (Scamozzi's form, as in the Great Hall: docs/research/interior-images.md #P2).
 * Its sizes are those of `columnParts({ order: 'ionic' })` (./column.ts): plinth 1.5 D square, base 0.5 D, capital 0.36 D with volutes hanging 0.18 D beside the
 * shaft's top. That form stays for columns seen from afar.
 *
 * The capital's echinus grows out of the shaft's own surface, with no gap or lap between them. Units metres; origin at the plinth's bottom centre; the plinth's
 * and the abacus's sides face ±X and ±Z.
 */
import * as THREE from 'three';

import { spiral } from './acanthus.js';
import { MeshBuilder, type V2 } from './builder.js';
import { cached } from './cache.js';
import { BASE_HEIGHT, ORDER_PROPORTIONS } from './column.js';
import { positive, require } from './params.js';
import { shaftRadius, type ShaftSpec } from './shaft.js';
import { disc, FLUTES, turn, turnedColumnInto, type Cut, type Turn } from './turned-column.js';

export interface IonicColumnParams {
  /** Lower shaft diameter D, metres. */
  readonly diameter: number;
  /** From the plinth's foot to the abacus's top, metres. */
  readonly height: number;
}

/** A visitor stands beside the tori, the scotia and the shaft's foot. */
const CUT: Cut = { round: 48, torus: 5, scotia: 4, sweep: 2, astragal: 3, across: 3, ends: [3, 2] };
const TAPER = 5 / 6;

/** The abacus's plan at `half` its width: sides hollowed toward the shaft between corners cut square to the diagonal. Wound as a swept path: −X,+Z first. */
function abacusPlan(half: number, hollow: number, cut: number): V2[] {
  const side: V2[] = [];
  const steps = 3;
  for (let k = 0; k <= steps; k++) {
    const x = (half - cut) * ((2 * k) / steps - 1);
    const t = x / (half - cut);
    side.push([x, half - hollow * (1 - t * t)]);
  }
  const out: V2[] = [];
  for (let q = 0; q < 4; q++) {
    const [c, s] = [[1, 0], [0, -1], [-1, 0], [0, 1]][q] ?? [1, 0];
    for (const [x, z] of side) out.push([x * (c ?? 1) - z * (s ?? 0), x * (s ?? 0) + z * (c ?? 1)]);
  }
  return out;
}

/** A solid on the abacus's plan: `profile` gives each edge's (set-back, height) from the foot to the top. */
function abacusInto(b: MeshBuilder, half: number, hollow: number, cut: number, profile: readonly V2[]): void {
  const plans = profile.map(([d]) => abacusPlan(half - d, hollow, cut));
  const at = (j: number, k: number): THREE.Vector3 => {
    const plan = plans[j] ?? [];
    const [x, z] = plan[k % plan.length] ?? [0, 0];
    return new THREE.Vector3(x, profile[j]?.[1] ?? 0, z);
  };
  const n = plans[0]?.length ?? 0;
  for (let j = 0; j + 1 < profile.length; j++) for (let k = 0; k < n; k++) b.polygon([at(j, k), at(j, k + 1), at(j + 1, k + 1), at(j + 1, k)]);
  const [X, Z] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)];
  const top = profile.length - 1;
  b.planar((plans[top] ?? []).map(([x, z]) => [z, x] as const), [], new THREE.Vector3(0, profile[top]?.[1] ?? 0, 0), Z, X);
  b.planar(plans[0] ?? [], [], new THREE.Vector3(0, profile[0]?.[1] ?? 0, 0), X, Z);
}

/** Volute: its radius, the outer edge's distance from the axis along X and Z alike, the angle its faces turn from the sides', and its eye's height. */
const VOLUTE = { r: 0.2, edge: 0.6, turn: 0.56, eye: 0.02, rim: 0.016 } as const;

/** The volutes of the corner toward (+X, +Z): a drum thin at its outer edge, a coil on each of its two faces. */
function voluteInto(b: MeshBuilder, D: number): void {
  const r = VOLUTE.r * D;
  const [c, s] = [Math.cos(VOLUTE.turn), Math.sin(VOLUTE.turn)];
  const faces = [
    { along: new THREE.Vector3(c, 0, s), out: new THREE.Vector3(-s, 0, c), way: 1 },
    { along: new THREE.Vector3(s, 0, c), out: new THREE.Vector3(c, 0, -s), way: -1 },
  ];
  const edge = new THREE.Vector3(VOLUTE.edge * D, VOLUTE.eye * D, VOLUTE.edge * D);
  const steps = 18;
  const rims = faces.map(({ along, out }) => {
    const eye = edge.clone().addScaledVector(out, VOLUTE.rim * D).addScaledVector(along, -r);
    return { eye, rim: Array.from({ length: steps }, (_, k) => {
      const a = (k / steps) * Math.PI * 2;
      return eye.clone().addScaledVector(along, r * Math.cos(a)).add(new THREE.Vector3(0, r * Math.sin(a), 0));
    }) };
  });
  const [front, side] = rims;
  if (front === undefined || side === undefined) return;
  b.polygon(front.rim);
  b.polygon([...side.rim].reverse());
  b.grid([side.rim, front.rim], { wrapU: true });
  faces.forEach(({ along, out, way }, f) => {
    const eye = rims[f]?.eye ?? edge;
    const place = (x: number, y: number, z: number): THREE.Vector3 => eye.clone().addScaledVector(along, x).add(new THREE.Vector3(0, y, 0)).addScaledVector(out, z);
    // The coil: a ridge that starts under the abacus, runs over the volute's outer edge and winds in to the eye, open only to the drum behind it.
    const coil = [...spiral(0, 0, r * 0.93, r * 0.5, Math.PI * 0.62, 1.12, 17, true), ...spiral(0, 0, r * 0.5, r * 0.2, Math.PI * 0.62 - Math.PI * 2 * 1.12, 0.8, 6, true).slice(1)];
    const rows = coil.map(([x, y], k) => {
      const wide = (0.024 - 0.011 * (k / (coil.length - 1))) * D;
      const l = Math.hypot(x, y) || 1;
      const [ux, uy] = [x / l, y / l];
      return [place(x - ux * wide, y - uy * wide, 0), place(x + ux * wide * 0.2, y + uy * wide * 0.2, wide * 1.15), place(x + ux * wide, y + uy * wide, 0)];
    });
    // Each flank shades smoothly along the coil and meets the other in a sharp ridge.
    for (const i of [0, 1]) b.grid(rows.map((row) => row.slice(i, i + 2)), { flip: way > 0 });
    const first = rows[0] ?? [];
    const last = rows.at(-1) ?? [];
    b.polygon(way > 0 ? first : [...first].reverse());
    b.polygon(way > 0 ? [...last].reverse() : last);
    const ring = Array.from({ length: 6 }, (_, k) => {
      const a = ((k / 6) * Math.PI * 2 + 0.3) * way;
      return place(0.034 * D * Math.cos(a), 0.034 * D * Math.sin(a), 0);
    });
    const tip = place(0, 0, 0.036 * D);
    ring.forEach((p, k) => { b.polygon([p, ring[(k + 1) % ring.length] ?? p, tip]); });
  });
}

/** An egg of the echinus: half an egg closed at the back, its middle at `centre`, facing `out`, with `up` along its length. */
function eggInto(b: MeshBuilder, centre: THREE.Vector3, out: THREE.Vector3, up: THREE.Vector3, wide: number, long: number, deep: number): void {
  const side = new THREE.Vector3().crossVectors(up, out).normalize();
  const steps = 4;
  const ring = (k: number, share: number, depth: number): THREE.Vector3 => {
    const a = ((k + 0.5) / steps) * Math.PI * 2;
    return centre.clone().addScaledVector(side, wide * share * Math.cos(a)).addScaledVector(up, long * share * Math.sin(a)).addScaledVector(out, depth);
  };
  const rows = [[1, 0], [0.74, 0.68 * deep], [0, deep]].map(([share = 0, depth = 0]) => Array.from({ length: steps }, (_, k) => ring(k, share, depth)));
  b.grid(rows, { wrapU: true });
  b.polygon([...(rows[0] ?? [])].reverse());
}

/** The capital from the astragal's top at y = 0, where the shaft's radius is `rt`; it closes the turned surface. */
function capitalInto(b: MeshBuilder, D: number, rt: number): void {
  // The echinus, an ovolo carved with eggs, three of them clear of the volutes on each side.
  const swell = 0.09 * D;
  const high = 0.135 * D;
  const ovolo = Array.from({ length: 4 }, (_, k): Turn => {
    const t = (Math.PI / 2) * (k / 3);
    return [rt + swell * Math.sin(t), high * (1 - Math.cos(t)), Math.sin(t) / swell, -Math.cos(t) / high];
  });
  turn(b, [ovolo], FLUTES);
  disc(b, rt + swell, high, FLUTES, true);
  for (let q = 0; q < 4; q++) {
    for (const k of [-1, 0, 1]) {
      const a = (q * Math.PI) / 2 + k * 0.33;
      const out = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
      const lean = 0.72;
      const face = out.clone().multiplyScalar(Math.cos(lean)).setY(-Math.sin(lean));
      const up = out.clone().multiplyScalar(Math.sin(lean)).setY(Math.cos(lean));
      const centre = out.clone().multiplyScalar(rt + swell * 0.66).setY(high * 0.42);
      eggInto(b, centre, face, up, 0.052 * D, 0.066 * D, 0.045 * D);
    }
  }
  // The block the volutes spring from, and the abacus over it: a fillet, a hollow and a rounded edge, its sides hollowed in plan.
  abacusInto(b, 0.55 * D, 0.1 * D, 0.05 * D, [[0.085 * D, 0.1 * D], [0.04 * D, 0.262 * D]]);
  abacusInto(b, 0.6 * D, 0.1 * D, 0.045 * D, [[0.03 * D, 0.262 * D], [0.016 * D, 0.308 * D], [0, 0.312 * D], [0, 0.345 * D], [0.012 * D, 0.36 * D]]);
  for (let q = 0; q < 4; q++) {
    const from = b.vertexCount;
    voluteInto(b, D);
    // The flower in the middle of the abacus's side.
    eggInto(b, new THREE.Vector3(0, 0.3 * D, 0.45 * D), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), 0.06 * D, 0.055 * D, 0.06 * D);
    b.transform(from, new THREE.Matrix4().makeRotationY((q * Math.PI) / 2));
  }
}

/** An Ionic column in one piece. See the header for its form and frame. */
export function ionicColumn(params: IonicColumnParams): THREE.BufferGeometry {
  const D = positive('ionicColumn', 'diameter', params.diameter);
  const height = positive('ionicColumn', 'height', params.height);
  const baseHeight = BASE_HEIGHT * D;
  const capitalHeight = ORDER_PROPORTIONS.ionic.capital * D;
  const shaftHeight = height - baseHeight - capitalHeight;
  require('ionicColumn', shaftHeight >= 4 * D, `height ${String(height)} leaves less than four diameters of shaft; use at least ${(baseHeight + capitalHeight + 4 * D).toFixed(3)}.`);
  return cached('ionicColumn', { diameter: D, height }, () => {
    const spec: ShaftSpec = { diameter: D, height: shaftHeight, taper: TAPER, fluted: true, flutes: FLUTES, detail: 'high' };
    const b = new MeshBuilder();
    turnedColumnInto(b, spec, CUT);
    const mark = b.vertexCount;
    capitalInto(b, D, shaftRadius(spec, shaftHeight));
    b.transform(mark, new THREE.Matrix4().makeTranslation(0, baseHeight + shaftHeight, 0));
    return b.build();
  });
}
