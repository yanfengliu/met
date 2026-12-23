/**
 * The detail layer's geometric specular antialiasing (./specular-aa.ts) as three.js links it: on its standard shader, through the patterned
 * material's own `onBeforeCompile`, the normal read at the covered part of the pixel in both stages and three.js's widening of the roughness
 * replaced by Tokuyoshi and Kaplanyan's kernel with their σ² and κ; the direct lights' lobe widened by it along the two axes of the normal's turn,
 * in place of three.js's lobe widened alike every way; the kernel differentiating only the copy of the normal read at the pixel's
 * centre, turned by the relief, never the centroid normal or a normal three.js builds on it, read by following the kernel's own declarations and
 * assignments back (review 7 of work unit 35, m1); the plain material left as three.js has it; and a three.js whose shader lacks a chunk or line it
 * changes refused by name. What the change does to pixels is held in Chrome against the supersampled self (tests/e2e/detail-aa.spec.ts).
 */
import { ShaderChunk, ShaderLib, UniformsUtils } from 'three';
import type { Material, WebGLProgramParametersWithUniforms } from 'three';
import { describe, expect, it } from 'vitest';

import { noRenderer } from '../build/testing.js';

import { detailMaterial } from './detail-material.js';
import { PATTERN_NORMAL, patternTile } from './detail-pattern.js';
import { ANISOTROPIC_LOBE, CENTRE_NORMAL, kernelWidening, SPECULAR_AA, specularAntialiasing, THREE_LOBE, THREE_WIDENING } from './specular-aa.js';

const standard = (edit = (source: string) => source): WebGLProgramParametersWithUniforms => {
  const lib = ShaderLib.standard;
  return { vertexShader: edit(lib.vertexShader), fragmentShader: edit(lib.fragmentShader), uniforms: UniformsUtils.clone(lib.uniforms) } as unknown as WebGLProgramParametersWithUniforms;
};

const compiled = (material: Material): WebGLProgramParametersWithUniforms => {
  const shader = standard();
  material.onBeforeCompile(shader, noRenderer);
  return shader;
};

/** `text` cut at each `separator` outside parentheses. */
function topLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let part = '';
  let depth = 0;
  for (const c of text) {
    depth += c === '(' ? 1 : c === ')' ? -1 : 0;
    if (c === separator && depth === 0) {
      parts.push(part);
      part = '';
    } else part += c;
  }
  return [...parts, part];
}

/** What each `dFdx` and `dFdy` in `statement` takes. */
function derivativeOperands(statement: string): string[] {
  return [...statement.matchAll(/dFd[xy]\s*\(/g)].map((match) => {
    const start = match.index + match[0].length;
    let depth = 1;
    let at = start;
    for (; at < statement.length && depth > 0; at++) depth += statement[at] === '(' ? 1 : statement[at] === ')' ? -1 : 0;
    return statement.slice(start, at - 1);
  });
}

/**
 * The names the derivatives in GLSL `code`, a function's body or part of one, read: each operand's names followed back through the code's own
 * declarations and assignments, each block's declarations its own and hiding the names outside it; a name the code does not declare is read as
 * itself (a varying, a uniform, or one of three.js's locals). Both sides of a preprocessor branch are read. Bound: no loops, calls into the
 * code's own functions, or out parameters.
 */
function differentiated(code: string): Set<string> {
  const scopes = [new Map<string, Set<string>>()];
  const scopeOf = (name: string): Map<string, Set<string>> | undefined => {
    for (let k = scopes.length - 1; k >= 0; k--) if (scopes[k]?.has(name)) return scopes[k];
    return undefined;
  };
  const reads = (expression: string): Set<string> =>
    new Set([...expression.matchAll(/(?<![.\w])[A-Za-z_]\w*\b(?!\s*\()/g)].flatMap(([name]) => [...(scopeOf(name)?.get(name) ?? [name])]));
  const read = new Set<string>();
  const text = code.replace(/\/\/.*$/gm, '').replace(/^\s*#.*$/gm, '');
  for (const token of text.match(/[{}]|[^{};]+;/g) ?? []) {
    if (token === '{') scopes.push(new Map<string, Set<string>>());
    else if (token === '}') scopes.pop();
    else {
      for (const operand of derivativeOperands(token)) for (const name of reads(operand)) read.add(name);
      const declared = /^\s*(?:float|vec[234]|mat[234])\s+([\s\S]*);$/.exec(token);
      const assigned = /^\s*([A-Za-z_]\w*)(?:\.\w+)?\s*([-+*/]?=)\s*([\s\S]*);$/.exec(token);
      if (declared) {
        for (const part of topLevel(declared[1] ?? '', ',')) {
          const [name = '', ...value] = part.split('=');
          scopes[scopes.length - 1]?.set(name.trim(), reads(value.join('=')));
        }
      } else if (assigned) {
        const [, name = '', operator, value = ''] = assigned;
        const scope = scopeOf(name);
        scope?.set(name, new Set([...reads(value), ...(operator === '=' ? [] : (scope.get(name) ?? []))]));
      }
    }
  }
  return read;
}

describe('the detail layer’s geometric specular antialiasing', () => {
  it('reads the normal at the covered part of the pixel and widens the roughness by the kernel, in place of three.js’s widening', () => {
    const shader = standard();
    specularAntialiasing(shader, 'test');
    for (const stage of [shader.vertexShader, shader.fragmentShader]) {
      expect(stage, 'both stages read the normal at the centroid').toContain('centroid varying vec3 vNormal;');
      expect(stage.replaceAll('centroid varying vec3 vNormal;', ''), 'and nowhere else').not.toContain('varying vec3 vNormal;');
    }
    expect(shader.vertexShader).not.toContain('#include <normal_pars_vertex>');
    expect(shader.vertexShader).not.toContain('#include <normal_vertex>');
    expect(shader.fragmentShader).not.toContain('#include <normal_pars_fragment>');
    expect(shader.fragmentShader).not.toContain('#include <lights_physical_fragment>');
    expect(shader.fragmentShader).toContain(kernelWidening());
    expect(shader.fragmentShader, 'three.js’s widening gone').not.toContain(THREE_WIDENING);
    // The kernel's numbers are the paper's: 2σ² with σ² = 0.25, and κ = 0.18, on the copy of the normal read at the centre, turned as the shading normal is.
    expect(SPECULAR_AA).toEqual({ sigma2: 0.25, kappa: 0.18 });
    expect(kernelWidening()).toContain('vec3 normalDx = dFdx( aaNormal ), normalDy = dFdy( aaNormal );');
    expect(kernelWidening()).toContain('pow4( material.roughness ) + min( 0.50 * ( dot( normalDx, normalDx ) + dot( normalDy, normalDy ) ), 0.18 )');
    // It runs where three.js widened: after the material's own roughness is set and before three.js caps it at 1.
    const physical = ShaderChunk.lights_physical_fragment;
    const at = shader.fragmentShader.indexOf(kernelWidening());
    expect(shader.fragmentShader.lastIndexOf('material.roughness = max( roughnessFactor, 0.0525 );', at)).toBeGreaterThan(-1);
    expect(shader.fragmentShader.indexOf('material.roughness = min( material.roughness, 1.0 );', at)).toBeGreaterThan(at);
    expect(physical.indexOf('material.roughness = max( roughnessFactor, 0.0525 );')).toBeLessThan(physical.indexOf(THREE_WIDENING));
  });

  it('gives the direct lights a lobe widened by the kernel along the two axes of the normal’s turn, in place of three.js’s lobe widened alike every way', () => {
    const shader = standard();
    specularAntialiasing(shader, 'test');
    expect(shader.fragmentShader).not.toContain('#include <lights_physical_pars_fragment>');
    expect(shader.fragmentShader).toContain(ANISOTROPIC_LOBE);
    expect(shader.fragmentShader, 'three.js’s lobe gone').not.toContain(THREE_LOBE);
    for (const name of ['float aaVisibility(', 'float aaDistribution(', 'float aaAlphaT, aaAlphaB;', 'vec3 aaAxis;']) expect(shader.fragmentShader.split(name).length - 1, name).toBe(1);
    // Declared before BRDF_GGX, which reads them; set by the kernel, which runs before the lights, from the material's own roughness before
    // the widening alike every way overwrites it: the larger turn's share along the axis, the smaller's across it.
    expect(shader.fragmentShader.indexOf('float aaAlphaT, aaAlphaB;')).toBeLessThan(shader.fragmentShader.indexOf('vec3 BRDF_GGX('));
    expect(kernelWidening()).toContain('aaAlphaT = min( sqrt( pow4( material.roughness ) + min( 0.50 * aaMost, 0.18 ) ), 1.0 );');
    expect(kernelWidening()).toContain('aaAlphaB = min( sqrt( pow4( material.roughness ) + min( 0.50 * aaLeast, 0.18 ) ), 1.0 );');
    expect(kernelWidening().indexOf('aaAlphaB =')).toBeLessThan(kernelWidening().indexOf('material.roughness = sqrt('));
  });

  it('differentiates the copy of the normal read at the pixel’s centre, turned by the relief, never the centroid normal or one three.js builds on it', () => {
    const patterned = compiled(detailMaterial(patternTile()));
    const kernel = kernelWidening(PATTERN_NORMAL);
    expect(patterned.fragmentShader).toContain(kernel);
    const centroid = [...patterned.fragmentShader.matchAll(/centroid\s+varying\s+\w+\s+(\w+)\s*;/g)].map(([, name]) => name);
    expect(centroid, 'the varyings read at the centroid').toEqual(['vNormal']);
    for (const stage of [patterned.vertexShader, patterned.fragmentShader]) expect(stage.split('\n').map((line) => line.trim())).toContain(`varying vec3 ${CENTRE_NORMAL};`);
    expect(patterned.vertexShader, 'the copy written as the normal is').toContain(`vNormal = normalize( transformedNormal );\n${CENTRE_NORMAL} = vNormal;`);
    const onCentroid = new Set([...centroid, 'normal', 'nonPerturbedNormal', 'geometryNormal']);
    const read = differentiated(kernel);
    expect([...read].filter((name) => onCentroid.has(name)), 'the centroid normal, or a normal three.js builds on it, differentiated').toEqual([]);
    expect([...read], 'the centre’s copy, faced, and the relief’s own places').toEqual(expect.arrayContaining([CENTRE_NORMAL, 'faceDirection', 'vDetailPattern', 'vViewPosition']));
    // The reading catches the kernel as it was, on three.js's shading normal, and one on the centroid varying itself.
    expect([...differentiated('vec3 normalDx = dFdx( normal ), normalDy = dFdy( normal );')]).toEqual(['normal']);
    expect([...differentiated('vec3 n = normalize( vNormal );\n{\nvec3 normal = n;\nn = normal;\n}\nvec3 d = dFdx( n );')]).toEqual(['vNormal']);
    expect([...differentiated(kernelWidening('normal = normalize( vNormal );'))]).toEqual(['vNormal']);
  });

  it('is the patterned material’s, which draws the armours, and not the plain one’s', () => {
    const patterned = compiled(detailMaterial(patternTile()));
    expect(patterned.fragmentShader).toContain(kernelWidening(PATTERN_NORMAL));
    expect(patterned.vertexShader).toContain('centroid varying vec3 vNormal;');
    const plain = compiled(detailMaterial());
    // Its colours alone are read at the covered part of a pixel (../model/collection/sculpture/surface.ts).
    expect(new Set((plain.vertexShader + plain.fragmentShader).match(/(?<=centroid varying \w+ )\w+/g))).toEqual(new Set(['vColor']));
    expect(plain.vertexShader + plain.fragmentShader).not.toContain(CENTRE_NORMAL);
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
    for (const [chunk, line] of [['lights_physical_fragment', THREE_WIDENING], ['lights_physical_pars_fragment', THREE_LOBE], ['normal_vertex', 'vNormal = normalize( transformedNormal );']] as const) {
      const kept = chunks[chunk] ?? '';
      chunks[chunk] = kept.replace(line, '');
      try {
        expect(() => {
          specularAntialiasing(standard(), 'test');
        }).toThrow(`has no "${line}" once in ${chunk}.`);
      } finally {
        chunks[chunk] = kept;
      }
      expect(ShaderChunk[chunk as keyof typeof ShaderChunk]).toContain(line);
    }
  });
});
