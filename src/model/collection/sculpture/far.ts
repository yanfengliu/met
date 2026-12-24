/** The closed geometry the timeline draws, picks, caps and collides with.
 * One instance at the artwork's scale. Keep the catalogue material for the other works. */
import { BufferAttribute, BufferGeometry, MeshStandardMaterial } from 'three';

import type { FormShape } from '../../../build/forms.js';
import { rooted } from '../../reflects.js';
import { exhibitLight } from '../exhibit-light.js';
import type { CatalogueEntry } from '../types.js';
import { carving, carvingDetail } from './form.js';
import { reliefAddress } from './slab-light.js';
import { plainAddress, surface } from './surface.js';

const geometries = new Map<number, BufferGeometry>();
/** Of the pair of Autumn vases (66.29.1 and 66.29.2) the second takes the first one's form, so one mesh draws both. */
export const PAIRED: Readonly<Record<number, number>> = { 204620: 204619 };

export function carvingGeometry(entry: Pick<CatalogueEntry, 'id' | 'size'>, prepared?: FormShape): BufferGeometry | undefined {
  const own = PAIRED[entry.id] ?? entry.id;
  const found = geometries.get(own);
  if (found) return found;
  const detail = carvingDetail(entry.id, entry.size);
  if (detail === undefined) return;
  const { position, normal, colour, finish, index } = prepared ?? carving(detail.record, false);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  g.setAttribute('color', new BufferAttribute(colour, 3, true));
  g.setAttribute('detailFinish', new BufferAttribute(finish, 2, true));
  g.setIndex(new BufferAttribute(index, 1));
  reliefAddress(g, detail.record, true);
  g.name = 'sculpture-' + String(own);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  geometries.set(own, g);
  return g;
}

export function carvingMaterial(name: string): MeshStandardMaterial {
  const material = rooted(new MeshStandardMaterial({ name, vertexColors: true, color: 0xffffff }));
  plainAddress(material);
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute vec2 detailFinish;\nvarying vec2 vDetailFinish;\n' + shader.vertexShader
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= vColor.rgb; vDetailFinish = detailFinish;');
    shader.fragmentShader = 'varying vec2 vDetailFinish;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vDetailFinish.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vDetailFinish.y;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + exhibitLight);
    surface(shader, material, 'far');
  };
  material.customProgramCacheKey = () => 'met-sculpture';
  return material;
}

export const sculptureMaterial = carvingMaterial('collection-sculpture');
