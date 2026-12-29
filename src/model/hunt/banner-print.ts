/**
 * The printed cloth of the three banners on the front (exterior-images.md #1, Schneider 2019): a red one lettered THE MET over the doors, and one painting on
 * each side arch. The paintings are the repository's own colour studies of two public-domain works on view (src/model/galleries/studies.ts), enlarged about
 * eight times. The lettering is ./banner-type.ts, the creases ./banner-folds.ts; both bend the print.
 * Evidence: Epicgenius 2023 (frame 45, at full size) for the pale tape round every edge and for the cloth itself: a thin open weave, sewn of
 * two widths, through which the stone and the dark windows behind it show faintly, and a pale band below its head.
 */
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, SRGBColorSpace } from 'three';

import { grainTile } from '../finish-grain.js';
import { SAMPLE_SIDE, writeSamples } from '../galleries/samples-decode.js';
import { STUDIES } from '../galleries/studies.js';
import { textureUniform } from '../texture-uniform.js';
import { foldsGlsl, foldUniform } from './banner-folds.js';
import { BLOCKS, TYPE, typeTexture } from './banner-type.js';
import { CENTRE_CLOTH, EYELET, PRINTS, SIDE_CLOTH } from './banner-works.js';

export { CENTRE_CLOTH, EYELET, PRINTS, SIDE_CLOTH } from './banner-works.js';

const SIDE = SAMPLE_SIDE * 3;

/** Both studies, a layer each. Alpha holds how sharply the tone changes round a texel: the shader narrows each edge with it (`printed`). */
function artTexture(): DataArrayTexture {
  const stride = SIDE * SIDE * 4;
  const data = new Uint8Array(stride * PRINTS.length);
  const tone = new Float32Array(SIDE * SIDE);
  PRINTS.forEach(({ id }, layer) => {
    const study = STUDIES.find(([known]) => known === id);
    if (study === undefined) throw new Error(`No colour study of object ${String(id)} for its banner.`);
    const view = new DataView(data.buffer, layer * stride, stride);
    study[3].forEach((packed, i) => { writeSamples(packed, view, SIDE, i % 3, Math.floor(i / 3)); });
    const texels = data.subarray(layer * stride, (layer + 1) * stride);
    for (let k = 0; k < tone.length; k++) tone[k] = 0.3 * (texels[4 * k] ?? 0) + 0.59 * (texels[4 * k + 1] ?? 0) + 0.11 * (texels[4 * k + 2] ?? 0);
    for (let y = 0; y < SIDE; y++) {
      const up = Math.max(0, y - 1) * SIDE, here = y * SIDE, down = Math.min(SIDE - 1, y + 1) * SIDE;
      for (let x = 0; x < SIDE; x++) {
        const l = Math.max(0, x - 1), r = Math.min(SIDE - 1, x + 1);
        const a = tone[up + l] ?? 0, b = tone[up + x] ?? 0, c = tone[up + r] ?? 0;
        const d = tone[here + l] ?? 0, e = tone[here + r] ?? 0;
        const f = tone[down + l] ?? 0, g = tone[down + x] ?? 0, h = tone[down + r] ?? 0;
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

const n = (x: number): string => x.toFixed(4);
const vec4 = (v: readonly number[]): string => `vec4(${v.map(n).join(', ')})`;
const vec2 = (v: readonly number[]): string => `vec2(${v.map(n).join(', ')})`;
const { w: CW, h: CH } = CENTRE_CLOTH;
const { w: SW, h: SH } = SIDE_CLOTH;

/** The uv of banners.ts: u runs 0..1 across cloth k from 2k, v 0..1 up it, and 2 more on the back, where the ink shows through reversed. */
const read = /* glsl */ `
  int which = int(floor(vCloth.x * .5 + .25));
  bool back = vCloth.y > 1.5;
  vec2 cloth = which == 0 ? vec2(${n(CW)}, ${n(CH)}) : vec2(${n(SW)}, ${n(SH)});
  vec2 m = vec2(vCloth.x - 2. * float(which), back ? vCloth.y - 2. : vCloth.y) * cloth;
  vec2 mx = dFdx(vCloth) * cloth, my = dFdy(vCloth) * cloth;
  float grainSize = max(length(mx), length(my));
`;

const colour = /* glsl */ `
  // What is printed on a fold's back stands nearer the eye than the cloth's plane, so the fold bends it.
  vec3 toEye = inverseTransformDirection(normalize(vViewPosition), viewMatrix);
  // On the narrow red folds a grazing ray can cross a stroke twice. Limit its shift to the height of the fold.
  float incidence = which == 0 ? 1. : max(.25, toEye.z);
  vec2 p = m + (back ? 0. : 1.) * lift * toEye.xy / incidence;
  vec3 dye = vec3(.35, .008, .009);
  if (which > 0) {
    vec4 crop = which == 1 ? ${vec4(PRINTS[0].crop)} : ${vec4(PRINTS[1].crop)};
    vec2 scale = crop.zw / cloth * vec2(${n(SIDE)}, -${n(SIDE)});
    vec2 t = (crop.xy + vec2(0., crop.w)) * ${n(SIDE)} + p * scale;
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
    // The stone behind shows through the weave a little and the windows between its columns do not (arches.ts, OPENINGS): 0.12 to 0.37 m under the head the light also falls behind it.
    float off = abs(m.x - ${n(SW / 2)});
    float window = (1. - smoothstep(.8, 1., off) + smoothstep(1.4, 1.6, off) * (1. - smoothstep(3.2, 3.4, off))) * (1. - smoothstep(3.5, 3.72, m.y));
    float under = cloth.y - m.y;
    dye = mix(dye, vec3(.42, .39, .33), .03 * (1. - window) + .08 * smoothstep(.1, .13, under) * (1. - smoothstep(.35, .39, under)));
  }
  const vec4 blocks[5] = vec4[5](${BLOCKS.map((b) => vec4([b.x, b.y, b.w, b.h])).join(', ')});
  const vec2 places[5] = vec2[5](${BLOCKS.map((b) => vec2(b.at)).join(', ')});
  bool low = which > 0 && m.y < 1.;
  int set = low ? which + 2 : which;
  vec2 q = p - blocks[set].xy;
  vec2 sheet = vec2(1., -1.) * ${n(TYPE.perMetre)} / vec2(${n(TYPE.width)}, ${n(TYPE.height)});
  vec2 within = step(vec2(0.), q) * step(q, blocks[set].zw);
  float ink = within.x * within.y * textureGrad(bannerType, places[set] / vec2(${n(TYPE.width)}, ${n(TYPE.height)}) + vec2(q.x, q.y - blocks[set].w) * sheet, mx * sheet, my * sheet).r;
  // Dark on the pale sky, yellow for the other's last lines, white elsewhere.
  vec3 tint = which == 1 && !low ? vec3(.012, .026, .075) : which == 2 && m.y < 1.87 ? vec3(.74, .55, .15) : vec3(.8, .78, .74);
  dye = mix(dye, tint, ink);
  // A tape round every edge, pale on the paintings, two thicknesses inside a line of stitching, the seam of its two widths, and a brass eyelet at every cord.
  vec2 rim = min(m, cloth - m);
  float hem = min(rim.x, rim.y), soft = max(grainSize * .7, .0008);
  float lap = 1. - smoothstep(.055 - soft, .055 + soft, hem);
  float stitch = (1. - smoothstep(.0025, .0025 + soft, abs(hem - .052))) * min(1., .004 / soft);
  float tape = (1. - smoothstep(.028 - soft, .028 + soft, min(rim.x, m.y))) * min(1., .028 / soft);
  float seam = (1. - smoothstep(.006, .006 + soft, abs(m.x - ${n(0.487 * SW)}))) * min(1., .008 / soft) * float(which > 0);
  dye *= 1. - .05 * lap - .25 * stitch;
  dye = mix(dye, vec3(.56, .51, .44), (which == 0 ? .1 : .4) * tape + .22 * seam);
  float pitch = which == 0 ? ${n(EYELET.centre)} : ${n(EYELET.side)};
  // The last eyelets sit just inside the corners.
  float up = clamp(floor(m.y / pitch + .5) * pitch, ${n(EYELET.inset)}, cloth.y - ${n(EYELET.inset)});
  float hole = length(vec2(rim.x - ${n(EYELET.inset)}, m.y - up));
  float ring = 1. - smoothstep(.017 - soft, .017 + soft, hole);
  dye = mix(dye, vec3(.33, .27, .16), ring * min(1., .02 / soft));
  dye *= 1. - .85 * (1. - smoothstep(.008 - soft, .008 + soft, hole)) * min(1., .01 / soft);
  vec4 thread = texture(finishGrain, m * vec2(1.9, 2.3));
  dye *= 1. + .05 * (texture(finishGrain, m * .19).r - .5) + .09 * (thread.b - .5) * (1. - smoothstep(.004, .02, grainSize));
  // The back carries the same ink faintly, soaked through a white cloth.
  if (back) dye = mix(vec3(.62, .61, .58), dye, .42);
  diffuseColor.rgb = dye;
`;

/** The folds' slope and finer puckers, strongest along the laced edges, on top of the billow's own normal. */
const crease = /* glsl */ `
  slope += loose * vec2(.05, .12) * (.4 + 1.2 * exp(-3.2 * rim.x));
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
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + read + foldsGlsl + colour)
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + matt)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + through)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + crease);
};
