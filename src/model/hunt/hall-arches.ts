/**
 * The Great Hall's stone arches (1900–1902): across the nave on the four pier lines, along both long walls, and round the passages that lead from bay to bay
 * along the balcony. All of them wear one archivolt (interior-images.md #151 and #160, from near and from straight in front): a narrow fillet, egg and
 * dart, a broad fascia, a row of beads, two narrower fasciae and a rounded edge. Under it the great arches have a long moulded panel sunk in their soffits.
 * Every arch is drawn about its own centre and goes on straight down from there to the impost it stands on.
 */
import * as THREE from 'three';

import { MeshBuilder, type V2 } from '../lib/index.js';
import { NAVE_MID_Z, PIER_X, SECOND } from './dims.js';
import { arc, archSweep, lazy, part, risen, type ArchLines } from './hall-build.js';
import { lump } from './hall-carving.js';
import { ARCH_R, BAND, BAY_HALF, CROWN, IMPOST_TOP, NAVE_HALF, PIER, PLINTH, SPRING, WALL_ARCH_HALF } from './hall-dims.js';
import { ARCH_FACE } from './hall-finish.js';
import { BASE_PROFILE } from './hall-niche.js';
import { IMPOST_PROFILE } from './hall-piers.js';
import { at } from './shapes.js';

/** The long walls' arches, and the transverse ones, from their intrados to the lines the pendentives spring from. */
export const WALL_ARCH: ArchLines = { inner: [WALL_ARCH_HALF, CROWN.inner], outer: [BAY_HALF, CROWN.outer] };
const NAVE_ARCH: ArchLines = { inner: [ARCH_R - 0.02, CROWN.inner], outer: [CROWN.outer, CROWN.outer] };

/**
 * The archivolt at `h` along an arch's thickness, from its outer edge in to the soffit, as metres out from the intrados and along the thickness.
 * ./hall-finish.ts draws the carving, the beads and the stones' joints at these distances from the intrados.
 */
export const archivolt = (h: number): V2[] => [
  [1.08, h - 0.3], [1.08, h + 0.17], [1.04, h + 0.168], [ARCH_FACE.carved[1], h + 0.152], [ARCH_FACE.carved[0], h + 0.09], [0.8, h + 0.078], [0.79, h + 0.052],
  [0.456, h + 0.052], [0.448, h + 0.068], [0.39, h + 0.066], [0.382, h + 0.03], [0.176, h + 0.028], [0.166, h + 0.012], [0.03, h + 0.006], [0, h - 0.035],
];
/** For a band of another width: what `v` stands for each distance from its intrados, given at a few of them, so that ./hall-finish.ts finds its beads and its carving. */
export const faceV = (stops: readonly V2[]) => (d: number): number => {
  const k = stops.findIndex(([at]) => d <= at);
  const [a, b] = [stops[k - 1], stops[k]];
  return b === undefined ? (stops.at(-1)?.[1] ?? 0) : a === undefined ? b[1] : a[1] + ((d - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
};
/** The geometry in `b`, whose vertices from `plain` on belong to stonework that is no arch: ./hall-finish.ts draws neither joints nor carving on them. */
export function dressed(b: MeshBuilder, plain: number): THREE.BufferGeometry {
  const g = b.build();
  const uv = g.getAttribute('uv');
  for (let k = plain; k < uv.count; k++) uv.setXY(k, 0.5, 0.7);
  return g;
}
const mirror = (points: readonly V2[], about = 0): V2[] => [...points].reverse().map(([d, y]) => [d, 2 * about - y]);

/**
 * The frame of the panel sunk in a soffit, from its margin at `h` in to its field, `SUNK` deep (interior-images.md #151): a quirk, a broad ovolo, a fillet
 * and a hollow. The long walls' panels have a margin of 0.29 m to either side, and every panel ends just under the arch's centre.
 */
const SUNK = 0.085;
const MARGIN = 0.29;
const PANEL_FOOT = -0.055;
const sunk = (h: number): V2[] => [[0, h], [0.024, h - 0.004], [0.032, h - 0.035], [0.055, h - 0.105], [0.056, h - 0.13], [SUNK, h - 0.165]];
/** Pieces of the great arches' half rounds: a chord strays 9 mm from the curve. */
const TURNS = 30;

/** The two blocks that close a sunk panel at its feet, from `from` to `to` across the soffit and a finger into the stone behind it. */
function feet(b: MeshBuilder, half: number, from: number, to: number): void {
  for (const s of [-1, 1]) {
    const [x0, x1] = s > 0 ? [half, half + SUNK + 0.02] : [-half - SUNK - 0.02, -half];
    b.box([x0, -PLINTH, from], [x1, PANEL_FOOT, to]);
  }
}

/** A transverse arch, its thickness centred on z = 0. */
function transverse(b: MeshBuilder, half: boolean): void {
  const h = PIER.nave;
  // The end arches are half as thick. Their back is plain and goes up into the masonry of the end bays' vaults.
  const back: V2[] = half ? [[SUNK, 0.2], [0.03, 0.17], [0, 0.14], [0, 0.02], [0.03, 0], [1.3, 0]] : [...mirror(sunk(h - 0.27)), ...mirror(archivolt(h))];
  // Beads and carving are drawn on the faces alone: the plain back keeps to a line between them.
  const v = (d: number, y: number): number => (half && y < 0.1 ? Math.min(d, ARCH_FACE.bead - 0.1) : d);
  archSweep(b, { points: [...archivolt(h), ...sunk(h - 0.27), ...back], closed: true }, NAVE_ARCH, BAND, TURNS, { v, stilt: PLINTH });
  feet(b, NAVE_ARCH.inner[0], half ? 0.14 : 0.27 - h, h - 0.27);
}

/**
 * The masonry over a transverse arch, from `z0` to `z1` through its thickness: from inside its stone up into the slab round the domes (./hall-domes.ts). Its two
 * faces lie in the pendentives and its ends in the balconies' masonry, so they are left off. A hollow there would tell the light that is traced of the dark in it.
 * Its foot is where the arch's back leaves that masonry: any lower, and the two would run through each other for longer than the walk's rule allows.
 */
function overArch(b: MeshBuilder, z0: number, z1: number): void {
  const [r, out, foot, top] = [7.15, NAVE_HALF + 0.07, 0.6, 8.4];
  const t = Math.asin(foot / r);
  const under: V2[] = [[-out, foot], ...arc(0, 0, r, r, Math.PI - t, t, 8), [out, foot]];
  const strip = ([x0, y0]: V2, [x1, y1]: V2, a: number, c: number): void => {
    b.polygon([[x0, y0, a], [x1, y1, a], [x1, y1, c], [x0, y0, c]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  };
  under.slice(1).forEach((q, k) => { strip(under[k] ?? q, q, z0, z1); });
  strip([-out, top], [out, top], z1, z0);
}

/**
 * Where two archivolts come down to one corner of a pier their carving ends in a drop: two small scrolls over four rows of leaves and a bud (P1 at the north-east
 * pier, P2 at the north-west one). It is drawn on the plane across the corner, y up from the arches' centres.
 */
function leafDrop(b: MeshBuilder): void {
  const z = 0.235;
  for (const s of [-1, 1]) {
    lump(b, s * 0.062, 0.8, z, 0.07, 0.07, 0.12, 6);
    for (let k = 0; k < 4; k++) lump(b, s * 0.045, 0.08 + 0.165 * k, z, 0.05, 0.13, 0.11 + 0.01 * k, 5, -s * 0.5);
  }
  lump(b, 0, -0.045, z, 0.045, 0.1, 0.1, 6);
}

/** The four arches across the nave, in world coordinates, with the leaves at their feet. */
export const transverseArches = lazy(() => {
  const b = new MeshBuilder();
  const arch = (end: boolean): THREE.BufferGeometry => part((c) => {
    transverse(c, end);
    // Over the end arches it starts in the end bays' masonry (./hall-ends.ts).
    overArch(c, end ? 0.03 : -PIER.nave - 0.005, PIER.nave + 0.005);
  });
  const [middle, end] = [arch(false), arch(true)];
  for (const x of PIER_X) b.append(Math.abs(x) > 20 ? end : middle, at(x, SPRING, NAVE_MID_Z, x > 0 ? -Math.PI / 2 : Math.PI / 2));
  const drop = part(leafDrop);
  const plain = b.vertexCount;
  for (const x of PIER_X) for (const s of [-1, 1]) for (const e of [-1, 1]) {
    // The end piers have no bay beyond them.
    if (Math.abs(x) > 20 && Math.sign(x) === s) continue;
    b.append(drop, at(x + s * PIER.nave, SPRING, NAVE_MID_Z + e * NAVE_HALF, Math.atan2(s, -e)));
  }
  return dressed(b, plain);
});

/** One arch of a long wall, as thick as the piers' arms, its face toward the nave (+Z) on z = 0 and the same archivolt toward the balcony. */
export const wallArch = lazy(() => {
  const b = new MeshBuilder();
  const mid = -PIER.depth / 2;
  archSweep(b, { points: [...archivolt(0), ...sunk(-MARGIN), ...mirror(sunk(-MARGIN), mid), ...mirror(archivolt(0), mid)], closed: true }, WALL_ARCH, BAND, TURNS, { stilt: PLINTH });
  feet(b, WALL_ARCH.inner[0], MARGIN - PIER.depth, -MARGIN);
  return b.build();
});

/**
 * A passage along the balcony from one bay to the next (interior-images.md #151): an arch as thick as the wall between the vaults, its archivolt on both faces
 * and a moulded rib round the middle of its soffit, on posts that stand against the pier's back and the outer wall. Its centre lies a little under the great
 * arches'. `half` and `clear` are half its thickness and half its width between the posts, which are `post` to either side of the pier's middle.
 */
export const PASSAGE = { r: 1.88, band: 0.566, half: 1.545, clear: 1.9, centre: SECOND + 3.03 - SPRING, post: PIER.nave } as const;
const RIB = { half: 0.17, proud: 0.14 } as const;
/** A profile without its smallest steps, for places seen from farther off: no point within 2.6 cm of the last but the first and the last themselves. */
export const plainer = (profile: readonly V2[]): V2[] => {
  const kept: V2[] = [];
  profile.forEach((p, k) => {
    const last = kept.at(-1);
    if (last === undefined || k === profile.length - 1 || Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.026) kept.push(p);
  });
  return kept;
};
const passageV = faceV([[0, 0], [0.165, 0.38], [0.22, 0.452], [0.42, 0.78], [0.43, ARCH_FACE.carved[0]], [0.535, ARCH_FACE.carved[1]], [0.6, 1.06]]);

/**
 * Local x runs across the passage, from the outer wall to the pier's back, z through it, and y is up from the great arches' centres. `wall` and `pier` are how
 * far its middle lies from the two.
 */
export function passage(wall: number, pier: number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const { r, band, half: f, clear, centre, post } = PASSAGE;
  const face: V2[] = [
    [band, f - 0.2], [band, f + 0.03], [0.535, f + 0.025], [0.43, f - 0.025], [0.42, f - 0.04], [0.385, f - 0.055], [0.222, f - 0.055], [0.17, f - 0.047], [0.165, f - 0.065], [0.02, f - 0.08], [0, f - 0.11],
  ];
  const [w, p] = [RIB.half, RIB.proud];
  const rib: V2[] = [[0, w + 0.02], [-0.055, w + 0.01], [-0.06, w - 0.06], [-p, w - 0.1]];
  archSweep(b, { points: [...face, ...rib, ...mirror(rib), ...mirror(face)], closed: true }, { inner: [r, r], outer: [r + band, r + band] }, band, 16, { stones: 21, v: passageV, stilt: centre + PLINTH });
  b.transform(0, at(0, centre, 0));
  const plain = b.vertexCount;
  // The posts, with the rib's strip on their inner faces, under an impost in line with the piers' that stands out less.
  const profile: V2[] = [...plainer(BASE_PROFILE).map(([d, y]): V2 => [d * 0.8, SECOND - SPRING + y]), ...plainer(IMPOST_PROFILE).map(([d, y]): V2 => [d * 0.74, Math.min(y, IMPOST_TOP - 0.003) - SPRING])];
  for (const [s, far] of [[-1, wall], [1, pier]] as const) {
    const [back, strip] = [s * (far + 0.02), s * (clear - p + 0.01)];
    const plan: V2[] = [[back, post], [s * clear, post], [s * clear, w], [strip, w], [strip, -w], [s * clear, -w], [s * clear, -post], [back, -post]];
    risen(b, s < 0 ? plan : plan.reverse(), profile);
  }
  return dressed(b, plain);
}
