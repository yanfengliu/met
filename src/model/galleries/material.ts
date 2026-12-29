/**
 * Materials of the numbered galleries (docs/design/spec.md, Galleries: Drawing). Objects of one form share a batch.
 * Each piece carries its colour, roughness and metalness on its instance.
 * A painting, work on paper, textile or panel with a grid takes the
 * canvas material instead: its instance colour holds where its grid lies in one atlas of all the works' cells (red the column of 64, green the row,
 * each a multiple of 1/64), and its front face shows the grid blended between cell centres, as the collection's paintings do; its other faces are dark.
 * The atlas holds up to 64 × 64 sampled works. The blue channel lets reliefs keep their proportions.
 */
import { Color, DataTexture, LinearFilter, MeshStandardMaterial, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three';

import { folds } from '../../build/detail.js';
import type { InstanceColour } from '../../build/types.js';
import { METAL_SPREAD, reflects } from '../reflects.js';
import { texelsOf } from '../prepared.js';
import { textureUniform } from '../texture-uniform.js';
import { finishOf } from '../collection/material.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { tombPainting } from '../egypt/tomb-painting.js';
import { paintRow } from './painted/read.js';
import type { PaintedRow } from './painted/read.js';
import { seconds, TONE_FRAGMENT, TONE_FRAGMENT_HEAD, TONE_VERTEX_HEAD, toneVertex } from './forms/far-material.js';
import { gild } from './picture-window.js';
import { drawAtlas, SAMPLE_SIDE } from './samples-decode.js';
import type { Atlas } from './samples-decode.js';
import { WALL_SAMPLES } from './samples-wall.js';
import { PAINTING_SAMPLES } from './samples.js';
import { studyAtlas, studyColour, studySlot } from './study-atlas.js';
import { sampledPanel, sampledWallWork } from './wall-work.js';
import { workLight } from './work-light.js';

/** The freestanding panels and the cubiculum's grille and borders share one finish on unit boxes. */
export const partition = new MeshStandardMaterial({ name: 'gallery-partition', roughness: 0.92 });

export function panelColour(hex: string): InstanceColour {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
}

/** An instance keeps its three sRGB bytes and the two percentages that finishOf returns. A power
 * of two divisor lets the complete pair of bytes survive the instance's float32 round trip. */
export function finishColour(hex: string, medium: string, kind: string): InstanceColour {
  const rgb = Number.parseInt(hex.slice(1), 16);
  const { roughness, metalness } = finishOf(medium, kind);
  return [((rgb >>> 16) * 256 + Math.round(100 * roughness)) / 65536, (((rgb >>> 8) & 255) * 256 + Math.round(100 * metalness)) / 65536, (rgb & 255) / 256];
}

/** Draw one batch per object shape across materials. The three.js colour chunk would multiply the
 * diffuse colour by the encoded values. Unpack them first and convert the colour to linear light.
 * Every shape it draws has tones (./forms/far-material.ts `toned`). */
export const finishMaterial = new MeshStandardMaterial({ name: 'gallery-finish', color: 0xffffff });
const secondColours = { value: seconds() };
finishMaterial.onBeforeCompile = (shader) => {
  shader.uniforms['secondColours'] = secondColours;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + TONE_VERTEX_HEAD)
    .replace('#include <project_vertex>', '#include <project_vertex>\n' + toneVertex(folds(finishMaterial)));
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + TONE_FRAGMENT_HEAD)
    .replace('#include <color_fragment>', TONE_FRAGMENT)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = finish.x;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = finish.y;')
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + workLight);
};
finishMaterial.customProgramCacheKey = () => 'met-gallery-finish-instance';
const linear = (byte: number): number => (byte <= 10 ? byte / 3294.6 : ((byte / 255 + 0.055) / 1.055) ** 2.4);
// As in TONE_FRAGMENT the low green byte holds hundredths of metalness. The bounce uses the main colour,
// without the far shape's corner shade or enamel accents, and the same metal share as the collection.
reflects(finishMaterial, ([r, g, b]) => {
  const spread = Math.round(g * 65536) % 256 > 50 ? METAL_SPREAD : 1;
  const channel = (c: number): number => spread * linear(Math.floor(c * 256));
  return [channel(r), channel(g), channel(b)];
});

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
/** A slab painted anew: its picture has the slab's own proportions, and its rim takes the picture's edge. */
export const faceColour = ([col, row]: readonly [number, number]): InstanceColour => [col / ATLAS_SIDE, row / ATLAS_SIDE, 0.5];

/** Each grid holds 128 × 128 sRGB cell means, packed offline by scripts/met-paintings.ts. The GPU decodes sRGB before filtering. */
export function paintingGrids(entries: readonly PlaceholderEntry[], slots: ReadonlyMap<number, readonly [number, number]>): Atlas {
  const rows = Math.max(1, Math.ceil(slots.size / ATLAS_SIDE));
  const works: [string, number, number][] = [];
  for (const entry of entries) {
    const slot = slots.get(entry.id);
    if (!slot) continue;
    const row = samples.get(entry.id);
    if (!entry.publicDomain || row === undefined || row[1] !== entry.image?.sha256) {
      throw new Error(`No matching colour samples for painting ${String(entry.id)}. Run npm run met-paintings.`);
    }
    works.push([row[2], slot[0], slot[1]]);
  }
  return { width: ATLAS_SIDE * SAMPLE_SIDE, height: rows * SAMPLE_SIDE, works };
}

/** The atlas's name for the page's helpers (../prepared.ts). */
export const PAINTINGS = 'paintings';

/** The name of a row of works painted anew; such rows are the atlas's last. */
export const paintedRow = (row: number): string => `painted/${String(row)}`;

export function paintingAtlas(atlas: Atlas, painted: readonly PaintedRow[] = []): DataTexture {
  const texels = texelsOf(PAINTINGS, () => gild(drawAtlas(atlas), atlas.width, atlas.shaped ?? []));
  for (const [k, row] of painted.entries()) {
    const drawn = texelsOf(paintedRow(k), () => paintRow(row));
    texels.set(drawn, texels.length - (painted.length - k) * drawn.length);
  }
  const texture = new DataTexture(texels, atlas.width, atlas.height, RGBAFormat, UnsignedByteType);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The canvas material over `atlas`: the front face (+Z of the unit canvas, src/model/collection/kinds.ts) shows the instance's painting. */
export function canvasMaterial(source: DataTexture | (() => DataTexture), name: string): MeshStandardMaterial {
  // Collision, placement and headless model tests need no atlas pixel buffer.
  const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0 });
  material.name = name;
  reflects(material, [0.2, 0.17, 0.13]);
  const atlas = textureUniform(material, () => typeof source === 'function' ? source() : source);
  const studies = textureUniform(material, studyAtlas);
  material.onBeforeCompile = (shader) => {
    shader.uniforms['artAtlas'] = atlas;
    shader.uniforms['studyAtlas'] = studies;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vArtPos;\nvarying vec3 vArtNormal;\nflat varying vec2 vWorkSize;\nflat varying float vWorkDeep;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvArtPos = position;\nvArtNormal = normal;\nvWorkSize = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));\nvWorkDeep = length(instanceMatrix[2].xyz);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform highp sampler2D artAtlas;\nuniform highp sampler2DArray studyAtlas;\nvarying vec3 vArtPos;\nvarying vec3 vArtNormal;\nflat varying vec2 vWorkSize;\nflat varying float vWorkDeep;\n' + tombPainting)
      .replace(
        '#include <color_fragment>',
        // three.js defines USE_INSTANCING_COLOR in the vertex shader only. The fragment receives vColor through USE_COLOR.
        // Clamp within the first and last cell centres to keep filtering clear of neighbouring slots.
        // A drawn work's colour comes first: changes between pixels are read outside every branch.
        `vec3 fine = fwidth(vArtPos);
  vec4 carved = vec4(0.);
  if (vColor.b > .985 && vColor.b < .99999) {
    diffuseColor.rgb *= tombPainting(vArtPos, vArtNormal, vec3(vWorkSize, vWorkDeep), vColor.rg, fine, carved);
  } else if (vArtNormal.z > 0.5) {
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
      // The 30 mm raised lip blocks more of the picture light along the top. A canvas seen edge-on is sampled past its rim, where these would run below nought.
      vec2 gap = max(vec2(0.), .5 - abs(pos)) * vWorkSize;
      float edge = min(gap.x, gap.y);
      float upper = max(0., .5 + pos.y) * vWorkSize.y;
      diffuseColor.rgb *= (1. - .28 * exp(-edge * 205.)) * (1. - .41 * exp(-upper * 86.));
    }
  } else if (vColor.b > 0. && vColor.b < .985) {
    // The edges of a relief are its own stone.
    vec2 rim = clamp(vec2(vArtPos.x + .5, 1. - vArtPos.y) * ${SAMPLE_SIDE.toFixed(1)}, vec2(2.), vec2(${(SAMPLE_SIDE - 2).toFixed(1)}));
    diffuseColor.rgb *= 1.2 * texture(artAtlas, (round(vColor.rg * ${ATLAS_SIDE.toFixed(1)}) * ${SAMPLE_SIDE.toFixed(1)} + rim) / vec2(textureSize(artAtlas, 0))).rgb;
  } else {
    // Fracture faces of the limestone project out from the mount.
    // Interpolation can move the quarter marker a little to either side.
    bool stone = vColor.b > .99999 && round(4. * vColor.g) == 1. && vArtPos.z > -.38;
    diffuseColor.rgb *= stone ? vec3(.36, .29, .21) : vec3(.09, .075, .06);
  }
  diffuseColor.rgb *= tpRelief(carved);`,
      );
  };
  material.customProgramCacheKey = () => 'met-gallery-canvas';
  return material;
}
