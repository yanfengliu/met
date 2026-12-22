/**
 * A barrel vault pierced by lunettes: the Arms and Armor Court's clerestory windows rise from its cornice into the vault (interior.md, P7), so the vault's intrados
 * is cut round each window's head and a small tunnel (jambs, sill and a round head) runs from the window in the side wall to the vault. The parts library's
 * barrel vault has no penetrations, so this one is built here.
 *
 * Local frame: the vault's axis runs along X, centred at the origin; it springs at y = 0 from z = ±span/2; its intrados is a half ellipse of half-width span/2 and
 * rise `rise` (a stilted vault when rise > span/2). Windows stand in the side walls (z = ±span/2) at `windows` x positions, each `width` wide, its sill `sill` above the
 * springing and its round head springing at `jamb`. The intrados and the tunnels look into the room. The back, unseen in the attic under the roof, closes
 * the vault along vertical lines: the intrados raised BACK, but level just over the tunnels' heads where that is higher, from wall to wall.
 * The vault's hole edges and the tunnels' heads share their sample points, so the groins close without cracks.
 */
import { Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/index.js';

export interface LunetteVaultParams {
  readonly span: number;
  readonly rise: number;
  readonly length: number;
  readonly windows: readonly number[];
  readonly width: number;
  readonly sill: number;
  readonly jamb: number;
}

/** Segments over the vault's crown band; samples across each window's head (cosine-spaced, dense at the springings). */
const CROWN_STEPS = 40;
const HEAD_STEPS = 12; // per quarter-circle
/** The vault's thickness at its crown, and over the tunnels' heads, metres. */
const BACK = 0.3;

export function lunetteVault(p: LunetteVaultParams): BufferGeometry {
  const a = p.span / 2;
  const r = p.width / 2;
  const L = p.length / 2;
  const at = (x: number, phi: number): Vector3 => new Vector3(x, p.rise * Math.sin(phi), a * Math.cos(phi));
  /** Angle on the +Z side where the intrados reaches height y. */
  const phiAt = (y: number): number => Math.asin(Math.min(1, Math.max(0, y / p.rise)));
  const centres = [...p.windows].sort((x, y) => x - y);
  const b = new MeshBuilder();

  // A barrel is straight along its axis. Cut it in horizontal courses, splitting a course only where a window
  // breaks it. A window's many head samples need not be carried over the vault's whole crown.
  const vertex = (x: number, phi: number): number => {
    const normal = new Vector3(0, -Math.sin(phi) / p.rise, -Math.cos(phi) / a).normalize();
    return b.vertexAt(at(x, phi), normal, x, a * phi);
  };
  const strip = (x0: number, x1: number, phi: number, x2: number, x3: number, next: number): void => {
    const l = vertex(x0, phi), r = vertex(x1, phi), u = vertex(x2, next), v = vertex(x3, next);
    if (next > phi) b.quad(l, u, v, r);
    else b.quad(l, r, v, u);
  };
  const whole = (xs: readonly number[], phi: number, next: number): void => {
    for (let k = 1; k < xs.length; k++) strip(xs[k - 1] ?? -L, xs[k] ?? L, phi, xs[k - 1] ?? -L, xs[k] ?? L, next);
  };

  // Half widths of the window from sill to crown. A shared row at each change of slope keeps both
  // the piers and the little tunnel soffits on exactly the same edge. Include a true apex.
  const opening: [number, number][] = [[r, p.sill]];
  for (let i = 1; i <= 3; i++) opening.push([r, p.sill + (p.jamb - p.sill) * i / 3]);
  for (let i = 1; i < HEAD_STEPS; i++) {
    const angle = Math.PI / 2 * i / HEAD_STEPS;
    opening.push([r * Math.cos(angle), p.jamb + r * Math.sin(angle)]);
  }
  opening.push([0, p.jamb + r]);
  const sill = [-L, ...centres.flatMap((x) => [x - r, x + r]), L];
  for (const side of [1, -1]) {
    const angle = (y: number): number => side > 0 ? phiAt(y) : Math.PI - phiAt(y);
    whole(sill, angle(0), angle(p.sill));
    for (let i = 1; i < opening.length; i++) {
      const [w0, y0] = opening[i - 1] ?? [r, p.sill];
      const [w1, y1] = opening[i] ?? [0, p.jamb + r];
      let x0 = -L, x1 = -L;
      for (const x of centres) {
        strip(x0, x - w0, angle(y0), x1, x - w1, angle(y1));
        x0 = x + w0;
        x1 = x + w1;
      }
      strip(x0, L, angle(y0), x1, L, angle(y1));
    }
  }
  const apex = phiAt(p.jamb + r);
  const crown = (i: number): number => apex + (Math.PI - 2 * apex) * i / CROWN_STEPS;
  const bays = [-L, ...centres, L];
  for (let i = 1; i <= CROWN_STEPS; i++) whole(bays, crown(i - 1), crown(i));

  // Sill, jambs and round head of each tunnel. The outline faces the opening from the stone on both sides.
  for (const xc of centres) {
    const outline = [...opening, ...opening.slice(0, -1).reverse().map(([x, y]) => [-x, y] as const)];
    for (const side of [1, -1]) {
      for (let k = 0; k < outline.length; k++) {
        const pa = outline[k];
        const pb = outline[(k + 1) % outline.length];
        if (pa === undefined || pb === undefined) continue;
        const za = side * a * Math.cos(phiAt(pa[1]));
        const zb = side * a * Math.cos(phiAt(pb[1]));
        const xa = xc + pa[0], xb = xc + pb[0];
        const quad = [new Vector3(xa, pa[1], side * a), new Vector3(xb, pb[1], side * a), new Vector3(xb, pb[1], zb), new Vector3(xa, pa[1], za)];
        b.polygon(side > 0 ? quad : quad.reverse());
      }
    }
  }

  // The back, one strip from end to end per step of its section from +Z over to −Z, facing up.
  const level = p.jamb + r + BACK;
  const back = Array.from({ length: CROWN_STEPS + 1 }, (_, k) => {
    const phi = (Math.PI * k) / CROWN_STEPS;
    return [a * Math.cos(phi), Math.max(level, p.rise * Math.sin(phi) + BACK)] as const;
  });
  for (let k = 0; k + 1 < back.length; k += 1) {
    const [z0, y0] = back[k] ?? [0, 0];
    const [z1, y1] = back[k + 1] ?? [0, 0];
    b.polygon([new Vector3(-L, y0, z0), new Vector3(L, y0, z0), new Vector3(L, y1, z1), new Vector3(-L, y1, z1)]);
  }
  return b.build();
}
