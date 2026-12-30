/** Follow a map or a phone with the eyes, using the same pose as the surface in the hand. */
import { headFrame } from '../body/head.js';
import type { Doing } from '../rig/pose.js';
import type { Rig } from '../rig/skin.js';
import { F } from '../sim/person.js';
import type { Person } from '../sim/person.js';
import { LIVE, ROW } from './material.js';
import { B, RIGHT_ARM } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import type { Stance } from '../rig/stance-names.js';
import { figureOf } from '../wear/figures.js';
import type { FigureName } from '../wear/figures.js';
import { readingPoint } from '../wear/held.js';
import type { HeldName } from '../wear/held.js';

const limit = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n));

function points(f: FigureName): { mid: V3; phone: V3; map: V3 } {
  const body = figureOf(f).body, { eyes, scale } = headFrame(body);
  // Centre of the eyeballs, about 12 mm behind the front of the eye (../body/face.ts).
  return { mid: [0, eyes[1], eyes[2] + 0.056 * scale], phone: readingPoint('phone', body), map: readingPoint('map', body) };
}

const frames = { man: points('man'), woman: points('woman') };

function coord(b: Float32Array, i: number, v: V3): number {
  return (b[i] ?? 0) * v[0] + (b[i + 1] ?? 0) * v[1] + (b[i + 2] ?? 0) * v[2] + (b[i + 3] ?? 0);
}

/** Coordinates along the head's orthogonal axes. Dividing by the squared length undoes
 * both the rotation and the separate changes in breadth and depth. The iris is drawn
 * on the unscaled face before the bones turn it back into the room. */
function local(b: Float32Array, column: number, x: number, y: number, z: number): number {
  const u = b[column] ?? 0, v = b[column + 4] ?? 0, w = b[column + 8] ?? 0;
  return (u * x + v * y + w * z) / Math.max(1e-12, u * u + v * v + w * w);
}

const direction: [number, number, number] = [0, 0, 0];
function aim(b: Float32Array, a: number, x: number, y: number, z: number, near = 1e-6): V3 {
  const u = local(b, a, x, y, z), v = local(b, a + 1, x, y, z), w = local(b, a + 2, x, y, z);
  const mm = 12 / Math.max(near, Math.sqrt(u * u + v * v + w * w));
  direction[0] = u * mm;
  direction[1] = v * mm;
  direction[2] = mm;
  return direction;
}

function reading(stance: Stance | undefined, attention: number): number {
  return stance === 'photo' ? 1 : stance === 'phone' || stance === 'phoneTwo' || stance === 'map' ? attention : 0;
}

/** Where an iris lies on the visible surface of a 12 mm eye, in millimetres from centre. The two eyes turn in toward a near object. */
export function writeEyes(out: Float32Array, at: number, bones: Float32Array, row: number, d: Doing, f: FigureName, time: number, id: number, held?: HeldName): number {
  let u = limit(12 * Math.sin(d.gazeX), -3, 3), v = limit(12 * Math.sin(d.gazeY), -2, 2), inward = 0;
  // Follow the simulated line of sight in the room even when the speaker nods or leans.
  const attentive = limit(Math.max(d.talk * 1.22, (Math.abs(d.lookYaw) - 0.36) * 2), 0, 1);
  if (attentive > 0) {
    const a = row + B.head * 12, yaw = d.yaw + d.lookYaw + d.gazeX, pitch = d.lookPitch + d.gazeY;
    const x = Math.sin(yaw) * Math.cos(pitch), y = Math.sin(pitch), z = Math.cos(yaw) * Math.cos(pitch);
    const [across, up] = aim(bones, a, x, y, z);
    u += attentive * (limit(across, -4.6, 4.6) - u);
    v += attentive * (limit(up, -4.1, 3.5) - v);
  }
  if (held === 'phone' || held === 'map') {
    // Keep the short look up at someone coming close. The pose blends a second stance over the first.
    const down = limit((-d.lookPitch - 0.21) / 0.25, 0, 1) * limit((0.38 - Math.abs(d.lookYaw)) / 0.26, 0, 1);
    const heldUp = reading(d.stanceA, down) * d.holdA * (1 - d.holdB) + reading(d.stanceB, down) * d.holdB;
    if (heldUp > 0) {
      const a = row + B.head * 12, b = row + (B.hand + RIGHT_ARM) * 12, { mid } = frames[f], page = frames[f][held];
      const x = coord(bones, b, page) - coord(bones, a, mid), y = coord(bones, b + 4, page) - coord(bones, a + 4, mid), z = coord(bones, b + 8, page) - coord(bones, a + 8, mid);
      const [across, up, mm] = aim(bones, a, x, y, z, 0.16);
      // A small scan across the page. No swimming of the eyes when the same instant is drawn twice.
      const scan = (held === 'map' ? 0.7 : 0.23) * Math.sin(2.3 * time + id) + 0.08 * Math.sin(6.1 * time + 3 * id);
      const weight = heldUp * heldUp * (3 - 2 * heldUp);
      u += weight * (limit(across + scan, -4.8, 4.8) - u);
      v += weight * (limit(up, -5.4, 3) - v);
      inward = weight * (f === 'man' ? 0.0315 : 0.0315 * 0.945) * mm;
    }
  }
  out[at] = u;
  out[at + 1] = v;
  return inward;
}

/** Correct the last few degrees to the face after both bodies have leaned and turned. The pose still decides whether to look across at all. */
export function meetEyes(bones: Float32Array, at: number, row: number, figure: FigureName, other: number, listener: FigureName): void {
  const b = other + B.head * 12, to = frames[listener].mid;
  meetPoint(bones, at, row, figure, coord(bones, b, to), coord(bones, b + 4, to), coord(bones, b + 8, to), 1);
}

function meetPoint(bones: Float32Array, at: number, row: number, figure: FigureName, tx: number, ty: number, tz: number, share: number): void {
  const a = row + B.head * 12, from = frames[figure].mid;
  const x = tx - coord(bones, a, from);
  const y = ty - coord(bones, a + 4, from);
  const z = tz - coord(bones, a + 8, from);
  const distance = Math.sqrt(x * x + y * y + z * z);
  if (distance < 0.15) return;
  const dx = bones[a + 2] ?? 0, dy = bones[a + 6] ?? 0, dz = bones[a + 10] ?? 0;
  const ahead = (dx * x + dy * y + dz * z) / Math.max(1e-6, distance * Math.sqrt(dx * dx + dy * dy + dz * dz));
  const k = limit((ahead - 0.54) / 0.29, 0, 1);
  if (k === 0) return;
  const weight = share * k * k * (3 - 2 * k), [across, up, mm] = aim(bones, a, x, y, z);
  const u = bones[at] ?? 0, v = bones[at + 1] ?? 0;
  bones[at] = u + weight * (limit(across, -4.6, 4.6) - u);
  bones[at + 1] = v + weight * (limit(up, -4.1, 3.5) - v);
  const prior = bones[at + 4] ?? 0;
  bones[at + 4] = prior + weight * ((figure === 'man' ? 0.0315 : 0.0315 * 0.945) * mm - prior);
}

/**
 * Moving the eyes between faces takes about four steps. At each end of a step the four
 * most recent choices contribute in the ratio 1, 3, 3, 1. Blend their effects on the
 * current pose, independent of how many pictures the display has drawn.
 */
export function follow(bones: Float32Array, p: Person, rigs: readonly Rig[], seen: Uint8Array, share: number): void {
  companion(bones, p, rigs, seen, share);
  const amount = p.noticing(share), rig = rigs[p.id];
  if (!rig || amount <= 0) return;
  const { watched: a, watching: b } = p, row = p.id * ROW;
  meetPoint(bones, row + LIVE * 4, row, rig.figure.name,
    a.x + share * (b.x - a.x), a.y + share * (b.y - a.y), a.z + share * (b.z - a.z), amount);
}

function companion(bones: Float32Array, p: Person, rigs: readonly Rig[], seen: Uint8Array, share: number): void {
  const { now, was, id } = p, r = rigs[id], start = F.partner;
  if (!r) return;
  const row = id * ROW, live = row + LIVE * 4, first = now[start] ?? 0;
  if (first === now[start + 1] && first === now[start + 2] && first === now[start + 3] && first === was[start + 3]) {
    if (first === 0) return;
    const target = first - 1, other = rigs[target];
    if (other && seen[target]) meetEyes(bones, live, row, r.figure.name, target * ROW, other.figure.name);
    return;
  }
  const x = bones[live] ?? 0, y = bones[live + 1] ?? 0, inward = bones[live + 4] ?? 0;
  let dx = 0, dy = 0, depth = 0;
  for (let i = 0; i <= 4; i++) {
    const target = ((i === 4 ? was[start + 3] : now[start + i]) ?? 0) - 1;
    if (target < 0 || !seen[target]) continue;
    const other = rigs[target];
    if (!other) continue;
    const weight = ((weights[i + 1] ?? 0) * share + (weights[i] ?? 0) * (1 - share)) / 8;
    bones[live] = x;
    bones[live + 1] = y;
    bones[live + 4] = inward;
    meetEyes(bones, live, row, r.figure.name, target * ROW, other.figure.name);
    dx += weight * ((bones[live] ?? 0) - x);
    dy += weight * ((bones[live + 1] ?? 0) - y);
    depth += weight * ((bones[live + 4] ?? 0) - inward);
  }
  bones[live] = x + dx;
  bones[live + 1] = y + dy;
  bones[live + 4] = inward + depth;
}
const weights = [0, 1, 3, 3, 1, 0];
