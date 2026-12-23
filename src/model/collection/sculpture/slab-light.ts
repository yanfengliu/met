/** The Eleusinian relief's front and two metal finishes. Most other carvings use zero
 * addresses. The first quarter of the horizontal address range is reserved for that
 * sentinel and the two finish codes. Quantization is below 0.01 texel in the 449 × 673 field. */
import { BufferAttribute, DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import type { BufferGeometry, MeshStandardMaterial } from 'three';

import type { ReliefField } from '../../../build/forms.js';
import type { FormRecord } from '../../../build/types.js';
import { texelsOf } from '../../prepared.js';
import { ELEUSIS_HEIGHT, ELEUSIS_WIDTH, eleusisTile } from './eleusis-texture.js';

export function reliefAddress(g: BufferGeometry, record: FormRecord, unit = false): number {
  if (record.id === 247967 || record.id === 11998) {
    // Distinguish the gilding from the patinated cast in its case. Keep
    // the two-byte address on the same material at both resolutions.
    const codes = new Uint8Array(g.getAttribute('position').count * 2);
    const code = record.id === 247967 ? 32 : 12;
    for (let i = 0; i < codes.length; i += 2) codes[i] = code;
    g.setAttribute('uv', new BufferAttribute(codes, 2, true));
    return codes.byteLength;
  }
  if (record.id !== 248899) return 0;
  const width = unit ? 1 : Number(record.w), height = unit ? 1 : Number(record.h);
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const codes = new Uint16Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) <= 0 || n.getZ(i) <= 0) continue;
    codes[2 * i] = Math.round(65535 * (.625 + .75 * p.getX(i) / width));
    codes[2 * i + 1] = Math.round(65535 * p.getY(i) / height);
  }
  g.setAttribute('uv', new BufferAttribute(codes, 2, true));
  return codes.byteLength;
}

function makeTile(rgba: Uint8Array, width: number, height: number): DataTexture {
  const tile = new DataTexture(rgba, width, height);
  tile.magFilter = LinearFilter;
  tile.minFilter = LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.anisotropy = 4;
  tile.needsUpdate = true;
  return tile;
}

let coarse: DataTexture | undefined;
const initial = (): DataTexture => coarse ??= makeTile(texelsOf('eleusis', eleusisTile), ELEUSIS_WIDTH, ELEUSIS_HEIGHT);
const slots = new WeakMap<MeshStandardMaterial, { value: DataTexture }>();

/** The two programs of one material, with and without contact shading, see the
 * same tile. There is only one Eleusinian relief in the building. */
export function reliefTile(material?: MeshStandardMaterial): { value: DataTexture } {
  if (!material) return { value: initial() };
  let slot = slots.get(material);
  if (!slot) {
    slot = { value: initial() };
    slots.set(material, slot);
  }
  return slot;
}

/** Fine pixels arrive from the worker with the near mesh, counted in its cache
 * entry. Only that material changes. A cache eviction frees both together. */
export function mountField(material: MeshStandardMaterial, g: BufferGeometry, field: ReliefField): void {
  const uniform = reliefTile(material);
  const texture = makeTile(field.rgba, field.width, field.height);
  uniform.value = texture;
  g.addEventListener('dispose', () => {
    if (uniform.value === texture) uniform.value = initial();
    texture.dispose();
  });
}
