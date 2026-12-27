/**
 * The light field in the shaders. three.js can give lit materials a volume of light probes (its `USE_LIGHT_PROBES_GRID` hook: the uniforms, and the call in
 * `lights_fragment_begin`); this module replaces what reads it, so stone, bronze, cloth and visitors alike take the traced light with no change of their own.
 * The hook is switched on here and not by a volume in the scene: `WebGLRenderer.compile` does not look for one, so it would link every program without the
 * field, in parallel and in vain, and each again, alone, at its first draw (24 s of a cold start). ./light-field.ts gives the uniforms their values.
 * The arithmetic is ./field.ts's, corner for corner. It also turns the reflection map, which shows open air, into each place's own: outdoors the map's picture,
 * brightened or dimmed to the light that comes from that side here; in a room, which has no such horizon, that light alone, and the picture on metal only, which
 * would look dull without one.
 */
import { ShaderChunk } from 'three';

import { METAL_BOUNDS } from '../../build/steel.js';
import { sunDirection, SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG } from '../sun.js';
import { ClearSky } from './daylight.js';
import { FOOT, HIDING, LIFT, REACH, UNSEEN, packed } from './field.js';
import type { Grid } from './field.js';

const vec = (v: readonly number[]): string => `vec3(${v.map((n) => n.toFixed(5)).join(', ')})`;
const ivec = (v: readonly number[]): string => `ivec3(${v.map((n) => n.toFixed(0)).join(', ')})`;
const list = (type: string, values: readonly string[]): string => `${type}[${String(values.length)}](${values.join(', ')})`;

function reader(grids: readonly Grid[], open: readonly number[]): string {
  const { at } = packed(grids);
  const count = String(grids.length);
  const bright = (0.2126 * (open[0] ?? 0) + 0.7152 * (open[4] ?? 0) + 0.0722 * (open[8] ?? 0)).toFixed(5);
  const lean = [0, 1, 2].map((c) => vec([1, 2, 3].map((a) => (open[4 * c + a] ?? 0) * (open[4 * c] ?? 0)))).join(', ');
  return /* glsl */ `
#ifndef USE_LIGHT_PROBES_GRID
  #define USE_LIGHT_PROBES_GRID
#endif
  const vec3 FIELD_ORIGIN[${count}] = ${list('vec3', grids.map((g) => vec(g.origin)))};
  const vec3 FIELD_SPACING[${count}] = ${list('vec3', grids.map((g) => vec(g.spacing)))};
  const ivec3 FIELD_SIZE[${count}] = ${list('ivec3', grids.map((g) => ivec(g.size)))};
  const float FIELD_BELOW[${count}] = ${list('float', grids.map((g) => g.below.toFixed(3)))};
  const ivec3 FIELD_AT[${count}] = ${list('ivec3', grids.map((_, i) => ivec(at[i] ?? [0, 0, 0])))};
  uniform highp usampler3D probesSH;
  // What the reflection map holds: its mean radiance, and the direction its light leans to; then how far rooms are opened up (./light-field.ts).
  uniform vec3 probesMin;
  uniform vec3 probesMax;
  uniform vec3 probesResolution;

  // The light round this fragment: per colour the mean radiance, and its lean times that mean.
  vec3 fieldMean = vec3(0.);
  mat3 fieldLean = mat3(0.);

  vec4 fieldSigned(uint word) {
    return max(vec4(ivec4(word << 24, word << 16, word << 8, word) >> 24) / 127., -1.);
  }

  void fieldGather(int i, vec3 q, vec3 n, float share) {
    ivec3 at = FIELD_AT[i];
    vec3 spacing = FIELD_SPACING[i];
    q = clamp(q + n * min(spacing.x, min(spacing.y, spacing.z)) * ${LIFT.toFixed(3)} / spacing, vec3(0.), vec3(FIELD_SIZE[i]) - 1.001);
    ivec3 cell = ivec3(floor(q));
    vec3 f = q - vec3(cell);
    vec3 mean = vec3(0.);
    mat3 lean = mat3(0.);
    float total = 0.;
    for (int k = 0; k < 8; k++) {
      ivec3 corner = ivec3(k & 1, (k >> 1) & 1, k >> 2);
      vec3 d = f - vec3(corner);
      uvec4 w = texelFetch(probesSH, at + cell + corner, 0);
      // How far this probe sees toward the point on each axis (./field.ts REACH in 15 parts).
      uvec3 side = uvec3(greaterThan(d, vec3(0.)));
      uvec3 far = (uvec3(w.a) >> (uvec3(8u, 16u, 24u) + 4u * side)) & 15u;
      vec3 past = abs(d) - vec3(far) * ${(REACH / 15).toFixed(4)};
      vec3 seen = clamp((.1 - past) * 5., 0., 1.);
      past = max(past, 0.);
      vec3 near = 1. - abs(d);
      vec3 to = -d * spacing;
      float wrap = .5 + .5 * dot(to, n) / max(length(to), 1e-4);
      float weight = near.x * near.y * near.z * (wrap * wrap * wrap + .02) * (seen.x * seen.y * seen.z + ${UNSEEN.toFixed(4)} * exp2(-${HIDING.toFixed(1)} * (past.x + past.y + past.z))) + 1e-9;
      vec3 light = vec3(uvec3(w.r, w.r >> 9, w.r >> 18) & 511u) * exp2(float(w.r >> 27) - 24.) * weight;
      vec4 a = fieldSigned(w.g);
      vec4 b = fieldSigned(w.b);
      total += weight;
      mean += light;
      lean[0] += light.r * a.xyz;
      lean[1] += light.g * vec3(a.w, b.xy);
      lean[2] += light.b * vec3(b.zw, max(float(int(w.a << 24) >> 24) / 127., -1.));
    }
    fieldMean += mean * share / total;
    fieldLean += lean * (share / total);
  }

  // The light one matt surface takes, over pi: ./field.ts facing, for three colours at once.
  vec3 fieldFacing(vec3 n) {
    vec3 mean = max(fieldMean, vec3(1e-7));
    vec3 q = clamp(vec3(length(fieldLean[0]), length(fieldLean[1]), length(fieldLean[2])) / mean, 1e-4, 1.);
    vec3 cosine = (n * fieldLean) / (mean * q);
    vec3 power = 1. + 2. * q;
    vec3 even = (1. - q) / (1. + q);
    return mean * (even + (1. - even) * (power + 1.) * pow(max(vec3(0.), .5 + .5 * cosine), power));
  }

  // The radiance that comes from a direction, told from the mean and the lean: an even share, and a lobe about the side the light leans to, which together keep both.
  // A room under a skylight is bright above and dim at its sides. A plain slope between the two would make its walls as light as the mean, and its floor milky.
  vec3 fieldLobe(vec3 mean, vec3 size, vec3 along) {
    vec3 lobe = min(1.5 * size / mean, vec3(.94));
    vec3 side = .5 + .5 * along / max(size, vec3(1e-7));
    side *= side;
    return mean * (1. - lobe + 5. * lobe * side * side);
  }
  vec3 fieldToward(vec3 d) {
    return fieldLobe(max(fieldMean, vec3(1e-6)), vec3(length(fieldLean[0]), length(fieldLean[1]), length(fieldLean[2])), d * fieldLean);
  }

  // What the reflection map shows toward "d", as light here: its picture times the light from that side over the light in the map from the same side, in open air
  // and on metal; in a room the light from that side alone.
  vec3 fieldMirrored(vec3 picture, float intensity, vec3 d, float metal) {
    vec3 here = fieldToward(d);
    #ifdef MET_COURT
      // This picture already has a pale vault and a dark floor. Dividing each channel by the sky in that direction
      // made the plate pink and blackened downward reflections. Scale by local brightness instead, keeping 40% of
      // the directional contrast for turns toward the windows (35739 in DP272451 and 22973 from above).
      if (metal >= ${METAL_BOUNDS[1].toFixed(2)}) {
        float level = dot(mix(fieldMean, here, .4), vec3(.2126, .7152, .0722));
        return picture * (level / ${bright});
      }
    #endif
    vec3 map = fieldLobe(max(probesMin, vec3(1e-6)), probesMin * length(probesMax), probesMin * dot(probesMax, d));
    float open = clamp(1.25 * dot(fieldMean, vec3(.2126, .7152, .0722)) / ${bright} - .25, 0., 1.);
    return mix(here * intensity, picture * min(here / max(map, vec3(1e-5)), vec3(24.)), max(open, metal));
  }

  vec3 getLightProbeGridIrradiance(vec3 p, vec3 n) {
    fieldMean = vec3(0.);
    fieldLean = mat3(0.);
    float left = 1.;
    // The finest grid that holds the point answers, and shares its last step with the next.
    for (int i = 0; i < ${count}; i++) {
      vec3 q = (p - FIELD_ORIGIN[i]) / FIELD_SPACING[i];
      vec3 edge = min(vec3(q.x, (p.y - FIELD_ORIGIN[i].y + FIELD_BELOW[i]) / ${FOOT.toFixed(2)}, q.z), vec3(FIELD_SIZE[i]) - 1. - q);
      float share = min(left, clamp(min(edge.x, min(edge.y, edge.z)), 0., 1.));
      if (share > .001) {
        fieldGather(i, q, n, share);
        left -= share;
        if (left < .001) break;
      }
    }
    if (left > .001) {
      fieldMean += left * ${vec([open[0] ?? 0, open[4] ?? 0, open[8] ?? 0])};
      fieldLean += left * mat3(${lean});
    }
    if (probesResolution.x > 0.) {
      float bright = dot(fieldMean, vec3(.2126, .7152, .0722));
      float lift = pow(${bright} / clamp(bright, 1e-4, 10.), probesResolution.x);
      fieldMean *= lift;
      fieldLean *= lift;
    }
    return PI * fieldFacing(n);
  }
`;
}

/**
 * In place of three's chunk: what the reflection map mirrors, turned into this place's light. Its diffuse light is taken only where there is no field, which
 * already holds it. The two lines that read the map stay as three writes them, since polished steel swaps them for its own (src/build/steel.ts).
 * The map shows the sky as it is drawn, in a camera's deep blue. That is what a mirror should show; a dull face takes the sky's light in the colours it falls in
 * (./daylight.ts), `paler` times the drawn ones.
 */
const reflections = (paler: readonly number[]): string => /* glsl */ `
#if defined( RE_IndirectDiffuse ) && defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV ) && defined( STANDARD ) && ! defined( USE_LIGHT_PROBES_GRID )
  iblIrradiance += getIBLIrradiance( geometryNormal );
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
  #ifdef USE_CLEARCOAT
    vec3 glazeRadiance = getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
  #endif
  #ifdef USE_LIGHT_PROBES_GRID
    vec3 mirrored = transformNormalByInverseViewMatrix( normalize( mix( reflect( - geometryViewDir, geometryNormal ), geometryNormal, pow4( material.roughness ) ) ), viewMatrix );
    #ifdef MET_COURT
      if (metalnessFactor < ${METAL_BOUNDS[1].toFixed(2)})
    #endif
    { iblRadiance *= mix( vec3( 1. ), ${vec(paler)}, smoothstep( .2, .7, material.roughness ) * smoothstep( - .5, .5, mirrored.y ) ); }
    iblRadiance = fieldMirrored( iblRadiance, envMapIntensity, mirrored, metalnessFactor );
    #ifdef USE_CLEARCOAT
      glazeRadiance = fieldMirrored( glazeRadiance, envMapIntensity, transformNormalByInverseViewMatrix( reflect( - geometryViewDir, geometryClearcoatNormal ), viewMatrix ), 0. );
    #endif
  #endif
  radiance += iblRadiance;
  #ifdef USE_CLEARCOAT
    clearcoatRadiance += glazeRadiance;
  #endif
#endif
`;

/** Puts the field into three's shader library; call once, before the first material compiles. */
export function installField(grids: readonly Grid[], open: readonly number[]): void {
  const chunks = ShaderChunk as Record<string, string>;
  chunks['lightprobes_pars_fragment'] = reader(grids, open);
  const sun = sunDirection(SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG);
  chunks['lights_fragment_maps'] = reflections(new ClearSky([sun.x, sun.y, sun.z]).overDrawn());
}
