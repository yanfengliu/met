/**
 * Brushwork for the pictures that are drawn from a grid of colour samples (./samples.ts and galleries/samples-*.ts, 128 cells a side). On a canvas five metres
 * tall a cell is four centimetres wide, and a picture filtered between its cells looks out of focus or, close to, stepped. Here the samples are first drawn
 * through a curve instead of straight lines; then, on a large painting, the same samples lay strokes: two layers of dabs, each in the one colour of the sample
 * under its middle, drawn along the forms, the later over the earlier, with a loaded brush's streaks. No colour is added that the samples do not hold; the
 * strokes' shapes are made up. Each layer fades out where its strokes would be finer than two pixels.
 *
 * Many paintings of the numbered galleries are photographed on black, out of their frames, and their samples hold the black round the canvas too. Only what lies
 * inside it is shown (galleries/picture-edges.ts), so that a picture fills its frame.
 */
import type { MeshStandardMaterial } from 'three';

import type { InstanceColour } from '../../build/types.js';
import { grainTile } from '../finish-grain.js';
import { windowOf } from '../galleries/picture-window.js';
import { SAMPLE_SIDE } from '../galleries/samples-decode.js';
import { artMaterial } from './material.js';
import type { ArtSurface } from './material.js';
import type { PlaceholderEntry } from './types.js';

const strokes = /* glsl */ `
  vec2 dabSeed(vec2 q) {
    vec3 h = fract(vec3(q.xyx) * vec3(.1031, .1030, .0973));
    h += dot(h, h.yzx + 33.33);
    return fract((h.xx + h.yz) * h.zy);
  }
  // The first and the last cells of the samples that are shown: the others hold the backdrop of the photograph.
  vec4 shownCells = vec4(0., 0., vec2(${SAMPLE_SIDE.toFixed(1)}));
  // The samples of the picture at \`slot\` of the atlas, uv 0..1 from its upper left corner.
  vec3 cellColour(vec2 uv, vec2 slot) {
    float side = ${SAMPLE_SIDE.toFixed(1)};
    vec2 cell = clamp(uv * side, shownCells.xy + .5, shownCells.zw - .5) + slot * side;
    return textureLod(artAtlas, cell / vec2(textureSize(artAtlas, 0)), 0.).rgb;
  }
  // The same through a curve that keeps their sharpness (Catmull and Rom's), in nine reads.
  vec3 cellCurve(vec2 uv, vec2 slot) {
    float side = ${SAMPLE_SIDE.toFixed(1)};
    vec2 at = uv * side - .5;
    vec2 from = floor(at), f = at - from;
    vec2 w0 = f * (-.5 + f * (1. - .5 * f));
    vec2 w1 = 1. + f * f * (-2.5 + 1.5 * f);
    vec2 w2 = f * (.5 + f * (2. - 1.5 * f));
    vec2 w3 = f * f * (-.5 + .5 * f);
    vec2 w12 = w1 + w2;
    vec2 a = (from - .5) / side, b = (from + .5 + w2 / w12) / side, c = (from + 2.5) / side;
    vec3 sum = (cellColour(a, slot) * w0.x + cellColour(vec2(b.x, a.y), slot) * w12.x + cellColour(vec2(c.x, a.y), slot) * w3.x) * w0.y
      + (cellColour(vec2(a.x, b.y), slot) * w0.x + cellColour(b, slot) * w12.x + cellColour(vec2(c.x, b.y), slot) * w3.x) * w12.y
      + (cellColour(vec2(a.x, c.y), slot) * w0.x + cellColour(vec2(b.x, c.y), slot) * w12.x + cellColour(c, slot) * w3.x) * w3.y;
    return max(sum, vec3(0.));
  }
  float tone(vec2 uv, vec2 slot) { return sqrt(dot(cellColour(uv, slot), vec3(.3, .55, .15))); }

  // The picture at uv; \`size\` its canvas in metres, \`oil\` how strongly to lay it in strokes.
  vec3 brushed(vec2 uv, vec2 size, vec2 slot, float oil) {
    vec2 p = uv * size;
    vec3 colour = cellColour(uv, slot);
    float cell = max(size.x, size.y) / ${SAMPLE_SIDE.toFixed(1)};
    vec2 ddx = dFdx(p), ddy = dFdy(p);
    float pitch = max(length(ddx), length(ddy));
    float shown = 1. - smoothstep(.22, .6, pitch / cell);
    if (shown <= 0.) return colour;
    colour = mix(colour, cellCurve(uv, slot), shown);
    if (oil <= 0.) return colour;
    // The strokes run across the change of light. Where there is none they slant as a right hand draws them.
    vec2 e = 1.6 * cell / size;
    vec2 slope = vec2(tone(uv + vec2(e.x, 0.), slot) - tone(uv - vec2(e.x, 0.), slot), tone(uv + vec2(0., e.y), slot) - tone(uv - vec2(0., e.y), slot));
    float bend = 3.14159 * (textureLod(carvingGrain, p * .31, 0.).r - .5);
    vec2 hand = vec2(cos(bend - .6), sin(bend - .6));
    vec2 way = vec2(-slope.y, slope.x);
    if (dot(way, hand) < 0.) way = -way;
    way = normalize(way + .05 * hand);
    vec2 athwart = vec2(-way.y, way.x);
    for (int layer = 0; layer < 2; layer++) {
      float dab = cell * (layer == 0 ? 1.9 : 1.);
      float seen = 1. - smoothstep(.12, .32, pitch / dab);
      if (seen <= 0.) break;
      vec2 home = floor(p / dab);
      vec3 sum = vec3(0.);
      float weights = 0.;
      float cover = 0.;
      vec2 on = vec2(0.);
      for (int k = 0; k < 9; k++) {
        vec2 q = home + vec2(k % 3 - 1, k / 3 - 1);
        vec2 seed = dabSeed(q + 91. * float(layer));
        vec2 d = p - (q + seed) * dab;
        vec2 at = vec2(dot(d, way), dot(d, athwart)) / dab;
        float order = dabSeed(q.yx + 17.).x;
        float wide = .34 + .12 * seed.x;
        // A dab with a blunt start and a dragged end.
        float edge = wide * sqrt(max(0., 1. - at.x * at.x / .9)) - abs(at.y);
        float a = smoothstep(0., max(.05, 1.2 * pitch / dab), edge);
        if (a <= 0.) continue;
        vec3 paint = cellColour((q + seed) * dab / size, slot);
        // A stroke stops at an edge of the drawing: it lies thin over a colour that is not its own.
        vec3 off = sqrt(paint) - sqrt(colour);
        a *= exp(-(layer == 0 ? 22. : 36.) * dot(off, off));
        float w = a * pow(order + .02, 14.);
        sum += w * paint;
        weights += w;
        cover = max(cover, a);
        on += w * vec2(at.x, at.y / wide) + w * seed;
      }
      if (weights > 0.) {
        on /= weights;
        float bristles = textureLod(carvingGrain, vec2(.11 * on.x, .43 * on.y), 0.).a - .5;
        colour = mix(colour, sum / weights * (1. + .34 * bristles), cover * seen * shown * oil * (layer == 0 ? .75 : .6));
      }
    }
    // The weave shows a little through thin paint, close to.
    float weave = 1. - smoothstep(.0008, .0026, pitch);
    colour *= 1. + oil * weave * .05 * sin(p.x * 3600.) * sin(p.y * 3600.);
    return colour;
  }
`;

function swap(source: string, from: string, to: string): string {
  if (!source.includes(from)) throw new Error(`brushwork: the artworks' shader (material.ts) no longer holds "${from.slice(0, 48)}".`);
  return source.replace(from, () => to);
}

/** A step's artwork material (./material.ts) with its sampled pictures laid in strokes. */
export function brushedArt(name: string, surfaces: readonly ArtSurface[]): MeshStandardMaterial {
  const material = artMaterial(name, surfaces);
  const base = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    base(shader, renderer);
    shader.vertexShader = swap(swap(shader.vertexShader, 'varying vec2 vArtUV;', 'varying vec2 vArtUV;\nflat varying vec2 vCanvasSize;'), 'vArtUV = vec2(position.x', `vCanvasSize = ${SIZE};\n  vArtUV = vec2(position.x`);
    shader.fragmentShader = swap(shader.fragmentShader, 'varying vec2 vArtUV;', `varying vec2 vArtUV;\nflat varying vec2 vCanvasSize;\n${strokes}`);
    shader.fragmentShader = swap(shader.fragmentShader, 'artColour = 1.65 * texture(artAtlas, artCell / vec2(textureSize(artAtlas, 0))).rgb;', 'artColour = 1.65 * brushed(vArtUV, vCanvasSize, vec2(vArtSlot, 0.), 1.);');
  };
  material.customProgramCacheKey = () => 'met-collection-brushed';
  return material;
}
/** An instance's own width and height, metres. */
const SIZE = 'vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz))';

/** Where a painting ends in its photograph, as two numbers: the cells left out on the left and, times 32, on the right; and so at the top and the bottom. */
function edgesOf(id: number): readonly [number, number] {
  const [left, top, right, bottom] = windowOf(id);
  return [left + 32 * right, top + 32 * bottom];
}

/** What an instance colour tells beside its slot in the atlas (galleries/material.ts `slotColour`), in 4096ths of a slot: under half of one, which reading the slot rounds off. */
const TOLD = 4096;
const PAINTED = 1024;
/** The columns of the galleries' atlas, as galleries/material.ts has them; read from there it would bring every sample along. */
const ATLAS_SIDE = 64;
/**
 * Adds to a painting's instance colour where it ends in its photograph, and whether it is painted, so that its strokes show. Prints, photographs and textiles
 * stay as their samples are.
 */
export function pictureMarks(colour: InstanceColour, { id, kind, medium }: PlaceholderEntry): InstanceColour {
  const [r, g, b] = colour;
  if (kind !== 'frame' || b !== 0) return colour;
  const [across, down] = edgesOf(id);
  const painted = /\b(?:oil|tempera|acrylic|fresco|encaustic|distemper)\b/i.test(medium) ? PAINTED : 0;
  return [r + across / TOLD / ATLAS_SIDE, g + (down + painted) / TOLD / ATLAS_SIDE, b];
}

/** The numbered galleries' canvas material (galleries/material.ts) with its pictures cut at their edges and drawn through the curve, and the large painted ones in strokes. */
export function brushedCanvas(material: MeshStandardMaterial): MeshStandardMaterial {
  const base = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    base(shader, renderer);
    shader.uniforms['carvingGrain'] = { value: grainTile() };
    shader.fragmentShader = swap(shader.fragmentShader, 'uniform highp sampler2D artAtlas;', `uniform highp sampler2D artAtlas;\nuniform sampler2D carvingGrain;\n${strokes}`);
    // A cell of 4.5 mm (a picture 0.6 m long) shows no stroke, one of 8.5 mm (1.1 m) all of them.
    shader.fragmentShader = swap(shader.fragmentShader, 'diffuseColor.rgb *= 1.65 * texture(artAtlas, (slot * side + cell) / vec2(textureSize(artAtlas, 0))).rgb;', `vec2 told = round((vColor.rg * ${ATLAS_SIDE.toFixed(1)} - slot) * ${TOLD.toFixed(1)});
      float painted = step(${PAINTED.toFixed(1)}, told.y);
      told.y -= ${PAINTED.toFixed(1)} * painted;
      shownCells = vec4(mod(told, 32.), side - floor(told / 32.));
      vec2 shown = shownCells.zw - shownCells.xy;
      float oil = painted * smoothstep(.0045, .0085, max(vWorkSize.x, vWorkSize.y) / side);
      diffuseColor.rgb *= 1.65 * brushed((shownCells.xy + cell / side * shown) / side, vWorkSize * side / shown, slot, oil);`);
  };
  material.customProgramCacheKey = () => `${key}-brushed`;
  return material;
}
