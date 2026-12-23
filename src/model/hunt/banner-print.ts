/**
 * The printed cloth of the three banners on the front (exterior-images.md #1, Schneider 2019): a red one lettered THE MET over the doors, and one painting on
 * each side arch. The paintings are the repository's own colour studies of two public-domain works on view (src/model/galleries/studies.ts), enlarged about
 * eight times. The design of the lettering is this model's: plain type, not the museum's logo.
 */
import { CanvasTexture, DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RedFormat, SRGBColorSpace, Vector4 } from 'three';

import { grainTile } from '../finish-grain.js';
import { SAMPLE_SIDE, writeSamples } from '../galleries/samples-decode.js';
import { STUDIES } from '../galleries/studies.js';
import { textureUniform } from '../texture-uniform.js';

/** Cloth sizes in metres, measured in Schneider 2019: from 0.6 m over the railing to the sill's moulding, and from the doors' cornice to the same. */
export const SIDE_CLOTH = { w: 7.89, h: 7.13 } as const;
export const CENTRE_CLOTH = { w: 7.8, h: 1.92 } as const;

/** The two paintings, south arch then north. `crop` is the part shown, as fractions of the work from its top left, in the cloth's own proportions. */
export const PRINTS = [
  { id: 436535, title: ['Wheat Field with', 'Cypresses'], maker: 'Vincent van Gogh', crop: [0.124, 0.012, 0.862, 0.975] },
  { id: 437881, title: ['Young Woman with', 'a Water Pitcher'], maker: 'Johannes Vermeer', crop: [0.012, 0.122, 0.97, 0.779] },
] as const;
const MUSEUM = 'The Metropolitan Museum of Art';

const SIDE = SAMPLE_SIDE * 3;

/** Both studies, a layer each. Alpha holds how sharply the tone changes round a texel: the shader narrows each edge with it (`printed`). */
function artTexture(): DataArrayTexture {
  const stride = SIDE * SIDE * 4;
  const data = new Uint8Array(stride * PRINTS.length);
  const tone = new Float32Array(SIDE * SIDE);
  PRINTS.forEach(({ id }, layer) => {
    const study = STUDIES.find(([known]) => known === id);
    if (study === undefined) throw new Error(`No colour study of object ${String(id)} for its banner.`);
    study[3].forEach((packed, i) => { writeSamples(packed, new DataView(data.buffer, layer * stride, stride), SIDE, i % 3, Math.floor(i / 3)); });
    const texels = data.subarray(layer * stride, (layer + 1) * stride);
    for (let k = 0; k < tone.length; k++) tone[k] = 0.3 * (texels[4 * k] ?? 0) + 0.59 * (texels[4 * k + 1] ?? 0) + 0.11 * (texels[4 * k + 2] ?? 0);
    for (let y = 0; y < SIDE; y++) {
      const up = Math.max(0, y - 1) * SIDE, here = y * SIDE, down = Math.min(SIDE - 1, y + 1) * SIDE;
      for (let x = 0; x < SIDE; x++) {
        const l = Math.max(0, x - 1), r = Math.min(SIDE - 1, x + 1);
        const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0] = [tone[up + l], tone[up + x], tone[up + r], tone[here + l], tone[here + r], tone[down + l], tone[down + x], tone[down + r]];
        const gx = c + 2 * e + h - a - 2 * d - f, gy = f + 2 * g + h - a - 2 * b - c;
        texels[4 * (here + x) + 3] = Math.min(255, 0.36 * Math.sqrt(gx * gx + gy * gy));
      }
    }
  });
  const art = new DataArrayTexture(data, SIDE, SIDE, PRINTS.length);
  art.colorSpace = SRGBColorSpace;
  art.magFilter = LinearFilter;
  art.minFilter = LinearMipmapLinearFilter;
  art.generateMipmaps = true;
  art.anisotropy = 8;
  art.needsUpdate = true;
  return art;
}

/** The lettering, drawn once in white on black at 3.9 mm a texel, about one screen pixel from four metres. */
const TYPE = { perMetre: 256, width: 1920, height: 1280 } as const;
/** Each cloth's block of type: its place in the drawing in pixels, and the block's lower left corner on the cloth and its size, in metres. */
const BLOCKS = [
  { at: [8, 8], x: CENTRE_CLOTH.w / 2 - 1.02, y: CENTRE_CLOTH.h / 2 - 0.71, w: 2.04, h: 1.42 },
  { at: [544, 8], x: 0.4, y: 0.34, w: 5.3, h: 2.43 },
  { at: [544, 640], x: 0.4, y: 0.34, w: 5.3, h: 2.43 },
] as const;

function typeTexture(): CanvasTexture {
  const sheet = document.createElement('canvas');
  sheet.width = TYPE.width;
  sheet.height = TYPE.height;
  const pen = sheet.getContext('2d', { willReadFrequently: true });
  if (!pen) throw new Error('No 2D canvas to letter the banners on.');
  pen.fillStyle = 'black';
  pen.fillRect(0, 0, sheet.width, sheet.height);
  pen.fillStyle = 'white';
  const m = TYPE.perMetre;
  // Two lines of three capitals, set close and to one width.
  const [left, top] = BLOCKS[0].at;
  const size = 0.83 * m;
  pen.font = `${String(size)}px Georgia, "Times New Roman", serif`;
  [['T', 'H', 'E'], ['M', 'E', 'T']].forEach((line, k) => {
    const widths = line.map((letter) => pen.measureText(letter).width);
    const gap = (1.84 * m - widths.reduce((a, b) => a + b, 0)) / (line.length - 1);
    let x = left + 0.1 * m;
    line.forEach((letter, i) => {
      pen.fillText(letter, x, top + (0.62 + 0.72 * k) * m);
      x += (widths[i] ?? 0) + gap;
    });
  });
  PRINTS.forEach(({ title, maker }, k) => {
    const [x, y] = BLOCKS[k === 0 ? 1 : 2].at;
    pen.font = `600 ${String(0.555 * m)}px "Helvetica Neue", Arial, sans-serif`;
    title.forEach((line, i) => { pen.fillText(line, x, y + (0.5 + 0.66 * i) * m); });
    pen.font = `${String(0.29 * m)}px "Helvetica Neue", Arial, sans-serif`;
    pen.fillText(maker, x + 0.02 * m, y + 1.62 * m);
    pen.fillText(MUSEUM, x + 0.02 * m, y + 2.3 * m);
  });
  const type = new CanvasTexture(sheet);
  type.format = RedFormat;
  type.flipY = false;
  type.minFilter = LinearMipmapLinearFilter;
  type.anisotropy = 8;
  return type;
}

/**
 * Tension folds as ridges on the cloth, in metres from its lower left corner: [x, y] where the fold starts, its direction in degrees and its reach, how it
 * bends (1/m), its half-width there and how much it widens each metre, and its height. A fold that does not widen is a slack one, hung from both sides
 * about its middle. Placed by eye after the streaks on the three cloths in Schneider 2019, which fan from the corners.
 */
type Fold = readonly [x: number, y: number, degrees: number, reach: number, bend: number, half: number, widen: number, height: number];
const FOLDS = 13;
const { w: SW, h: SH } = SIDE_CLOTH;
const { w: CW, h: CH } = CENTRE_CLOTH;
const folds: readonly (readonly Fold[])[] = [
  [
    [0, CH, -6, 4.6, 0.012, 0.035, 0.036, 0.019], [0, CH, -13, 3.3, 0.022, 0.03, 0.04, 0.02], [0, CH, -24, 1.9, 0.05, 0.03, 0.05, 0.016],
    [CW, CH, 184, 5.2, -0.01, 0.035, 0.034, 0.02], [CW, CH, 192, 3.9, -0.02, 0.03, 0.04, 0.022], [CW, CH, 205, 2.1, -0.05, 0.03, 0.05, 0.016],
    [0, 0, 5, 4.2, -0.008, 0.035, 0.034, 0.015], [0, 0, 14, 2.5, -0.02, 0.03, 0.045, 0.014],
    [CW, 0, 176, 4.6, 0.01, 0.035, 0.034, 0.016], [CW, 0, 165, 2.6, 0.03, 0.03, 0.045, 0.014],
    [CW * 0.47, CH * 0.62, 3, 2.7, 0.02, 0.085, 0, 0.012], [CW * 0.56, CH * 0.36, -2, 3.2, 0.016, 0.1, 0, 0.012], [CW * 0.42, CH * 0.17, 1, 2.2, 0.01, 0.07, 0, 0.007],
  ],
  [
    [0, SH, -7, 5.6, 0.018, 0.04, 0.045, 0.038], [0, SH, -17, 4.4, 0.03, 0.04, 0.05, 0.038], [0, SH, -33, 3.2, 0.05, 0.04, 0.06, 0.030], [0, SH, -58, 2.6, 0.05, 0.04, 0.06, 0.019],
    [SW, SH, 185, 5.2, -0.016, 0.04, 0.045, 0.036], [SW, SH, 199, 4.1, -0.034, 0.04, 0.05, 0.035], [SW, SH, 219, 2.9, -0.05, 0.04, 0.06, 0.026],
    [0, 0, 9, 3.6, -0.02, 0.04, 0.05, 0.019], [SW, 0, 168, 3.9, 0.02, 0.04, 0.05, 0.020],
    [SW * 0.48, SH * 0.83, 2, 3.2, 0.036, 0.15, 0, 0.023], [SW * 0.55, SH * 0.66, -1, 3.6, 0.034, 0.21, 0, 0.024], [SW * 0.45, SH * 0.46, 1, 3.4, 0.026, 0.25, 0, 0.020], [SW * 0.52, SH * 0.24, 0, 3, 0.018, 0.24, 0, 0.015],
  ],
  [
    [0, SH, -5, 4.9, 0.015, 0.04, 0.045, 0.035], [0, SH, -21, 3.9, 0.036, 0.04, 0.05, 0.034], [0, SH, -41, 2.8, 0.06, 0.04, 0.06, 0.024],
    [SW, SH, 188, 5.9, -0.02, 0.04, 0.045, 0.041], [SW, SH, 200, 4.7, -0.034, 0.04, 0.052, 0.041], [SW, SH, 214, 3.4, -0.05, 0.04, 0.06, 0.032], [SW, SH, 236, 2.5, -0.05, 0.04, 0.06, 0.019],
    [0, 0, 12, 3.8, -0.026, 0.04, 0.05, 0.020], [SW, 0, 171, 3.4, 0.02, 0.04, 0.05, 0.019],
    [SW * 0.53, SH * 0.8, -2, 3.4, 0.036, 0.17, 0, 0.024], [SW * 0.44, SH * 0.6, 1, 3.5, 0.032, 0.22, 0, 0.023], [SW * 0.54, SH * 0.4, -1, 3.2, 0.024, 0.25, 0, 0.019], [SW * 0.47, SH * 0.2, 1, 2.8, 0.016, 0.22, 0, 0.014],
  ],
];
const foldUniform = folds.flatMap((cloth) => {
  if (cloth.length !== FOLDS) throw new Error(`A banner has ${String(cloth.length)} folds; the shader reads ${String(FOLDS)} from each.`);
  return cloth.flatMap(([x, y, degrees, reach, bend, half, widen, height]) => {
    const a = (degrees * Math.PI) / 180;
    return [new Vector4(x, y, reach * Math.cos(a), reach * Math.sin(a)), new Vector4(bend, half, widen, height)];
  });
});

const n = (x: number): string => x.toFixed(4);
const vec4 = (v: readonly number[]): string => `vec4(${v.map(n).join(', ')})`;

/** Spacing of the eyelets up each side edge, metres; banners.ts laces the cloth through them. */
export const EYELET = { centre: CENTRE_CLOTH.h / 6, side: SIDE_CLOTH.h / 14, inset: 0.03 } as const;

/** The uv of banners.ts: u runs 0..1 across cloth k from 2k, v 0..1 up it, and 2 more on the back, where the ink shows through reversed. */
const read = /* glsl */ `
  int which = int(floor(vCloth.x * .5 + .25));
  bool back = vCloth.y > 1.5;
  vec2 cloth = which == 0 ? vec2(${n(CW)}, ${n(CH)}) : vec2(${n(SW)}, ${n(SH)});
  vec2 m = vec2(vCloth.x - 2. * float(which), back ? vCloth.y - 2. : vCloth.y) * cloth;
  vec2 mx = dFdx(vCloth) * cloth, my = dFdy(vCloth) * cloth;
  float grainSize = max(length(mx), length(my));
  // The printed face folds back round the bars at the head and foot (banners.ts, POCKET), so the back of those pockets is print too.
  back = back && min(m.y, cloth.y - m.y) > .062;
`;

const colour = /* glsl */ `
  vec3 dye = vec3(.33, .005, .009);
  if (which > 0) {
    vec4 crop = which == 1 ? ${vec4(PRINTS[0].crop)} : ${vec4(PRINTS[1].crop)};
    vec2 scale = crop.zw / cloth * vec2(${n(SIDE)}, -${n(SIDE)});
    vec2 t = (crop.xy + vec2(0., crop.w)) * ${n(SIDE)} + m * scale;
    float layer = float(which - 1);
    float side = 1. / ${n(SIDE)};
    // Past one texel a pixel, move each sample off the nearest edge: the edge narrows and the print stays crisp from the landing.
    float enlarged = 1. - smoothstep(.4, 1.15, grainSize * abs(scale.x));
    if (enlarged > 0.) {
      vec2 k = vec2(1.05, 0.) * side, at = t * side;
      vec2 rise = vec2(
        textureLod(bannerArt, vec3(at + k.xy, layer), 0.).a - textureLod(bannerArt, vec3(at - k.xy, layer), 0.).a,
        textureLod(bannerArt, vec3(at + k.yx, layer), 0.).a - textureLod(bannerArt, vec3(at - k.yx, layer), 0.).a);
      float steep = length(rise);
      t -= rise / max(steep, .0001) * min(steep * 5.2, 1.05) * enlarged;
    }
    dye = textureGrad(bannerArt, vec3(t * side, layer), mx * scale * side, my * scale * side).rgb * .88;
  }
  vec4 area = which == 0 ? ${vec4([BLOCKS[0].x, BLOCKS[0].y, BLOCKS[0].w, BLOCKS[0].h])} : ${vec4([BLOCKS[1].x, BLOCKS[1].y, BLOCKS[1].w, BLOCKS[1].h])};
  vec2 origin = which == 0 ? vec2(${BLOCKS[0].at.map(n).join(', ')}) : which == 1 ? vec2(${BLOCKS[1].at.map(n).join(', ')}) : vec2(${BLOCKS[2].at.map(n).join(', ')});
  vec2 q = m - area.xy;
  vec2 sheet = vec2(1., -1.) * ${n(TYPE.perMetre)} / vec2(${n(TYPE.width)}, ${n(TYPE.height)});
  vec2 within = step(vec2(0.), q) * step(q, area.zw);
  float ink = within.x * within.y * textureGrad(bannerType, origin / vec2(${n(TYPE.width)}, ${n(TYPE.height)}) + vec2(q.x, q.y - area.w) * sheet, mx * sheet, my * sheet).r;
  dye = mix(dye, vec3(.83, .82, .79), ink);
  // The turned hem: two thicknesses inside a line of stitching, a bound edge up each side, and a brass eyelet every lacing.
  vec2 rim = min(m, cloth - m);
  float hem = min(rim.x, rim.y), soft = max(grainSize * .7, .0008);
  float lap = 1. - smoothstep(.055 - soft, .055 + soft, hem);
  float stitch = (1. - smoothstep(.0025, .0025 + soft, abs(hem - .052))) * min(1., .004 / soft);
  float bound = (1. - smoothstep(.013 - soft, .013 + soft, rim.x)) * min(1., .013 / soft);
  float seam = (1. - smoothstep(.004, .004 + soft, abs(m.x - ${n(4.92)}))) * min(1., .006 / soft) * float(which > 0);
  dye *= 1. - .07 * lap - .3 * stitch - .16 * seam;
  dye = mix(dye, vec3(.55, .53, .49), .7 * bound);
  float pitch = which == 0 ? ${n(EYELET.centre)} : ${n(EYELET.side)};
  float hole = length(vec2(rim.x - ${n(EYELET.inset)}, (fract(m.y / pitch) - .5) * pitch));
  float ring = 1. - smoothstep(.019 - soft, .019 + soft, hole);
  dye = mix(dye, vec3(.33, .27, .16), ring * min(1., .02 / soft));
  dye *= 1. - .85 * (1. - smoothstep(.009 - soft, .009 + soft, hole)) * min(1., .01 / soft);
  vec4 thread = texture(finishGrain, m * vec2(1.9, 2.3));
  dye *= 1. + .05 * (texture(finishGrain, m * .19).r - .5) + .09 * (thread.b - .5) * (1. - smoothstep(.004, .02, grainSize));
  // The back carries the same ink faintly, soaked through a white cloth.
  if (back) dye = mix(vec3(.62, .61, .58), dye, .42);
  diffuseColor.rgb = dye;
`;

/** Slopes of the folds, added to the billow's own normal. The cloth hangs in a plane of constant z, so x and y are the world's. */
const crease = /* glsl */ `
  vec2 slope = vec2(0.);
  for (int i = 0; i < ${String(FOLDS)}; i++) {
    int f = 2 * (which * ${String(FOLDS)} + i);
    vec4 a = bannerFolds[f], b = bannerFolds[f + 1];
    float reach = length(a.zw);
    vec2 along = a.zw / reach, off = vec2(-along.y, along.x), q = m - a.xy;
    float r = dot(q, along), d = dot(q, off) - b.x * r * r;
    float wide = b.y + b.z * abs(r), u = d / wide;
    float swell = 1. - smoothstep(.42 * reach, reach, abs(r));
    if (b.z > 0.) swell *= smoothstep(0., .17 * reach, r);
    swell *= 1. - smoothstep(.4, 1.3, grainSize / wide);
    slope -= (off - 2. * b.x * r * along) * 2. * u / wide * b.w * swell * exp(-u * u);
  }
  // Finer puckers, strongest along the laced edges.
  vec2 slack = texture(finishGrain, m * vec2(.11, .31)).rb - .5;
  slope += slack * vec2(.05, .13) * (.45 + 1.1 * exp(-3.2 * rim.x));
  slope *= 1. - .8 * lap;
  normal = normalize(normal + (back ? 1. : -1.) * mat3(viewMatrix) * vec3(slope, 0.));
`;

/** An open weave of matt thread mirrors a third of what a smooth face would, so the dyes keep their depth in the sun. */
const matt = /* glsl */ `
  material.specularColor *= .33;
  material.specularColorBlended *= .33;
`;

/** Seen from behind, the cloth glows with an eighth of the sun that falls on its face, through the dye. */
const through = /* glsl */ `
  #if NUM_DIR_LIGHTS > 0
    if (back) reflectedLight.directDiffuse += .12 * RECIPROCAL_PI * dye * directionalLights[0].color * max(0., dot(-normal, directionalLights[0].direction));
  #endif
`;

/** Its colour is the three prints' mean, for whatever cannot read them (the traced light, src/viewer/light); the shader lays the dyes in its place. */
export const bannerCloth = new MeshStandardMaterial({ name: 'huntBannerCloth', color: '#998d80', roughness: 0.72, metalness: 0 });
const art = textureUniform(bannerCloth, artTexture);
const type = textureUniform(bannerCloth, typeTexture);
bannerCloth.customProgramCacheKey = () => 'met-banner-cloth';
bannerCloth.onBeforeCompile = (shader) => {
  shader.uniforms['bannerArt'] = art;
  shader.uniforms['bannerType'] = type;
  shader.uniforms['bannerFolds'] = { value: foldUniform };
  shader.uniforms['finishGrain'] = { value: grainTile() };
  shader.vertexShader = 'varying vec2 vCloth;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = uv;');
  shader.fragmentShader = `varying vec2 vCloth;\nuniform highp sampler2DArray bannerArt;\nuniform sampler2D bannerType, finishGrain;\nuniform vec4 bannerFolds[${String(foldUniform.length)}];\n` + shader.fragmentShader
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + read + colour)
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + matt)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + through)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + crease);
};
