/** The palette shares two programs and one grain tile, apart from terrazzo's own tile. The entrance and Great Hall
 * share programs where the shaders agree, keeping each material's own uniforms. */
import { DataTexture, LinearMipmapLinearFilter, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, ShaderLib } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { expect, it } from 'vitest';

import { noRenderer } from '../build/testing.js';

import { grainTile, makeGrain, terrazzoTile } from './finish-grain.js';
import { surfaced } from './finishes.js';
import { hall } from './hunt/hall-materials.js';
import { hunt } from './hunt/materials.js';
import { palette } from './palette.js';
import { siteMaterials } from './site/materials.js';

function shaderOf(material: MeshStandardMaterial): WebGLProgramParametersWithUniforms {
  const source = material instanceof MeshPhysicalMaterial ? ShaderLib.physical : ShaderLib.standard;
  const shader = { ...source, uniforms: {} } as WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, noRenderer);
  return shader;
}

it('shares the entrance and hall programs without sharing the choice of finish', () => {
  const pairs = [
    [palette.glassDark, hunt.lunetteGlass, 'avenueUndimmed', 'avenueUndimmed ? 1. : avenueFace'],
    [hunt.doorBronze, hunt.doorLeafBronze, 'movingLeaf', 'float grip = movingLeaf ?'],
    [hall.low, hall.mat, 'hallRibs', 'if (hallRibs)'],
    [hunt.latticeBronze, hunt.lunetteBronze, null, 'avenueFold(at, ray)'],
    [hunt.doorGlass, hunt.doorLeafGlass, null, 'float behind ='],
  ] as const;
  const keys = new Set<string>();
  for (const [first, second, choice, use] of pairs) {
    const a = shaderOf(first);
    const b = shaderOf(second);
    const key = first.customProgramCacheKey();
    keys.add(key);
    expect(second.customProgramCacheKey(), second.name).toBe(key);
    expect(b.vertexShader, second.name).toBe(a.vertexShader);
    expect(b.fragmentShader, second.name).toBe(a.fragmentShader);
    expect(a.fragmentShader, first.name).toContain(use);
    if (choice !== null) {
      expect(a.uniforms[choice]?.value, first.name).toBe(false);
      expect(b.uniforms[choice]?.value, second.name).toBe(true);
    }
  }
  expect(keys.size).toBe(pairs.length);
});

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
    const shader = shaderOf(material);
    shaders.add(shader.fragmentShader);
    expect(shader.uniforms['finishGrain']?.value).toBe(material === palette.marbleFloor ? terrazzoTile() : grainTile());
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
  // The one floor with the marble finish adds its columns' shade to the program (hunt/materials.ts), so a material of the test's own stands for it.
  const marble = surfaced(new MeshStandardMaterial({ name: 'marble' }), 'marble');
  const finishes = [limestone, brick, plaster, granite, sandstone, marbleFloor, parquet, stoneFloor, marble, palette.foliage];
  expect(new Set(finishes.map(kind)).size).toBe(finishes.length);
  expect(kind(siteMaterials.foliage)).toBe(kind(palette.foliage));
  expect(kind(siteMaterials.granite)).toBe(kind(granite));
  expect(kind(siteMaterials.sidewalk)).toBe(kind(stoneFloor));
  expect(shaders.size).toBe(2);
  expect([...programs.keys()].sort()).toEqual(['met-surface', 'met-surface-weathered']);
  expect(programs.get('met-surface-weathered')).toEqual(new Set([kind(limestone), kind(granite)]));
});

it('shares each landscape program and keeps the finish on the material that draws it', () => {
  const keys = new Set<string>();
  function program(selector: string, grain: string, variants: [MeshStandardMaterial, number | boolean][]): string {
    const draws = variants.map(([material, value]) => ({ material, value, shader: shaderOf(material) }));
    const first = draws[0];
    if (!first) throw new Error('No materials for ' + selector);
    keys.add(first.material.customProgramCacheKey());
    // Read the bindings after all the hooks ran. A shared selector would now hold the last material's finish.
    expect(new Set(draws.map(({ shader }) => shader.uniforms[selector])).size, selector).toBe(draws.length);
    for (const { material, value, shader } of draws) {
      expect(material.customProgramCacheKey()).toBe(first.material.customProgramCacheKey());
      expect(shader.vertexShader, material.name).toBe(first.shader.vertexShader);
      expect(shader.fragmentShader, material.name).toBe(first.shader.fragmentShader);
      expect(shader.uniforms[selector]?.value, material.name).toBe(value);
      expect(shader.uniforms[grain]?.value, material.name).toBe(grainTile());
      expect(material.userData['sectionCut'], material.name).toBe(false);
    }
    expect(first.shader.vertexShader).toContain('instanceMatrix');
    return first.shader.fragmentShader.replace(/\s+/g, '');
  }

  // Identify a branch by the work it does, leaving the colours and scales free to change.
  const { grass, paint, gutter, pathAsphalt, barkPlane, bark, barkMagnolia, mulch, gravel } = siteMaterials;
  const ground = program('landFinish', 'landGrain', [[grass, 0], [paint, 1], [gutter, 2], [pathAsphalt, 3]]);
  expect(ground).toMatch(/if\(landFinish==0\)\{[^}]*landGrass\(/);
  expect(ground).toMatch(/if\(landFinish==1\)\{[^}]*landPaint\(/);
  expect(ground).toMatch(/if\(landFinish==2\)\{[^}]*landLoose\([^}]*\}else\{[^}]*landPath\(/);
  const stems = program('barkPlane', 'barkGrain', [[barkPlane, true], [bark, false], [barkMagnolia, false]]);
  expect(stems).toMatch(/if\(barkPlane\)\{[^}]*barkHeight=[^;]*old[^}]*\}else\{[^}]*barkHeight=[^;]*ridge/);
  const beds = program('gritMulch', 'gritGrain', [[mulch, true], [gravel, false]]);
  expect(beds).toMatch(/if\(gritMulch\)\{[^}]*gritHigh=[^;]*top\.x[^}]*\}else\{[^}]*gritHigh=[^;]*pebble\.x/);
  expect(keys.size).toBe(3);
});
