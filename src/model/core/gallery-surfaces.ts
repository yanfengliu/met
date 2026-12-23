/**
 * The European Paintings galleries' laylights, renewed in 2023: diffusing panes about 0.6 m square in thin white bars, with a deeper track in place of every
 * fourth bar along the room (interior-images.md #143, #144 and #145). The bars are drawn in the pane's own shader, as fins of their real depth seen from the eye:
 * they hide more of the glass the lower one looks along it, and they stay sharp at every distance where bars a few pixels wide would shimmer.
 */
import type { MeshStandardMaterial } from 'three';

import { laylight } from '../palette.js';

/** The panes' size, and the bars' and the tracks' half width and depth under the glass, metres (E, from #143 and #144). */
const PANE = 0.61;
const BAR = { half: 0.0125, depth: 0.022 } as const;
const TRACK = { half: 0.024, depth: 0.05, every: 4 } as const;
/** The glass lies this far over the ceiling's level, on its frame (gallery-trim.ts). */
export const LAYLIGHT_LIFT = 0.045;

/** The laylights' material: the palette's laylight behind its bars. One pane stretched over each opening, its x and z along the walls. */
export function barredLaylight(name: string): MeshStandardMaterial {
  const material = laylight(name);
  // Lamps over the glass warm the day: the white cove over #42's deep blue walls reads neutral, as it would not under the sky's light alone (an estimate).
  material.emissive.set('#f1ede3');
  material.customProgramCacheKey = () => 'met-gallery-laylight';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 vPane;\nflat varying vec2 vPaneSize;\nflat varying vec3 vPaneAt;\n${shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
  #ifdef USE_INSTANCING
    mat4 paneFrame = modelMatrix * instanceMatrix;
  #else
    mat4 paneFrame = modelMatrix;
  #endif
  vPaneSize = vec2(length(paneFrame[0].xyz), length(paneFrame[2].xyz));
  vPaneAt = paneFrame[3].xyz;
  vPane = (paneFrame * vec4(position, 1.)).xyz;`,
    )}`;
    shader.fragmentShader = `varying vec3 vPane;\nflat varying vec2 vPaneSize;\nflat varying vec3 vPaneAt;\n${BARS}\n${shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
  {
    // The fins' sides take the glass's light and give back about half of it; their undersides have the room's light alone.
    vec2 bars = paneBars();
    totalEmissiveRadiance *= 1. - bars.x + .5 * bars.y;
  }`,
    )}`;
  };
  return material;
}

/** How much of the pixel the bars cover, and how much of that is their sides. */
const BARS = /* glsl */ `
// The share of [x - f/2, x + f/2] that bands of width w, one every s from 0, cover.
float paneBands(float x, float s, float w, float f) {
  w = min(w, s);
  float a = x - .5 * f, b = x + .5 * f;
  float ia = floor(a / s) * w + min(a - floor(a / s) * s, w);
  float ib = floor(b / s) * w + min(b - floor(b / s) * s, w);
  return clamp((ib - ia) / f, 0., 1.);
}
vec2 paneBars() {
  vec2 count = max(vec2(2.), floor(vPaneSize / ${PANE.toFixed(3)} + .5));
  vec2 pitch = vPaneSize / count;
  vec3 ray = vPane - cameraPosition;
  vec2 slope = ray.xz / max(abs(ray.y), .02);
  vec2 at = vPane.xz - vPaneAt.xz + .5 * vPaneSize;
  vec2 foot = max(fwidth(at), vec2(1e-4));
  float open = 1., clear = 1.;
  for (int axis = 0; axis < 2; axis += 1) {
    // Under the glass a ray runs \`reach\` along it while it climbs a fin's depth: the fin hides that much more, on the side away from the eye.
    vec2 reach = abs(slope[axis]) * vec2(${BAR.depth.toFixed(4)}, ${TRACK.depth.toFixed(4)});
    vec2 lead = slope[axis] > 0. ? vec2(0.) : reach;
    float x = at[axis] + ${BAR.half.toFixed(4)};
    float fins = paneBands(x + lead.x, pitch[axis], 2. * ${BAR.half.toFixed(4)} + reach.x, foot[axis]);
    float undersides = paneBands(x, pitch[axis], 2. * ${BAR.half.toFixed(4)}, foot[axis]);
    if (axis == 0 ? vPaneSize.x < vPaneSize.y : vPaneSize.y <= vPaneSize.x) {
      // The tracks run along the room, counted from its middle.
      float band = ${TRACK.every.toFixed(1)} * pitch[axis];
      x = at[axis] - mod(floor(.5 * count[axis] + .5), ${TRACK.every.toFixed(1)}) * pitch[axis] + ${TRACK.half.toFixed(4)};
      fins = max(fins, paneBands(x + lead.y, band, 2. * ${TRACK.half.toFixed(4)} + reach.y, foot[axis]));
      undersides = max(undersides, paneBands(x, band, 2. * ${TRACK.half.toFixed(4)}, foot[axis]));
    }
    open *= 1. - fins;
    clear *= 1. - undersides;
  }
  return vec2(1. - open, max(0., clear - open));
}
`;
