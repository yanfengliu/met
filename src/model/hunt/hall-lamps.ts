/**
 * The Great Hall's lamps as fittings (P2, TheCatalyst31 2025; P1, Daderot 2020): squat opal glass bowls with a small opal cap over a thin bronze band and a
 * drop under them, hung on three chains that meet at a ring, and pairs of small white spotlights on the vaults. ./lamps.ts holds where they are and what
 * light they give.
 */
import * as THREE from 'three';

import type { Kit } from '../../build/types.js';
import { MeshBuilder, ProfilePen, type V2 } from '../lib/index.js';
import { latheInto } from '../lib/sweep.js';
import { palette } from '../palette.js';
import { HALL_WEST_Z, NAVE_MID_Z, SECOND } from './dims.js';
import { lazy, pruned } from './hall-build.js';
import { tube } from './hall-carving.js';
import { Fittings, print } from './hall-print.js';
import { BAR, BARS, BOWL_R, PENDANTS, ROWS, SPOT_GAP, SPOT_PAIRS, SPOT_REACH, type Pendant } from './lamps.js';
import { at, scaled } from './shapes.js';
import { STRIP } from './uplights.js';

/** Lit opal glass: brightest where one looks through it at the lamps inside, dimmer where the glass turns away. */
export const opal = new THREE.MeshStandardMaterial({ name: 'huntOpalGlass', color: '#f2e8d5', roughness: 0.22, emissive: '#ffe8c8', emissiveIntensity: 0.3 });
opal.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */ `
    #include <emissivemap_fragment>
    totalEmissiveRadiance *= mix(vec3(.22, .18, .13), vec3(1.), pow(saturate(dot(normal, normalize(vViewPosition))), 1.3));`);
};
opal.customProgramCacheKey = () => 'met-hall-opal';

/** Steps round the bowl and its band: a chord strays 4 mm from the curve, seen from no nearer than 1.5 m, on the balcony. */
const AROUND = 21;
/** Heights over the bowl's middle: the band round its shoulder, and the ring the chains meet at, which hangs lower on the large lamps of the balcony's corners (interior-images.md #151). */
const BAND = 0.105;
const RING = { small: 1.24, large: 0.68 } as const;

/** The bowl, its widest line just over the level of the origin: 0.74 m across and 0.3 m deep under the band, with its drop and its cap (P2). */
const bowl = lazy(() => {
  const b = new MeshBuilder();
  const r = BOWL_R;
  const under = [0.45, 0.76, 0.945].map((d): V2 => [d * r, 0.03 - 0.232 * Math.sqrt(1 - d * d)]);
  latheInto(b, { points: [[0, -0.202], ...under, [r, 0.03], [0.95 * r, 0.08], [0.86 * r, BAND + 0.01], [0, BAND + 0.012]], closed: false }, { segments: AROUND });
  latheInto(b, new ProfilePen(0, -0.268).to(0.04, -0.255).to(0.052, -0.226).to(0.046, -0.19).to(0, -0.19).open(), { segments: 8 });
  latheInto(b, new ProfilePen(0, BAND).to(0.56 * r, BAND).to(0.56 * r, 0.185).to(0.36 * r, 0.243).to(0, 0.26).open(), { segments: 14 });
  return b.build();
});

/** A chain from `from` to `to`: links that show their broad and their narrow side in turn, as a three-sided tube that swells and narrows. */
function chain(b: MeshBuilder, from: THREE.Vector3, to: THREE.Vector3, link: number): void {
  const steps = 2 * Math.round(from.distanceTo(to) / link);
  tube(b, Array.from({ length: steps + 1 }, (_, i) => from.clone().lerp(to, i / steps)), (t) => (Math.round(t * steps) % 2 === 0 ? 0.0045 : 0.013), 3);
}

/** The bronze: a tip under the drop, the band with its crest of small leaves, the chains, their `ring` and the canopy. `rise` is from the bowl's middle to the ceiling. */
function metal(rise: number, ring: number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  latheInto(b, new ProfilePen(0, -0.325).to(0.02, -0.3).to(0.034, -0.262).to(0, -0.25).open(), { segments: 7 });
  const r = BOWL_R;
  latheInto(b, new ProfilePen(0.85 * r, BAND - 0.02).to(0.955 * r, BAND - 0.02).to(0.955 * r, BAND + 0.018).to(0.85 * r, BAND + 0.026).close(), { segments: AROUND });
  const leaves = 10;
  for (let k = 0; k < leaves; k++) {
    const mark = b.vertexCount;
    // A leaf of the crest: a small pointed lozenge leaning in over the glass.
    const [w, h, d] = [0.026, 0.062, 0.008];
    const [foot, right, tip, left] = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(w, h * 0.45, 0), new THREE.Vector3(0, h, -0.02), new THREE.Vector3(-w, h * 0.45, 0)];
    for (const s of [1, -1]) {
      const ridge = new THREE.Vector3(0, h * 0.45, s * d);
      const loop = s > 0 ? [foot, right, tip, left] : [foot, left, tip, right];
      loop.forEach((q, i) => { b.polygon([q, loop[(i + 1) % 4] ?? q, ridge]); });
    }
    b.transform(mark, new THREE.Matrix4().makeRotationY((k / leaves) * Math.PI * 2).multiply(new THREE.Matrix4().makeTranslation(0, BAND + 0.018, 0.9 * r)));
  }
  for (let k = 0; k < 3; k++) {
    const a = ((k + 0.25) / 3) * Math.PI * 2;
    chain(b, new THREE.Vector3(0.92 * r * Math.sin(a), BAND + 0.01, 0.92 * r * Math.cos(a)), new THREE.Vector3(0.016 * Math.sin(a), ring, 0.016 * Math.cos(a)), 0.22);
  }
  latheInto(b, new ProfilePen(0, ring - 0.035).to(0.032, ring - 0.012).to(0.028, ring + 0.018).to(0, ring + 0.035).open(), { segments: 6 });
  const top = rise - 0.09;
  chain(b, new THREE.Vector3(0, ring + 0.02, 0), new THREE.Vector3(0, top + 0.01, 0), 0.16);
  latheInto(b, new ProfilePen(0, top - 0.02).to(0.045, top + 0.01).to(0.125, top + 0.052).to(0.14, rise - 0.012).to(0.14, rise + 0.01).to(0, rise + 0.01).open(), { segments: 12 });
  return pruned(b.build());
}
const metals = new Map<string, THREE.BufferGeometry>();
function metalFor({ y, ceiling, size }: Pendant): THREE.BufferGeometry {
  const rise = (ceiling - y) / size;
  const key = rise.toFixed(3);
  const known = metals.get(key) ?? metal(rise, size > 1 ? RING.large : RING.small);
  metals.set(key, known);
  return known;
}

/** All the spotlights in one mesh, two short white barrels on a bar, each turned to what it lights; the bars of light under the west lunettes; the rows of small lamps on the end cases; and the strips on the caps of the stair's arch. */
const spotlights = lazy(() => {
  const f = new Fittings();
  const white = { rough: 0.45 };
  const [w, h, d] = [BAR.long / 2, BAR.high / 2, BAR.deep / 2];
  for (const [x, y, z] of BARS) {
    f.plain('#d9d6ce', white, (b) => { b.box([x - w - 0.02, y - h - 0.01, z - d - 0.01], [x + w + 0.02, y - h + 0.012, z + d + 0.01]); });
    f.glow('#fff1d6', 0.16, (b) => { b.box([x - w, y - h + 0.01, z - d], [x + w, y + h, z + d]); });
  }
  for (const [x0, x1] of [[-STRIP.to, -STRIP.from], [STRIP.from, STRIP.to]] as const) {
    const [y, z] = [SECOND + STRIP.y, HALL_WEST_Z + STRIP.z];
    f.plain('#d9d6ce', white, (b) => { b.box([x0, y - 0.055, z - 0.035], [x1, y - 0.01, z + 0.02]); });
    f.glow('#ffe6c4', 1.1, (b) => { b.box([x0 + 0.02, y - 0.02, z - 0.025], [x1 - 0.02, y, z + 0.01]); });
  }
  for (const side of [-1, 1]) {
    for (const k of ROWS.at) {
      const [x, z] = [side * ROWS.x, NAVE_MID_Z + k];
      f.plain('#d9d6ce', white, (b) => { b.box([x - 0.05, ROWS.y - 0.01, z - 0.12], [x + 0.05, ROWS.y + 0.05, z + 0.12]); });
      f.glow('#fff1d6', 0.5, (b) => { b.box([x - 0.035, ROWS.y + 0.04, z - 0.1], [x + 0.035, ROWS.y + 0.055, z + 0.1]); });
    }
  }
  for (const { x, y, z, nx, ny, aims } of SPOT_PAIRS) {
    f.plain('#d9d6ce', white, (b) => {
      const out = new THREE.Vector3(nx, ny, 0);
      const mark = b.vertexCount;
      b.box([-0.03, -0.01, -0.31], [0.03, 0.035, 0.31]);
      b.box([-0.012, 0.03, -0.012], [0.012, SPOT_REACH - 0.12, 0.012]);
      b.transform(mark, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), out))));
    });
    aims.forEach((aim, k) => {
      const head = new THREE.Vector3(x + nx * (SPOT_REACH - 0.1), y + ny * (SPOT_REACH - 0.1), z + (k - 0.5) * SPOT_GAP);
      const way = new THREE.Vector3(...aim).sub(head).normalize();
      const turn = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way)).setPosition(head);
      const barrel = f.vertexCount;
      f.plain('#e4e1d9', white, (b) => { latheInto(b, new ProfilePen(0, -0.12).to(0.06, -0.105).to(0.074, -0.08).to(0.074, 0.1).to(0, 0.098).open(), { segments: 8 }); });
      f.glow('#fff1d6', 1.1, (b) => { latheInto(b, new ProfilePen(0, 0.09).to(0.062, 0.1005).to(0, 0.1005).open(), { segments: 8 }); });
      f.move(barrel, turn);
    });
  }
  return f.build();
});

export function lamps(kit: Kit): void {
  for (const p of PENDANTS) {
    const m = scaled(p.x, p.y, p.z, p.size, p.size, p.size);
    kit.add(bowl(), opal, m);
    kit.add(metalFor(p), palette.bronze, m);
  }
  kit.add(spotlights(), print, at(0, 0, 0));
}
