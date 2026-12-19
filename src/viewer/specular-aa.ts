/**
 * Geometric specular antialiasing for the polished steel the detail layer draws (docs/design/spec.md, Page: Detail layer): the armours' mid and
 * detailed forms mirror the court (./steel-environment.ts) through a roughness of 0.22, sharp enough that a pixel's reflection can swing across the
 * court's floor, walls and skylight from one pixel to the next. Two changes to three.js's standard shader keep each pixel's reflection near what the
 * same pixel supersampled shows (tests/e2e/detail-aa.spec.ts).
 *
 * The roughness is widened by how far the shading normal turns across the pixel, by Tokuyoshi and Kaplanyan's kernel ("Improved Geometric Specular
 * Antialiasing", 2019): alpha² grows by min(2σ²(|∂n/∂x|² + |∂n/∂y|²), κ), alpha the square of three.js's roughness, with their σ² and κ. It replaces
 * three.js's own widening (`geometryRoughness`), which adds the unperturbed normal's largest change to the roughness itself, capped only at 1: on a
 * rolled edge or a boss a few pixels wide that drives the roughness to 1, so the reflection there is bent to the normal and dimmed by a rough
 * surface's albedo, darker than the supersampled pixel; and it leaves the relief's flutes and scales, which turn the shading normal, unwidened.
 *
 * The normal is read at the part of the pixel the triangle covers (`centroid`). The page draws with multisampling (./viewer.ts), which shades a
 * triangle once per pixel at the pixel's centre, even where the centre lies outside the triangle; across the narrow triangles of a rolled edge or a
 * boss's rim the normal extrapolated there swings far, and the pixel mirrors another part of the court.
 */
import { ShaderChunk } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';

/** The kernel's screen-space variance and its clamp, Tokuyoshi and Kaplanyan's values. */
export const SPECULAR_AA = { sigma2: 0.25, kappa: 0.18 } as const;

/** three.js's widening of the roughness, in its `lights_physical_fragment`. */
export const THREE_WIDENING = 'material.roughness += geometryRoughness;';

/** The widening in its place: `material.roughness` is the material's own (at least 0.0525) when it runs, and three.js caps it at 1 after. */
export const KERNEL_WIDENING = [
  'vec3 normalDx = dFdx( normal ), normalDy = dFdy( normal );',
  `material.roughness = sqrt( sqrt( pow4( material.roughness ) + min( ${(2 * SPECULAR_AA.sigma2).toFixed(2)} * ( dot( normalDx, normalDx ) + dot( normalDy, normalDy ) ), ${SPECULAR_AA.kappa.toFixed(2)} ) ) );`,
].join('\n');

const NORMAL = 'varying vec3 vNormal;';
const EDITS = [
  { stage: 'vertexShader', chunk: 'normal_pars_vertex', from: NORMAL, to: `centroid ${NORMAL}` },
  { stage: 'fragmentShader', chunk: 'normal_pars_fragment', from: NORMAL, to: `centroid ${NORMAL}` },
  { stage: 'fragmentShader', chunk: 'lights_physical_fragment', from: THREE_WIDENING, to: KERNEL_WIDENING },
] as const;

const count = (text: string, part: string): number => text.split(part).length - 1;

/**
 * In `shader`, as three.js hands it to `owner`'s `onBeforeCompile`: the normal read at the covered part of the pixel and the roughness widened by
 * the kernel. Refuses, naming what is missing, a three.js whose standard shader no longer has a chunk or line it changes.
 */
export function specularAntialiasing(shader: WebGLProgramParametersWithUniforms, owner: string): void {
  const chunks = ShaderChunk as Record<string, string | undefined>;
  const missing = EDITS.flatMap(({ stage, chunk, from }) => [
    ...(count(chunks[chunk] ?? '', from) === 1 ? [] : [`"${from}" once in ${chunk}`]),
    ...(count(shader[stage], `#include <${chunk}>`) === 1 ? [] : [`"#include <${chunk}>" once`]),
  ]);
  if (missing.length > 0) throw new Error(`specularAntialiasing: three.js's standard shader for "${owner}" has no ${missing.join(', ')}.`);
  for (const { stage, chunk, from, to } of EDITS) {
    shader[stage] = shader[stage].replace(`#include <${chunk}>`, () => (chunks[chunk] ?? '').replace(from, () => to));
  }
}
