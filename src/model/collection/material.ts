/**
 * Materials of the collection (docs/design/spec.md, Collection). Every artwork of a step shares one material, so its pieces batch by form whatever their
 * colours: the material's vertex shader finds which artwork an instance is by the instance's plan position (the translation of its matrix) in a small
 * table of the step's artworks. Row 0 holds each artwork's plan position (x, z) and the scale to sample its front face. Row 1 holds
 * its linear colour. Row 2 holds its roughness, metalness and slot in the collection's shared atlas (−1 for none). The float table
 * uses texelFetch. The atlas of 128 × 128 sRGB colour grids uses native filtering between cell centres, as in the numbered galleries.
 * Bound: an instance takes the colour of the artwork nearest it in plan, so two artworks of one step must stand apart in plan (the placement test checks
 * 5 cm or more); the shadow, cap and pick passes do not read the table, and need no colour.
 */
import { Color, DataTexture, FloatType, LinearFilter, MeshStandardMaterial, NearestFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three';
import type { Material } from 'three';

import { surfaced } from '../finishes.js';
import { grainTile } from '../finish-grain.js';
import { METAL_SPREAD, reflects } from '../reflects.js';
import { SAMPLE_SIDE, writeSamples } from '../galleries/samples-decode.js';
import { sampledPanel } from '../galleries/wall-work.js';
import { exhibitLight } from './exhibit-light.js';
import { bellRatio } from './philae.js';
import { COLLECTION_SAMPLES } from './samples.js';
import type { PlaceholderEntry } from './types.js';

/** One artwork as its material draws it. */
export interface ArtSurface {
  /** Where its object piece stands in plan: the translation of the piece's matrix, X and Z. */
  readonly x: number;
  readonly z: number;
  readonly entry: PlaceholderEntry;
  readonly roughness: number;
  readonly metalness: number;
}

/** The most artworks one step's material holds (the shader's loop bound). */
export const MAX_ARTWORKS = 64;
const samples = new Map(COLLECTION_SAMPLES.map(([id, digest], slot) => [id, { slot, digest }]));

/** One row of grids, decoded only for rendering. Every collection step shares this texture. */
let atlas: DataTexture | undefined;
function makeAtlas(): DataTexture {
  const width = SAMPLE_SIDE * COLLECTION_SAMPLES.length;
  if (width > 8192) throw new Error('Too many hand-picked works for a single row of samples.');
  const data = new Uint8Array(width * SAMPLE_SIDE * 4);
  const view = new DataView(data.buffer);
  COLLECTION_SAMPLES.forEach(([, , packed], slot) => {
    writeSamples(packed, view, width, slot, 0);
  });
  const texture = new DataTexture(data, width, SAMPLE_SIDE, RGBAFormat, UnsignedByteType);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Fit the complete work inside its existing face, including both portraits of Memling's pair (437056).
 * A slab's raised field spans 86% of both axes (kinds.ts). Keep the catalogue colour outside the image. */
function gridOf(entry: PlaceholderEntry): readonly [number, number, number] {
  const relief = sampledPanel(entry);
  if (!relief && entry.grid === undefined) return [-1, 0, 0];
  const row = samples.get(entry.id);
  const { image, size } = entry;
  if (!entry.publicDomain || !image || row?.digest !== image.sha256) {
    throw new Error(`Missing samples for object ${String(entry.id)}. Run npm run met-paintings -- --collection.`);
  }
  const ratio = (size.w * image.height) / (size.h * image.width);
  // In DP250556 the marble itself reaches y=52..415 of 470. Stay just inside it to exclude the wall and cast shadow.
  const height = entry.id === 231004 && image.sha256 === 'b72d9a01061b70a9' ? 0.76 : Math.max(1, 1 / ratio);
  const scale = height / (relief ? 0.86 : 1);
  return [row.slot, scale * ratio, scale];
}

/** A float RGBA texture three rows high, with one column per artwork in the step. */
export function artTable(surfaces: readonly ArtSurface[]): DataTexture {
  if (surfaces.length === 0 || surfaces.length > MAX_ARTWORKS) throw new Error(`artTable: a step holds 1 to ${String(MAX_ARTWORKS)} artworks; got ${String(surfaces.length)}.`);
  const width = surfaces.length;
  const height = 3;
  const data = new Float32Array(width * height * 4);
  const set = (col: number, row: number, values: readonly number[]): void => {
    data.set(values, (row * width + col) * 4);
  };
  const linear = (hex: string): number[] => {
    const c = new Color(hex);
    return [c.r, c.g, c.b, 1];
  };
  surfaces.forEach((s, i) => {
    const [slot, sx, sy] = gridOf(s.entry);
    set(i, 0, [s.x, s.z, sx, sy]);
    set(i, 1, linear(s.entry.colour));
    set(i, 2, [s.roughness, s.metalness, slot, bellRatio(s.entry.id) > 1 ? 1 : 0]);
  });
  const texture = new DataTexture(data, width, height, RGBAFormat, FloatType);
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

const VERTEX_PARS = /* glsl */ `
uniform highp sampler2D artTable;
uniform int artCount;
varying vec3 vArtColour;
varying vec2 vArtSurface;
flat varying float vArtSlot;
varying vec2 vArtUV;
varying vec4 vCapital;
varying vec3 vCapitalAxis;
`;

const VERTEX_MAIN = /* glsl */ `
#ifdef USE_INSTANCING
  vec4 artOrigin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
#else
  vec4 artOrigin = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
#endif
  int artBest = 0;
  float artNearest = 1e30;
  for (int i = 0; i < ${String(MAX_ARTWORKS)}; i++) {
    if (i >= artCount) break;
    vec2 artKey = texelFetch(artTable, ivec2(i, 0), 0).xy - artOrigin.xz;
    float artDistance = dot(artKey, artKey);
    if (artDistance < artNearest) {
      artNearest = artDistance;
      artBest = i;
    }
  }
  vArtColour = texelFetch(artTable, ivec2(artBest, 1), 0).rgb;
  vec4 artSurface = texelFetch(artTable, ivec2(artBest, 2), 0);
  vArtSurface = artSurface.xy;
  vCapital = vec4(position, artSurface.w);
  vCapitalAxis = normal;
  // Only the frontmost +Z face. A relief also has a recessed +Z face and vertical sides.
  vArtSlot = normal.z > 0.5 && position.z > 0.499 ? artSurface.z : -1.0;
  vec2 artScale = texelFetch(artTable, ivec2(artBest, 0), 0).zw;
  vArtUV = vec2(position.x, 0.5 - position.y) * artScale + 0.5;
`;

const FRAGMENT_PARS = /* glsl */ `
uniform highp sampler2D artAtlas;
uniform sampler2D carvingGrain;
varying vec4 vCapital;
varying vec3 vCapitalAxis;
varying vec3 vArtColour;
varying vec2 vArtSurface;
flat varying float vArtSlot;
varying vec2 vArtUV;
`;

const FRAGMENT_COLOUR = /* glsl */ `
  vec3 artColour = vArtColour;
  if (vCapital.w > .5) {
    vec3 p = vCapital.xyz;
    // Project by the normal so the flecks on the bed and the returns stay granular.
    vec3 blend = pow(abs(vCapitalAxis), vec3(4.));
    blend /= max(.001, dot(blend, vec3(1.)));
    vec3 stone = texture(carvingGrain, p.xy * 1.72).rgb * blend.z
      + texture(carvingGrain, p.yz * 1.72).rgb * blend.x
      + texture(carvingGrain, p.zx * 1.72).rgb * blend.y - .5;
    float fleck = texture(carvingGrain, p.xy * 4.6).b * blend.z
      + texture(carvingGrain, p.yz * 4.6).b * blend.x
      + texture(carvingGrain, p.zx * 4.6).b * blend.y - .5;
    float grain = dot(stone, vec3(.51, .18, .49)) + .46 * fleck;
    // The stone just behind a petal is shaded by its overhang. Keep the broken top in the light.
    float unlit = 1. - smoothstep(.315, .403, length(p.xz) - .075 * p.y * p.y);
    artColour *= vec3(1.05, .99, .92) * max(.19, 1. + grain) * (1. - .41 * unlit * (1. - smoothstep(.81, .92, p.y)));
  }
  if (vArtSlot >= 0.0 && all(lessThanEqual(abs(vArtUV - 0.5), vec2(0.5)))) {
    // Filter only between this work's outer cell centres. Match the numbered galleries' picture lighting.
    float artSide = ${SAMPLE_SIDE.toFixed(1)};
    vec2 artCell = clamp(vArtUV * artSide, vec2(0.5), vec2(artSide - 0.5));
    artCell.x += vArtSlot * artSide;
    artColour = 1.65 * texture(artAtlas, artCell / vec2(textureSize(artAtlas, 0))).rgb;
  }
  diffuseColor.rgb *= artColour;
`;

const TABLES = new WeakMap<Material, DataTexture>();

/** The table an artwork material reads (`artMaterial`), for tests that check which artwork each drawn instance finds; undefined for any other material. */
export const artTableOf = (material: Material): DataTexture | undefined => TABLES.get(material);

/**
 * The material of one step's artworks: white, its colour, roughness and metalness taken per instance from the table (see the header). All such materials
 * share one shader program; each has its own table.
 */
export function artMaterial(name: string, surfaces: readonly ArtSurface[]): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, color: new Color(1, 1, 1), roughness: 0.6, metalness: 0 });
  const table = artTable(surfaces);
  TABLES.set(material, table);
  material.onBeforeCompile = (shader) => {
    atlas ??= makeAtlas();
    shader.uniforms['artAtlas'] = { value: atlas };
    shader.uniforms['carvingGrain'] = { value: grainTile() };
    shader.uniforms['artTable'] = { value: table };
    shader.uniforms['artCount'] = { value: surfaces.length };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_PARS}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_MAIN}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAGMENT_COLOUR}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = vArtSurface.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = vArtSurface.y;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nif (vArtSlot < 0.) { ${exhibitLight} }`);
  };
  material.customProgramCacheKey = () => 'met-collection-art-2';
  // Read the same table as VERTEX_MAIN. Row one is already in linear light, row two holds the metalness.
  return reflects(material, (_, x, z) => {
    const { width } = table.image;
    const data = table.image.data as Float32Array;
    let nearest = 0, least = Infinity;
    for (let i = 0; i < width; i++) {
      const d = ((data[4 * i] ?? 0) - x) ** 2 + ((data[4 * i + 1] ?? 0) - z) ** 2;
      if (d < least) {
        nearest = i;
        least = d;
      }
    }
    const k = 4 * (width + nearest);
    const share = (data[k + 4 * width + 1] ?? 0) > 0.5 ? METAL_SPREAD : 1;
    return [share * (data[k] ?? 0), share * (data[k + 1] ?? 0), share * (data[k + 2] ?? 0)];
  });
}

/** The plinths and vitrine bases: a painted, pale stone-grey finish. */
export const plinthMaterial = surfaced(new MeshStandardMaterial({ name: 'collectionPlinth', color: new Color('#d3cfc6'), roughness: 0.85, metalness: 0 }), 'plaster');

/** The same profiled rails as the numbered galleries. */
export { gilt as giltMaterial } from './frames.js';

export { vitrineGlass } from './vitrine.js';

/** Roughness and metalness of an object by its medium (the first word that matches): metals shine, glazed ceramics gleam, paint and stone are matte. */
export function finishOf(medium: string, kind: string): { readonly roughness: number; readonly metalness: number } {
  const m = medium.toLowerCase();
  if (kind === 'frame') return { roughness: 0.78, metalness: 0 };
  if (/\b(gilt|gilded|gold|silver)\b/.test(m)) return { roughness: 0.32, metalness: 0.85 };
  if (/\b(bronze|brass|copper)\b/.test(m)) return { roughness: 0.4, metalness: 0.7 };
  if (/\b(steel|iron)\b/.test(m)) return { roughness: 0.3, metalness: 0.8 };
  if (/\b(porcelain|glaze|glazed|stoneware)\b/.test(m)) return { roughness: 0.22, metalness: 0 };
  if (/\b(marble|alabaster)\b/.test(m)) return { roughness: 0.42, metalness: 0 };
  if (/\b(terracotta|earthenware)\b/.test(m)) return { roughness: 0.82, metalness: 0 };
  if (/\bwood\b/.test(m)) return { roughness: 0.66, metalness: 0 };
  return { roughness: 0.72, metalness: 0 };
}
