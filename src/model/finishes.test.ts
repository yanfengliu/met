/** The real materials should use the same two programs and one grain tile: limestone and granite, which carry the front's weather, share one, and every other
 * finish the other, so that the weather's longer link holds up no other stone. Geometry with individual
 * sandstone blocks must avoid the limestone shader's synthetic mortar courses. */
import { DataTexture, LinearMipmapLinearFilter, RepeatWrapping, ShaderLib } from 'three';
import type { MeshStandardMaterial, WebGLProgramParametersWithUniforms } from 'three';
import { expect, it } from 'vitest';

import { noRenderer } from '../build/testing.js';

import { core } from './core/materials.js';
import { grainTile, makeGrain } from './finish-grain.js';
import { mmwMaterials } from './mmw/materials.js';
import { palette } from './palette.js';
import { areaMaterials } from './roche-north/materials.js';
import { siteMaterials } from './site/materials.js';

it('generates repeatable, nonuniform cloud, vein, fleck and fibre channels, filtered at distance', () => {
  const tile = grainTile();
  expect(tile).toBeInstanceOf(DataTexture);
  const data = tile.image.data;
  if (!(data instanceof Uint8Array)) throw new Error('Missing grain bytes.');
  expect([tile.wrapS, tile.wrapT]).toEqual([RepeatWrapping, RepeatWrapping]);
  expect(tile.minFilter).toBe(LinearMipmapLinearFilter);
  expect(tile.generateMipmaps).toBe(true);
  expect(Buffer.from(data).equals(Buffer.from(makeGrain().image.data as Uint8Array))).toBe(true);
  for (const c of [0, 1, 2, 3]) {
    const values = new Set<number>();
    for (let i = c; i < data.length; i += 4) values.add(data[i] ?? 0);
    expect(values.size, String(c)).toBeGreaterThan(130);
  }
});

it('selects finishes with one draw-wide uniform and shares the same metre scale across instances', () => {
  const programs = new Map<string, Set<number>>();
  const shaders = new Set<string>();
  function kind(material: MeshStandardMaterial): number {
    const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, noRenderer);
    shaders.add(shader.fragmentShader);
    expect(shader.uniforms['finishGrain']?.value).toBe(grainTile());
    expect(shader.vertexShader).toContain('instanceMatrix * buildingLocal');
    expect(shader.vertexShader).toContain('modelMatrix * buildingLocal');
    const value: unknown = shader.uniforms['finishKind']?.value;
    if (typeof value !== 'number' || value < 0 || !Number.isInteger(value)) throw new Error(material.name + ' has no finish.');
    expect(shader.fragmentShader).toContain('finishKind == ' + String(value));
    const key = material.customProgramCacheKey();
    programs.set(key, (programs.get(key) ?? new Set()).add(value));
    return value;
  }
  const { limestone, brick, plaster, granite, sandstone, marbleFloor, parquet, stoneFloor } = palette;
  const finishes = [limestone, brick, plaster, granite, sandstone, marbleFloor, parquet, stoneFloor, mmwMaterials.marbleGreen, palette.foliage];
  expect(new Set(finishes.map(kind)).size).toBe(finishes.length);
  expect(kind(core.darkParquet)).toBe(kind(parquet));
  expect(kind(core.tiepoloBlue)).toBe(kind(plaster));
  expect(kind(areaMaterials.ashlar)).toBe(kind(sandstone));
  expect(kind(areaMaterials.oldPaving)).toBe(kind(sandstone));
  expect(kind(areaMaterials.galleryFloor)).toBe(kind(sandstone));
  expect(kind(siteMaterials.foliage)).toBe(kind(palette.foliage));
  expect(kind(siteMaterials.granite)).toBe(kind(granite));
  expect(kind(siteMaterials.sidewalk)).toBe(kind(stoneFloor));
  expect(shaders.size).toBe(2);
  expect([...programs.keys()].sort()).toEqual(['met-surface', 'met-surface-weathered']);
  expect(programs.get('met-surface-weathered')).toEqual(new Set([kind(limestone), kind(granite)]));
});
