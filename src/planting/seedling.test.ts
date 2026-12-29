/**
 * The seedling (./seedling.ts) against the planting layer as it grows: the shader programs that the page has linked early from the one are those the other is
 * drawn with. three.js writes a program from the material, its cache key, and what `kindOf` lists of the mesh (three's WebGLPrograms `getParameters`).
 */
import { InstancedMesh, Mesh } from 'three';
import type { Material } from 'three';
import { describe, expect, it } from 'vitest';

import { Avenue } from '../viewer/avenue.js';
import { SectionCut } from '../viewer/section-cut.js';
import { SHARES } from './leaf-layer.js';
import { OPEN } from './park-kinds.js';
import { SEEDLING } from './seedling.js';

function kindOf({ geometry, material, ...mesh }: Mesh, instanced: InstancedMesh | null): string {
  const { name, type, side, transparent, alphaTest, clippingPlanes, clipShadows } = material as Material;
  const { attributes, morphAttributes } = geometry;
  return JSON.stringify({ name, type, side, transparent, alphaTest, planes: clippingPlanes?.length ?? 0, clipShadows,
    key: (material as Material).customProgramCacheKey(), instanced: instanced !== null, coloured: instanced?.instanceColor != null,
    normal: 'normal' in attributes, tangent: 'tangent' in attributes, alpha: attributes['color']?.itemSize === 4, morphs: Object.keys(morphAttributes), depth: mesh.customDepthMaterial?.name });
}

function programs(layer: Avenue): string[] {
  const kinds = new Set<string>();
  layer.traverse((o) => { if (o instanceof Mesh) kinds.add(kindOf(o as Mesh, o instanceof InstancedMesh ? o : null)); });
  return [...kinds].sort();
}

describe('the planting layer before it has grown', () => {
  it('links the open tree on the same bare seedling triangle at every drawing distance', () => {
    const mesh = SEEDLING.leaves.park[OPEN];
    if (!mesh) throw new Error('Missing open park seedling');
    const avenue = new Avenue(new SectionCut(), SEEDLING);
    SHARES.wide.forEach((_, level) => {
      const name = `park-trees-${String(OPEN)}#${String(level)}`;
      const call = avenue.getObjectByName(name);
      if (!(call instanceof InstancedMesh)) throw new Error(name);
      const { geometry } = call as InstancedMesh;
      expect(geometry.getIndex()?.array, name).toBe(mesh.index);
      expect(geometry.hasAttribute('tone'), name).toBe(false);
    });
  });

  it('is drawn with every program of the grown one, and no other', () => {
    const cut = new SectionCut();
    const grown = programs(new Avenue(cut));
    expect(grown.length).toBeGreaterThan(15);
    expect(programs(new Avenue(cut, SEEDLING))).toEqual(grown);
  }, 60_000);
});
