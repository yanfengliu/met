/**
 * The mirror glass of the wings of 1975 to 1990, "reflecting glass" in Heckscher's words (The Metropolitan Museum of Art: An Architectural History, p. 73): from the park a dark
 * wall that shows the trees, from the air the sky between white bars, from within clear. Evidence: docs/research/exterior.md section 7, the architects' aerial photograph.
 * One material does both, by the side of the pane one looks at: a pane seen from above, or an upright one seen from its front, is outside. There it is nearly
 * opaque and mirrors a third of what falls on it, as metal-coated panes do; from the other side it stays the clear glass its own colour and opacity say.
 * Fine bars are drawn, not built: a pane's uv is in metres along it and up it, with a hundred times its kind of bay added to v (`panes`), so that sheets with
 * bars of their own, whose v stays under fifty, have none drawn over them.
 */
import type { BufferGeometry, MeshPhysicalMaterial } from 'three';

import { MeshBuilder, polygonNormal } from '../lib/builder.js';
import { sheet, type V3 } from '../lib/index.js';
import { palette } from '../palette.js';
import { laid, vector } from './sheets.js';

/**
 * Bays of drawn bars, metres: their pitch along the pane and up it, and the bar's width; and the share of the coating's mirror that a kind of pane has, since the
 * court's ridges and its wall toward the park are plainer glass than its slopes. Read on the photograph (docs/research/exterior.md section 7).
 */
export const BAYS = {
  /** No bars. */
  bare: { bar: 1.4, cross: 1.4, wide: 0, mirror: 1 },
  /** The long west slope over the Engelhard Court. */
  slope: { bar: 0.57, cross: 1.42, wide: 0.05, mirror: 1 },
  /** The American Wing's own west slope, and the strips that turn round its corners, barred across only. */
  west: { bar: 0.93, cross: 1.03, wide: 0.06, mirror: 1 },
  rungs: { bar: 40, cross: 0.86, wide: 0.05, mirror: 0.7 },
  /** The Engelhard Court's ridges, with two bars along each face, and their hipped ends. */
  ridge: { bar: 1.45, cross: 1.08, wide: 0.025, mirror: 0.22 },
  hip: { bar: 0.55, cross: 0.8, wide: 0.06, mirror: 0.5 },
  /** Square panes, between the wing and the Sackler's tower. */
  square: { bar: 1, cross: 1, wide: 0.06, mirror: 0.7 },
  /** The Engelhard Court's west wall, whose bars are built. */
  curtain: { bar: 0.7, cross: 1.53, wide: 0, mirror: 0.18 },
} as const;
export type Bay = keyof typeof BAYS;
const KINDS = Object.keys(BAYS) as Bay[];

export interface Pane {
  readonly bay: Bay;
  /** Counter-clockwise from outside, on one plane. */
  readonly corners: readonly V3[];
}

/** Panes as one sheet of glass, each laid out in whole bays. */
export function panes(list: readonly Pane[]): BufferGeometry {
  const b = new MeshBuilder();
  for (const { bay, corners } of list) {
    const points = corners.map(vector);
    const n = polygonNormal(points);
    const at = laid(points, n, BAYS[bay]);
    const first = points.map((p, i) => b.vertexAt(p, n, at[i]?.[0] ?? 0, (at[i]?.[1] ?? 0) + 100 * KINDS.indexOf(bay)));
    for (let k = 1; k + 1 < first.length; k += 1) b.triangle(first[0] ?? 0, first[k] ?? 0, first[k + 1] ?? 0);
  }
  return sheet(b.build());
}

const helpers = /* glsl */ `
  varying vec2 vPane;
  const vec4 paneBay[${String(KINDS.length)}] = vec4[](${KINDS.map((k) => `vec4(${BAYS[k].bar.toFixed(3)}, ${BAYS[k].cross.toFixed(3)}, ${(BAYS[k].wide / 2).toFixed(4)}, ${BAYS[k].mirror.toFixed(2)})`).join(', ')});
  float paneHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  /** How much of a pixel a bar covers whose edge lies \`half_\` from its middle, \`off\` metres away, a pixel being \`wide\` metres. */
  float paneLine(float off, float half_, float wide) {
    return clamp((half_ + .5 * wide - abs(off)) / wide, 0., min(1., 2. * half_ / wide));
  }
`;

const numbers = (v: readonly number[]): string => v.map((n) => n.toFixed(4)).join(', ');

/** Makes a glass mirror the sky from outside. `mirror`: the share it sends back, per colour; `cover`: how much it hides of what is behind it. */
export function reflecting(material: MeshPhysicalMaterial, { mirror = [0.28, 0.46, 0.46], body = [0.02, 0.03, 0.036], cover = 0.88 }: { readonly mirror?: V3; readonly body?: V3; readonly cover?: number } = {}): MeshPhysicalMaterial {
  material.forceSinglePass = true;
  const key = `met-reflecting-${numbers([...mirror, ...body, cover])}`;
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec2 vPane;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPane = uv;')}`;
    shader.fragmentShader = helpers + shader.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      int paneKind = int(floor(vPane.y * .01 + .5));
      vec4 paneIn = paneBay[clamp(paneKind, 0, ${String(KINDS.length - 1)})];
      vec2 paneAt = vec2(vPane.x, vPane.y - 100. * float(paneKind)) / paneIn.xy;
      vec3 paneSide = transformNormalByInverseViewMatrix(normal, viewMatrix);
      bool paneOut = paneSide.y > .1 || (paneSide.y > -.1 && gl_FrontFacing);
      float paneBar = 0.;
      if (paneKind > 0) {
        vec2 wide = max(fwidth(vPane), vec2(1e-4)), off = (fract(paneAt + .5) - .5) * paneIn.xy;
        paneBar = max(paneLine(off.x, paneIn.z, wide.x), paneLine(off.y, paneIn.z, wide.y));
        // No two panes lie quite in one plane: each shows a slightly different piece of sky.
        vec2 lean = vec2(paneHash(floor(paneAt) + 3.), paneHash(floor(paneAt) + 71.)) - .5;
        normal = normalize(normal + mat3(viewMatrix) * vec3(lean.x, 0., lean.y) * .022 * paneIn.w * (1. - paneBar));
      }`)
      .replace('#include <lights_physical_fragment>', `
      if (paneOut) diffuseColor = vec4(${numbers(body)}, ${cover.toFixed(3)});
      diffuseColor = mix(diffuseColor, vec4(.6, .65, .67, 1.), paneBar);
      roughnessFactor = mix(roughnessFactor, .5, paneBar);
      #include <lights_physical_fragment>
      if (paneOut) {
        material.specularColor = mix(vec3(${numbers(mirror)}) * paneIn.w, vec3(.04), paneBar);
        material.specularColorBlended = material.specularColor;
      }`);
  };
  return material;
}

/** Mirror glass over the older wings' courts, which were roofed or roofed anew in the same years. */
export const skyGlass = (() => {
  const material = palette.glass.clone();
  material.name = 'sky-glass';
  return reflecting(material);
})();
