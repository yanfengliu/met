/**
 * The galleries' objects' materials (docs/design/spec.md, Galleries: Drawing; work unit 34). Thousands of objects share a few materials: one per finish
 * (src/model/collection/material.ts `finishOf`, roughness and metalness by medium), white, each piece drawn in its own colour, which its instanced mesh
 * holds per instance (src/build/types.ts `InstanceColour`; three.js multiplies the material's colour by it). A painting, work on paper, textile or panel with a grid takes the
 * canvas material instead: its instance colour holds where its grid lies in one atlas of all the works' cells (red the column of 64, green the row,
 * each a multiple of 1/64), and its front face shows the grid blended between cell centres, as the collection's paintings do; its other faces are dark.
 * The atlas holds up to 64 × 64 sampled works. The blue channel lets reliefs keep their proportions.
 */
import { Color, DataTexture, LinearFilter, MeshStandardMaterial, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three';

import type { InstanceColour } from '../../build/types.js';
import { exhibitLight } from '../collection/exhibit-light.js';
import { finishOf } from '../collection/material.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { SAMPLE_SIDE, writeSamples } from './samples-decode.js';
import { WALL_SAMPLES } from './samples-wall.js';
import { PAINTING_SAMPLES } from './samples.js';
import { studyAtlas, studyColour, studySlot } from './study-atlas.js';
import { sampledPanel, sampledWallWork } from './wall-work.js';

/** A colour '#rrggbb' (sRGB) as linear RGB for an instance. */
export function linearOf(hex: string): InstanceColour {
  const c = new Color(hex);
  return [Math.min(1, Math.max(0, c.r)), Math.min(1, Math.max(0, c.g)), Math.min(1, Math.max(0, c.b))];
}

const finishes = new Map<string, MeshStandardMaterial>();

/** The shared white material of one finish; each piece's colour comes from its instance. */
export function finishMaterial(medium: string, kind: string): MeshStandardMaterial {
  const { roughness, metalness } = finishOf(medium, kind);
  const key = `${String(roughness)}/${String(metalness)}`;
  let material = finishes.get(key);
  if (material === undefined) {
    material = new MeshStandardMaterial({ color: 0xffffff, roughness, metalness });
    material.name = `gallery-finish-${key}`;
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + exhibitLight);
    };
    material.customProgramCacheKey = () => 'met-gallery-finish';
    finishes.set(key, material);
  }
  return material;
}

const samples = new Map([...PAINTING_SAMPLES, ...WALL_SAMPLES].map((row) => [row[0], row]));
export const ATLAS_SIDE = 64;

/** Every wall work with a sampled grid, in the order given, as atlas slots: its column and row of ATLAS_SIDE. */
export function atlasSlots(entries: readonly PlaceholderEntry[]): Map<number, readonly [number, number]> {
  const slots = new Map<number, readonly [number, number]>();
  for (const e of entries) {
    if ((e.grid === undefined && !sampledWallWork(e)) || slots.has(e.id)) continue;
    const k = slots.size;
    if (k >= ATLAS_SIDE * ATLAS_SIDE) throw new Error(`The painting atlas holds ${String(ATLAS_SIDE * ATLAS_SIDE)} paintings; object ${String(e.id)} is one too many.`);
    slots.set(e.id, [k % ATLAS_SIDE, Math.floor(k / ATLAS_SIDE)]);
  }
  return slots;
}

/** Red and green locate the grid. A relief source may show a detail or a mount. Encode the ratio
 * of the panel's aspect to the source's in blue as r/(1+r) to preserve proportions when cropping. */
export function slotColour([col, row]: readonly [number, number], entry?: PlaceholderEntry): InstanceColour {
  const study = entry && studySlot(entry);
  if (study) return study;
  const ratio = entry?.image && sampledPanel(entry) ? (entry.size.w * entry.image.height) / (entry.size.h * entry.image.width) : 0;
  return [col / ATLAS_SIDE, row / ATLAS_SIDE, ratio / (1 + ratio)];
}

/** Each grid holds 128 × 128 sRGB cell means, packed offline by scripts/met-paintings.ts. The GPU decodes sRGB before filtering. */
export function paintingAtlas(entries: readonly PlaceholderEntry[], slots: ReadonlyMap<number, readonly [number, number]>): DataTexture {
  const rows = Math.max(1, Math.ceil(slots.size / ATLAS_SIDE));
  const width = ATLAS_SIDE * SAMPLE_SIDE;
  const height = rows * SAMPLE_SIDE;
  const data = new Uint8Array(width * height * 4);
  const view = new DataView(data.buffer);
  for (const entry of entries) {
    const slot = slots.get(entry.id);
    if (!slot) continue;
    const row = samples.get(entry.id);
    if (!entry.publicDomain || row === undefined || row[1] !== entry.image?.sha256) {
      throw new Error(`No matching colour samples for painting ${String(entry.id)}. Run npm run met-paintings.`);
    }
    writeSamples(row[2], view, width, slot[0], slot[1]);
  }
  const texture = new DataTexture(data, width, height, RGBAFormat, UnsignedByteType);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The canvas material over `atlas`: the front face (+Z of the unit canvas, src/model/collection/kinds.ts) shows the instance's painting. */
export function canvasMaterial(source: DataTexture | (() => DataTexture), name: string): MeshStandardMaterial {
  // Collision, placement and headless model tests need no atlas pixel buffer. Decode only on the first actual draw.
  let atlas: DataTexture | undefined;
  let studies: ReturnType<typeof studyAtlas> | undefined;
  const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0 });
  material.name = name;
  material.onBeforeCompile = (shader) => {
    atlas ??= typeof source === 'function' ? source() : source;
    shader.uniforms['artAtlas'] = { value: atlas };
    shader.uniforms['studyAtlas'] = { value: studies ??= studyAtlas() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vArtPos;\nvarying vec3 vArtNormal;\nflat varying vec2 vWorkSize;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvArtPos = position;\nvArtNormal = normal;\nvWorkSize = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform highp sampler2D artAtlas;\nuniform highp sampler2DArray studyAtlas;\nvarying vec3 vArtPos;\nvarying vec3 vArtNormal;\nflat varying vec2 vWorkSize;')
      .replace(
        '#include <color_fragment>',
        // three.js defines USE_INSTANCING_COLOR in the vertex shader only. The fragment receives vColor through USE_COLOR.
        // Clamp within the first and last cell centres to keep filtering clear of neighbouring slots.
        `if (vArtNormal.z > 0.5) {
    float side = ${SAMPLE_SIDE.toFixed(1)};
    vec2 slot = round(vColor.rg * ${ATLAS_SIDE.toFixed(1)});
    vec2 pos = vec2(vArtPos.x, 0.5 - vArtPos.y);
    if (vColor.b > .99999) {
      ${studyColour}
    } else {
      if (vColor.b > 0.0) {
        float ratio = vColor.b / (1.0 - vColor.b);
        pos *= min(vec2(1.0), vec2(ratio, 1.0 / ratio));
      }
      vec2 cell = clamp((pos + 0.5) * side, vec2(0.5), vec2(side - 0.5));
      diffuseColor.rgb *= 1.65 * texture(artAtlas, (slot * side + cell) / vec2(textureSize(artAtlas, 0))).rgb;
    }
    if (vColor.b == 0. || vColor.b > .99999) {
      // The 30 mm raised lip blocks more of the picture light along the top.
      vec2 gap = (.5 - abs(pos)) * vWorkSize;
      float edge = min(gap.x, gap.y);
      float upper = (.5 + pos.y) * vWorkSize.y;
      diffuseColor.rgb *= (1. - .28 * exp(-edge * 205.)) * (1. - .41 * exp(-upper * 86.));
    }
  } else {
    diffuseColor.rgb *= vec3(0.09, 0.075, 0.06);
  }`,
      );
  };
  material.customProgramCacheKey = () => 'met-gallery-canvas';
  return material;
}
