/**
 * The detail layer's geometric specular antialiasing (./specular-aa.ts) as three.js links it: on its standard shader, through the patterned
 * material's own `onBeforeCompile`, the normal read at the covered part of the pixel in both stages and three.js's widening of the roughness
 * replaced by Tokuyoshi and Kaplanyan's kernel with their σ² and κ; the plain material left as three.js has it; and a three.js whose shader lacks a
 * chunk or line it changes refused by name. What the change does to pixels is held in Chrome against the supersampled self
 * (tests/e2e/detail-aa.spec.ts).
 */
import { ShaderChunk, ShaderLib, UniformsUtils } from 'three';
import type { Material, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';

import { detailMaterial } from './detail-material.js';
import { patternTile } from './detail-pattern.js';
import { KERNEL_WIDENING, SPECULAR_AA, specularAntialiasing, THREE_WIDENING } from './specular-aa.js';

const standard = (edit = (source: string) => source): WebGLProgramParametersWithUniforms => {
  const lib = ShaderLib.standard;
  return { vertexShader: edit(lib.vertexShader), fragmentShader: edit(lib.fragmentShader), uniforms: UniformsUtils.clone(lib.uniforms) } as unknown as WebGLProgramParametersWithUniforms;
};

const compiled = (material: Material): WebGLProgramParametersWithUniforms => {
  const shader = standard();
  material.onBeforeCompile(shader, {} as WebGLRenderer);
  return shader;
};

describe('the detail layer’s geometric specular antialiasing', () => {
  it('reads the normal at the covered part of the pixel and widens the roughness by the kernel, in place of three.js’s widening', () => {
    const shader = standard();
    specularAntialiasing(shader, 'test');
    for (const stage of [shader.vertexShader, shader.fragmentShader]) {
      expect(stage, 'both stages read the normal at the centroid').toContain('centroid varying vec3 vNormal;');
      expect(stage.replaceAll('centroid varying vec3 vNormal;', ''), 'and nowhere else').not.toContain('varying vec3 vNormal;');
    }
    expect(shader.vertexShader).not.toContain('#include <normal_pars_vertex>');
    expect(shader.fragmentShader).not.toContain('#include <normal_pars_fragment>');
    expect(shader.fragmentShader).not.toContain('#include <lights_physical_fragment>');
    expect(shader.fragmentShader).toContain(KERNEL_WIDENING);
    expect(shader.fragmentShader, 'three.js’s widening gone').not.toContain(THREE_WIDENING);
    // The kernel's numbers are the paper's: 2σ² with σ² = 0.25, and κ = 0.18, on the shading normal (three.js's `normal`, the relief's included).
    expect(SPECULAR_AA).toEqual({ sigma2: 0.25, kappa: 0.18 });
    expect(KERNEL_WIDENING).toContain('vec3 normalDx = dFdx( normal ), normalDy = dFdy( normal );');
    expect(KERNEL_WIDENING).toContain('pow4( material.roughness ) + min( 0.50 * ( dot( normalDx, normalDx ) + dot( normalDy, normalDy ) ), 0.18 )');
    // It runs where three.js widened: after the material's own roughness is set and before three.js caps it at 1.
    const physical = ShaderChunk.lights_physical_fragment;
    const at = shader.fragmentShader.indexOf(KERNEL_WIDENING);
    expect(shader.fragmentShader.lastIndexOf('material.roughness = max( roughnessFactor, 0.0525 );', at)).toBeGreaterThan(-1);
    expect(shader.fragmentShader.indexOf('material.roughness = min( material.roughness, 1.0 );', at)).toBeGreaterThan(at);
    expect(physical.indexOf('material.roughness = max( roughnessFactor, 0.0525 );')).toBeLessThan(physical.indexOf(THREE_WIDENING));
  });

  it('is the patterned material’s, which draws the armours, and not the plain one’s', () => {
    const patterned = compiled(detailMaterial(patternTile()));
    expect(patterned.fragmentShader).toContain(KERNEL_WIDENING);
    expect(patterned.vertexShader).toContain('centroid varying vec3 vNormal;');
    const plain = compiled(detailMaterial());
    expect(plain.vertexShader + plain.fragmentShader).not.toContain('centroid');
    expect(plain.fragmentShader).toContain('#include <lights_physical_fragment>');
  });

  it('refuses, naming it, a shader that lacks a chunk it changes, or a three.js whose chunk lacks the line it replaces', () => {
    expect(() => {
      specularAntialiasing(
        standard((source) => source.replace('#include <normal_pars_vertex>', '')),
        'test',
      );
    }).toThrow('specularAntialiasing: three.js\'s standard shader for "test" has no "#include <normal_pars_vertex>" once.');
    const chunks = ShaderChunk as Record<string, string>;
    const kept = chunks['lights_physical_fragment'] ?? '';
    chunks['lights_physical_fragment'] = kept.replace(THREE_WIDENING, '');
    try {
      expect(() => {
        specularAntialiasing(standard(), 'test');
      }).toThrow(`has no "${THREE_WIDENING}" once in lights_physical_fragment.`);
    } finally {
      chunks['lights_physical_fragment'] = kept;
    }
    expect(ShaderChunk.lights_physical_fragment).toContain(THREE_WIDENING);
  });
});
