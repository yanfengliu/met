/**
 * The steel posts and the thin cables that keep visitors a pace off the Temple of Dendur's walls. In P4 the posts along the south side stand about 0.65 m high
 * (60 to 80 pixels from disc to head in the solved view, 807 pixels high). The cable is left off between the two middle posts of the front, so
 * a visitor can walk into the porch, as people do in interior-images.md #13 and #39.
 */
import { Matrix4, MeshStandardMaterial, Vector3 } from 'three';

import type { Kit } from '../../build/types.js';
import { laid } from './dendur-laid.js';
import type { Stones } from './dendur-stones.js';
import { DAIS, DAIS_TOP_Y } from './plan.js';

/** Brushed steel, its colour in the points: the cables, which a walker passes through, and the rail before the gate, which holds a walker (./sackler.ts). */
const steel = new MeshStandardMaterial({ name: 'rn-dendurSteel', color: '#ffffff', vertexColors: true, roughness: 0.32, metalness: 0.9 });
steel.userData['solid'] = false;
export const railSteel = new MeshStandardMaterial({ name: 'rn-dendurRail', color: '#949492', roughness: 0.32, metalness: 0.9 });

const HIGH = 0.65;
/** Both runs end on the west coping. Keep the whole 0.3 m disc on it. */
const END = DAIS.minZ + 0.18;
/** The posts, x and z, in the order the cable runs, and the pairs with no cable between them. */
const POSTS = [[128.4, END], [128.9, -79.4], [128.6, -76.25], [130.6, -76.1], [135.9, -76.1], [137.9, -76.1], [138.0, -79.4], [138.0, END]] as const;
const OPEN_AFTER = 3;

const TINT = [0.58, 0.58, 0.57] as const;

/** A closed tube of `sides` through `path`, each point with its own radius, its ends flat. */
function tube(b: Stones, path: readonly (readonly [Vector3, number])[], sides: number): void {
  const rings = path.map(([p, r], k) => {
    const before = path[Math.max(0, k - 1)]?.[0] ?? p, after = path[Math.min(path.length - 1, k + 1)]?.[0] ?? p;
    const way = after.clone().sub(before).normalize();
    const across = Math.abs(way.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0).cross(way).normalize();
    const third = new Vector3().crossVectors(way, across).normalize();
    // Clockwise seen along the way: counter-clockwise from before the first ring.
    return Array.from({ length: sides }, (_, i) => {
      const a = (-2 * Math.PI * i) / sides;
      const q = p.clone().addScaledVector(across, r * Math.cos(a)).addScaledVector(third, r * Math.sin(a));
      return [q.x, q.y, q.z] as const;
    });
  });
  b.loft(rings, [], { tint: TINT });
}

function ropes(b: Stones): void {
  for (const [x, z] of POSTS) {
    const at = (y: number): Vector3 => new Vector3(x, DAIS_TOP_Y + y, z);
    // On the coping the stone can dip just under 3 mm below the paving.
    tube(b, [[at(z === END ? -0.003 : 0), 0.15], [at(0.009), 0.15], [at(0.0135), 0.135]], 16);
    tube(b, [[at(0.012), 0.0135], [at(HIGH - 0.012), 0.0135], [at(HIGH), 0.009]], 8);
  }
  POSTS.slice(0, -1).forEach(([x, z], k) => {
    if (k === OPEN_AFTER) return;
    const [x2, z2] = POSTS[k + 1] ?? [x, z];
    const long = Math.hypot(x2 - x, z2 - z);
    const sag = 0.032 * long;
    // End each cable 8 mm from the axis, within the steel even on the longest spans.
    const inset = 0.008 / long;
    const path = Array.from({ length: 9 }, (_, i): [Vector3, number] => {
      const t = inset + ((1 - 2 * inset) * i) / 8;
      return [new Vector3(x + (x2 - x) * t, DAIS_TOP_Y + HIGH - 0.045 - 4 * sag * t * (1 - t), z + (z2 - z) * t), 0.0035];
    });
    tube(b, path, 4);
  });
}

export function addRopes(kit: Kit): void {
  kit.add(laid('dendur-ropes', ropes), steel, new Matrix4());
}
