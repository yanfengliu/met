/**
 * A repeat of each moulding, drawn in rail widths (x 0..2 along the rail, y 0..1 from the outside
 * towards the picture). The Met photographs in docs/research/frames.md guide the profiles and ornament.
 * RG stores the tangent normal, B the light left in the recesses and A the coverage of the inlay
 * or secondary material, e.g. the paper in a mount. Each layer has its own mip chain.
 */
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';

export const MOULDINGS = ['palmette', 'bead', 'cove', 'ripple', 'paper', 'scroll', 'cloth', 'plain'] as const;
export type Moulding = (typeof MOULDINGS)[number];

const ACROSS = 128;
const ALONG = 2 * ACROSS;
const TAU = 2 * Math.PI;
const clamp = (t: number): number => Math.min(1, Math.max(0, t));
const squared = (x: number): number => x * x;
const round = (x: number): number => Math.sqrt(Math.max(0, 1 - x * x));
const roll = (y: number, centre: number, radius: number): number => round((y - centre) / radius);
const bead = (x: number, y: number): number => Math.sqrt(Math.max(0, 1 - x * x - y * y));
const cycle = (x: number, turns: number): number => x * turns - Math.floor(x * turns) - .5;

/** A raised shield between two sprays. A tendril leaves the point, curls over and buds at the tip. */
function cartouche(x: number, y: number): number {
  const u = Math.abs(x - 1);
  const v = y - .38;
  const height = .153 * (1 - .43 * clamp((u - .17) * 10));
  const shield = bead((u / .331) ** 3, v / height);
  const stem = .098 * Math.sin(8 * (u - .36));
  const vine = roll(v, stem, .015) * clamp((u - .27) * 18) * clamp((.97 - u) * 24);
  const curl = roll(Math.sqrt(squared(u - .68) + squared(v - .06)), .071, .012);
  const leaf = bead((u - .48) / .132, (v + .031 + .61 * (u - .48)) / .034);
  const tip = bead((u - .852) / .084, (v - .073 + .54 * (u - .852)) / .027);
  const bud = bead((u - .687) / .033, (v - .059) / .028);
  return .034 * shield + .012 * Math.max(vine, curl) + .024 * Math.max(leaf, tip, bud);
}

/** The fan at the sight edge of 436535, with a fluted shell and a pair of little feet. */
function palmette(x: number, y: number): number {
  const u = Math.abs(cycle(x, 2)) * .5;
  const t = clamp((y - .744) / .196);
  const span = .06 + .151 * t;
  const ribs = .65 + .35 * Math.cos(TAU * 3 * u / span);
  const fan = bead(u / span, (y - .835 + .06 * u / span) / .09);
  const foot = roll(Math.sqrt(squared(u - .181) + squared(y - .813)), .038, .013);
  return .036 * ribs * fan + .014 * foot;
}

/** One tool cut through the profile. Keep the plate smooth between the lifted edges. */
function hollow(y: number): number {
  return .07 * roll(y, .102, .098) + .024 * roll(y, .201, .031)
    - .128 * roll(y, .504, .266) + .037 * roll(y, .79, .03) + .046 * roll(y, .924, .065);
}

type Cut = (x: number, y: number) => number;
const height: Record<Moulding, Cut> = {
  palmette: (x, y) => {
    const rim = .016 * roll(y, .035, .027) + .027 * roll(y, .098, .028) + .089 * roll(y, .383, .256);
    const slip = .02 * roll(y, .625, .02) - .029 * roll(y, .691, .046) + .04 * roll(y, .838, .109) + .02 * roll(y, .971, .02);
    return rim + slip + (y < .61 ? cartouche(x, y) : palmette(x, y));
  },
  bead: (x, y) => hollow(y) + .047 * bead(cycle(x, 5) / .445, (y - .09) / .069)
    + .028 * bead(cycle(x, 10) / .47, (y - .855) / .036),
  cove: (_, y) => hollow(y) + .015 * roll(y, .848, .02),
  // Ripple-cut pearwood like 461703, with a carved hollow and a band of leaves.
  ripple: (x, y) => {
    const ripple = .009 * Math.cos(TAU * 18 * x);
    return .049 * roll(y, .056, .043) + .043 * roll(y, .19, .074)
      - .069 * roll(y, .357, .103) + .014 * roll(y, .484, .018) + .057 * roll(y, .554, .053)
      - .023 * roll(y, .733, .114) + .031 * roll(y, .907, .051) + .013 * roll(y, .981, .012)
      + (y < .25 || (y > .49 && y < .953) ? ripple : 0);
  },
  paper: (_, y) => .093 * clamp((.233 - y) / .055) + .009 * roll(y, .058, .052) - .019 * clamp((y - .968) / .023),
  scroll: (_, y) => .006 * roll(y, .082, .014) + .007 * roll(y, .859, .02) + .006 * roll(y, .966, .017),
  cloth: (_, y) => .008 * roll(y, .054, .047) - .005 * roll(y, .95, .032),
  plain: (_, y) => .05 * clamp((.334 - y) / .045) - .016 * roll(y, .933, .045),
};

function inlay(kind: Moulding, x: number, y: number): number {
  switch (kind) {
    case 'ripple': {
      const v = Math.abs(y - .357);
      const leaf = bead((cycle(x - 1.1 * v, 7) / .195), (v - .041) / .035);
      return y > .956 ? 1 : Math.max(leaf, .62 * roll(v, 0, .0065));
    }
    case 'paper': return y > .225 ? 1 : 0;
    case 'scroll': {
      const diamond = Math.abs(cycle(x, 10)) + Math.abs(cycle(y, 10));
      return y < .075 || y > .875 ? .38 : .9 - .13 * roll(diamond, .5, .112);
    }
    case 'cloth': return y < .065 ? .35 : .82;
    case 'plain': return y < .328 ? 0 : .85;
    default: return 1;
  }
}

const byte = (t: number): number => Math.round(clamp(t) * 255);

/** Light lost between nearby ridges. The height samples wrap along the moulding only. */
function cutLayer(kind: Moulding, out: Uint8Array, start: number): void {
  const h = new Float32Array(ALONG * ACROSS);
  const sample = (x: number, y: number): number => h[Math.min(ACROSS - 1, Math.max(0, y)) * ALONG + (x & (ALONG - 1))] ?? 0;
  const cut = height[kind];
  for (let y = 0; y < ACROSS; ++y) {
    for (let x = 0; x < ALONG; ++x) {
      const u = (x + .5) / ACROSS, v = (y + .5) / ACROSS;
      const i = y * ALONG + x;
      h[i] = cut(u, v);
      out[start + 4 * i + 3] = byte(inlay(kind, u, v));
    }
  }
  for (let y = 0; y < ACROSS; ++y) {
    for (let x = 0; x < ALONG; ++x) {
      const i = start + 4 * (y * ALONG + x);
      const dx = (sample(x - 1, y) - sample(x + 1, y)) * ACROSS * .5;
      const dy = (sample(x, y - 1) - sample(x, y + 1)) * ACROSS * .5;
      const length = Math.sqrt(dx * dx + dy * dy + 1);
      const z = sample(x, y);
      const across = sample(x, y - 4) + sample(x, y + 4) - 2 * z;
      const along = sample(x - 3, y) + sample(x + 3, y) - 2 * z;
      const shade = clamp(Math.max(0, across) * 11 + Math.max(0, along) * 14);
      out[i] = byte(.5 + .5 * dx / length);
      out[i + 1] = byte(.5 + .5 * dy / length);
      out[i + 2] = byte(.865 + z * .95 - shade * .69);
    }
  }
}

/** Called only for the material's first compile. Placement and collision never need the texels. */
export function frameRelief(): DataArrayTexture {
  const count = MOULDINGS.length;
  const stride = 4 * ALONG * ACROSS;
  const data = new Uint8Array(count * stride);
  MOULDINGS.forEach((kind, i) => { cutLayer(kind, data, i * stride); });
  const tile = new DataArrayTexture(data, ALONG, ACROSS, count);
  tile.wrapS = RepeatWrapping;
  tile.magFilter = LinearFilter;
  tile.minFilter = LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.anisotropy = 4;
  tile.needsUpdate = true;
  return tile;
}
