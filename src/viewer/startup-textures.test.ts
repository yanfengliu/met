/** Exercise the actual drawing and material hooks without opening a WebGL context. */
import { BufferGeometry, DataTexture, ShaderLib, ShaderMaterial, WebGLRenderTarget } from 'three';
import type { Material, Mesh, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { expect, it, vi } from 'vitest';

import { noRenderer } from '../build/testing.js';
import { gilt } from '../model/collection/frames.js';
import { carvingMaterial } from '../model/collection/sculpture/far.js';
import { mountField, reliefTile } from '../model/collection/sculpture/slab-light.js';
import { typeCase } from '../model/galleries/case-labels.js';
import { deck } from '../model/galleries/deck.js';
import { glassPicture } from '../model/roche-north/loggia-glass.js';
import { enamel, glaze } from '../model/roche-north/loggia-parts.js';
import { prepareTextures } from '../model/texture-uniform.js';
import { detailMaterial } from './detail-material.js';
import { linkContactPasses } from './startup.js';

vi.mock(import('../model/galleries/case-labels.js'), async (original) => ({
  ...await original(),
  typeCase: vi.fn(() => ({ letters: new DataTexture(), lines: new DataTexture(), walls: new DataTexture() })),
}));

vi.mock('../model/roche-north/loggia-glass.js', () => ({
  glassPicture: vi.fn(() => ({ pixels: new Uint8ClampedArray(8), width: 2, height: 1 })),
}));

function compile(material: Material) {
  const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, noRenderer);
  return shader.uniforms;
}

it('takes a helper\'s picture of the glass, draws once what none has drawn, and shares it with the backlight', () => {
  vi.stubGlobal('ImageData', class { constructor(readonly data: Uint8ClampedArray, readonly width: number, readonly height: number) {} });
  try {
    const pixels = new Uint8ClampedArray([1, 2, 3, 255]);
    glaze('window', { pixels, width: 1, height: 1 });
    const garden = enamel('garden', 'window', .52);
    compile(garden);
    expect(glassPicture).not.toHaveBeenCalled();
    expect(garden.map?.image).toMatchObject({ data: pixels, width: 1, height: 1 });
    expect(garden.emissiveMap).toBe(garden.map);

    const tiles = enamel('tiles', 'favrile'), corbels = enamel('corbels', 'favrile');
    for (const material of [tiles, corbels, tiles]) compile(material);
    expect(glassPicture).toHaveBeenCalledTimes(1);
    expect(glassPicture).toHaveBeenCalledWith('favrile');
    expect(corbels.map).toBe(tiles.map);
    expect([garden.map?.version, tiles.map?.version]).toEqual([1, 1]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('prepares the case alphabet once for both samplers and keeps the same frame relief across passes', () => {
  const paper = compile(deck), frame = compile(gilt);
  expect(typeCase).not.toHaveBeenCalled();
  prepareTextures([deck, gilt]);
  expect(typeCase).toHaveBeenCalledTimes(1);
  expect(paper['caseLetters']?.value).toBe(compile(deck)['caseLetters']?.value);
  expect(paper['caseLines']?.value).toBe(compile(deck)['caseLines']?.value);
  expect(paper['deckShade']?.value).toBeInstanceOf(DataTexture);
  expect(paper['deckShade']?.value).toBe(compile(deck)['deckShade']?.value);
  expect(frame['frameRelief']?.value).toBe(compile(gilt)['frameRelief']?.value);
  expect(typeCase).toHaveBeenCalledTimes(1);
});

it('shares the initial carved field and keeps only the near material live through upload and eviction', () => {
  const far = carvingMaterial('test'), near = detailMaterial();
  const coarse = compile(far)['eleusisTile'];
  prepareTextures([far]);
  const live = compile(near)['eleusisTile'];
  expect(live).toBe(reliefTile(near));
  const initial = reliefTile().value;
  expect(coarse?.value).toBe(initial);
  const geometry = new BufferGeometry();
  mountField(near, geometry, { width: 3, height: 5, rgba: new Uint8Array(60) });
  expect(live?.value).not.toBe(initial);
  expect(coarse?.value).toBe(initial);
  geometry.dispose();
  expect(live?.value).toBe(initial);
});

it.each([true, false])('links both linear filters and the canvas composite, restoring the target on failure %s', fail => {
  const room = new WebGLRenderTarget(1, 1);
  let current: WebGLRenderTarget | null = room;
  const linked: (WebGLRenderTarget | null)[] = [];
  const renderer = {
    getRenderTarget: () => current,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    setRenderTarget: (target: WebGLRenderTarget | null) => { current = target; },
    compile(mesh: Mesh) {
      expect(mesh.material).toBe(materials[linked.length]);
      linked.push(current);
      if (fail && current === null) throw new Error('Composite failed');
    },
    render: () => { throw new Error('Unexpected draw'); },
  } as unknown as WebGLRenderer;
  const materials = [new ShaderMaterial(), new ShaderMaterial(), new ShaderMaterial()];
  const link = () => { linkContactPasses(renderer, new FullScreenQuad(materials[0]), new FullScreenQuad(materials[1]), new FullScreenQuad(materials[2])); };
  if (fail) expect(link).toThrow('Composite failed');
  else link();
  expect(linked).toEqual([room, room, null]);
  expect(current).toBe(room);
});
