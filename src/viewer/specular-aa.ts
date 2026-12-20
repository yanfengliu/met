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
 * A direct light's lobe is widened by the same kernel along the two axes of the normal's turn across the pixel, the most it turns and the least,
 * at right angles: an anisotropic GGX lobe, its alpha² along each axis the material's own plus the kernel's share of the turn along it, as
 * Tokuyoshi and Kaplanyan filter in projected space ("Stable Geometric Specular Antialiasing with Projected-Space NDF Filtering", 2021). Widened
 * alike every way, across a crest under a pixel wide, where the normal turns one way only, the lobe's tails reached the exhibit light along the
 * crest, which no normal in the pixel faces, and the crest drew brighter than any part of the supersampled pixel (22973's medial ridge at 2.9 m,
 * twice its supersampled mean; work unit 35, the parade's pass). What the plate mirrors keeps the widening alike every way: three.js's filtered
 * environment has one width a pixel.
 *
 * The normal is read at the part of the pixel the triangle covers (`centroid`). The page draws with multisampling (./viewer.ts), which shades a
 * triangle once per pixel at the pixel's centre, even where the centre lies outside the triangle; across the narrow triangles of a rolled edge or a
 * boss's rim the normal extrapolated there swings far, and the pixel mirrors another part of the court.
 *
 * The kernel differentiates a second copy of the normal, read at the pixel's centre (`CENTRE_NORMAL`) and turned by the relief again in a scope of
 * its own (`turn`), never the centroid one the shading keeps. In a 2x2 block of pixels a triangle covers in part, each pixel reads a centroid value
 * at a point of its own, up to 0.375 px from its centre at 4x and wherever its GPU puts it (one rule takes the covered samples' centroid, another the
 * nearest covered sample), so a centroid value's differences span 0.25 to 1.75 px read as one (review 7 of work unit 35, m1).
 */
import { ShaderChunk } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';

/** The kernel's screen-space variance and its clamp, Tokuyoshi and Kaplanyan's values. */
export const SPECULAR_AA = { sigma2: 0.25, kappa: 0.18 } as const;

/** three.js's widening of the roughness, in its `lights_physical_fragment`. */
export const THREE_WIDENING = 'material.roughness += geometryRoughness;';

/** The copy of the normal read at the pixel's centre, which the kernel differentiates. */
export const CENTRE_NORMAL = 'vCentreNormal';

/** three.js's lobe for a direct light, alike every way, at the end of its `BRDF_GGX` (`lights_physical_pars_fragment`), which the anisotropic lobe replaces. */
export const THREE_LOBE = '\t\tfloat V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );\n\t\tfloat D = D_GGX( alpha, dotNH );\n\t#endif';

/**
 * The direct lights' lobe, set by the kernel for the pixel: the axis the normal turns most along, and the lobe's alpha along it and at right
 * angles; and three.js's anisotropic GGX visibility and distribution, which it links only for a material with anisotropy, under names of their own.
 */
const LOBE = [
  'vec3 aaAxis;',
  'float aaAlphaT, aaAlphaB;',
  'float aaVisibility( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {',
  '\tfloat gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );',
  '\tfloat gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );',
  '\treturn 0.5 / max( gv + gl, EPSILON );',
  '}',
  'float aaDistribution( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {',
  '\tfloat a2 = alphaT * alphaB;',
  '\thighp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );',
  '\thighp float v2 = dot( v, v );',
  '\tfloat w2 = a2 / v2;',
  '\treturn RECIPROCAL_PI * a2 * pow2( w2 );',
  '}',
].join('\n');

/** In `BRDF_GGX`'s place for three.js's lobe: the anisotropic one, its axes the kernel's turned into the shading normal's plane, any two where the normal does not turn. */
export const ANISOTROPIC_LOBE = [
  '\t\tvec3 aaT = aaAxis - normal * dot( normal, aaAxis );',
  '\t\taaT = dot( aaT, aaT ) > 1e-6 ? normalize( aaT ) : normalize( cross( normal, abs( normal.y ) < 0.9 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ) ) );',
  '\t\tvec3 aaB = cross( normal, aaT );',
  '\t\tfloat V = aaVisibility( aaAlphaT, aaAlphaB, dot( aaT, viewDir ), dot( aaB, viewDir ), dot( aaT, lightDir ), dot( aaB, lightDir ), dotNV, dotNL );',
  '\t\tfloat D = aaDistribution( aaAlphaT, aaAlphaB, dotNH, dot( aaT, halfDir ), dot( aaB, halfDir ) );',
  '\t#endif',
].join('\n');

/**
 * The widening in three.js's place: `material.roughness` is the material's own (at least 0.0525) when it runs, and three.js caps it at 1 after. It
 * differentiates the centre's copy of the normal, faced as three.js faces its own, and turned by `turn`, GLSL that turns `normal` as the shading
 * normal is turned (the relief's), run on a local `normal` of its own.
 */
export function kernelWidening(turn = ''): string {
  return [
    `vec3 aaNormal = normalize( ${CENTRE_NORMAL} );`,
    '#ifdef DOUBLE_SIDED',
    'aaNormal *= faceDirection;',
    '#endif',
    '{',
    'vec3 normal = aaNormal;',
    turn,
    'aaNormal = normal;',
    '}',
    'vec3 normalDx = dFdx( aaNormal ), normalDy = dFdy( aaNormal );',
    // The turn's two axes: the eigenvalues of its 2x2 covariance over the pixel's x and y, and the axis of the larger turned back into 3D.
    'float aaXX = dot( normalDx, normalDx ), aaYY = dot( normalDy, normalDy ), aaXY = dot( normalDx, normalDy );',
    'float aaSpread = sqrt( pow2( aaXX - aaYY ) + 4.0 * pow2( aaXY ) );',
    'float aaMost = 0.5 * ( aaXX + aaYY + aaSpread ), aaLeast = max( 0.5 * ( aaXX + aaYY - aaSpread ), 0.0 );',
    'aaAxis = aaXX >= aaYY ? ( aaMost - aaYY ) * normalDx + aaXY * normalDy : aaXY * normalDx + ( aaMost - aaXX ) * normalDy;',
    'aaAxis = length( aaAxis ) > 0.0 ? normalize( aaAxis ) : vec3( 0.0 );',
    `aaAlphaT = min( sqrt( pow4( material.roughness ) + min( ${(2 * SPECULAR_AA.sigma2).toFixed(2)} * aaMost, ${SPECULAR_AA.kappa.toFixed(2)} ) ), 1.0 );`,
    `aaAlphaB = min( sqrt( pow4( material.roughness ) + min( ${(2 * SPECULAR_AA.sigma2).toFixed(2)} * aaLeast, ${SPECULAR_AA.kappa.toFixed(2)} ) ), 1.0 );`,
    `material.roughness = sqrt( sqrt( pow4( material.roughness ) + min( ${(2 * SPECULAR_AA.sigma2).toFixed(2)} * ( dot( normalDx, normalDx ) + dot( normalDy, normalDy ) ), ${SPECULAR_AA.kappa.toFixed(2)} ) ) );`,
  ].join('\n');
}

const NORMAL = 'varying vec3 vNormal;';
const COPY = `varying vec3 ${CENTRE_NORMAL};`;
const VERTEX_NORMAL = 'vNormal = normalize( transformedNormal );';
const edits = (turn: string) => [
  { stage: 'vertexShader', chunk: 'normal_pars_vertex', from: NORMAL, to: `centroid ${NORMAL}\n${COPY}` },
  { stage: 'vertexShader', chunk: 'normal_vertex', from: VERTEX_NORMAL, to: `${VERTEX_NORMAL}\n${CENTRE_NORMAL} = vNormal;` },
  { stage: 'fragmentShader', chunk: 'normal_pars_fragment', from: NORMAL, to: `centroid ${NORMAL}\n${COPY}\n${LOBE}` },
  { stage: 'fragmentShader', chunk: 'lights_physical_pars_fragment', from: THREE_LOBE, to: ANISOTROPIC_LOBE },
  { stage: 'fragmentShader', chunk: 'lights_physical_fragment', from: THREE_WIDENING, to: kernelWidening(turn) },
] as const;

const count = (text: string, part: string): number => text.split(part).length - 1;

/**
 * In `shader`, as three.js hands it to `owner`'s `onBeforeCompile`: the normal read at the covered part of the pixel, a copy read at its centre, and
 * the roughness widened by the kernel on the copy turned by `turn`. Refuses, naming what is missing, a three.js whose standard shader no longer has a
 * chunk or line it changes.
 */
export function specularAntialiasing(shader: WebGLProgramParametersWithUniforms, owner: string, turn = ''): void {
  const chunks = ShaderChunk as Record<string, string | undefined>;
  const all = edits(turn);
  const missing = all.flatMap(({ stage, chunk, from }) => [
    ...(count(chunks[chunk] ?? '', from) === 1 ? [] : [`"${from}" once in ${chunk}`]),
    ...(count(shader[stage], `#include <${chunk}>`) === 1 ? [] : [`"#include <${chunk}>" once`]),
  ]);
  if (missing.length > 0) throw new Error(`specularAntialiasing: three.js's standard shader for "${owner}" has no ${missing.join(', ')}.`);
  for (const { stage, chunk, from, to } of all) {
    shader[stage] = shader[stage].replace(`#include <${chunk}>`, () => (chunks[chunk] ?? '').replace(from, () => to));
  }
}
