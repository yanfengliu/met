/**
 * The Petrie Court's pedestals, as its photographs show them (docs/research/interior-images.md #33, #46): a block of pale beige stone with a plain base and a cap that
 * stand out from its die. One shape in the unit box serves them all, drawn out to each work's footprint; its proportions are an estimate.
 */
import { MeshStandardMaterial, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { surfaced } from '../finishes.js';
import { MeshBuilder } from '../lib/builder.js';

export const pedestalStone = surfaced(new MeshStandardMaterial({ name: 'petriePedestal', color: '#c4baa6', roughness: 0.68 }), 'plaster');

/** Half the side at each height, from the floor up. */
const PROFILE = [[0.5, 0], [0.5, 0.13], [0.482, 0.155], [0.474, 0.185], [0.474, 0.86], [0.482, 0.885], [0.5, 0.905], [0.5, 1]] as const;

let made: BufferGeometry | undefined;
export function pedestal(): BufferGeometry {
  if (made) return made;
  const b = new MeshBuilder();
  const ring = ([r, y]: readonly [number, number]): Vector3[] => [new Vector3(-r, y, r), new Vector3(r, y, r), new Vector3(r, y, -r), new Vector3(-r, y, -r)];
  const rows = PROFILE.map(ring), first = rows[0] ?? [], last = rows[rows.length - 1] ?? [];
  for (let j = 1; j < rows.length; j += 1) {
    for (let i = 0; i < 4; i += 1) {
      const [a, c, d, e] = [rows[j - 1]?.[i], rows[j - 1]?.[(i + 1) % 4], rows[j]?.[(i + 1) % 4], rows[j]?.[i]];
      if (a && c && d && e) b.polygon([a, c, d, e]);
    }
  }
  b.polygon(last);
  b.polygon([...first].reverse());
  made = b.build();
  return made;
}
