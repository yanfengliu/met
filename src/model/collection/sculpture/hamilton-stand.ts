/** The two dark stones below L.2023.5. The supplier's measurements are
 * for the 19 cm lower drum alone. Estimate the black band from the difference
 * in height in the exhibition essay and the object record. See aphrodite.md. */
import type { Size } from '../types.js';
import { shell, spow } from './carve.js';
import type { Out } from './out.js';
import { mix, smooth } from './vec.js';

export const hamiltonBlock = [
  [0, .016], [.014, .016], [.019, .002], [.021, 0], [.454, 0], [.458, .003],
  [.458, .048], [.46, .048], [.462, .045], [.756, .045], [.760, .049],
] as const;

// The back is squarer on the vessel's far side. Retain this outline
// through the low mouldings. Both stones share a bearing plane at 950 mm.
export function drums(out: Out, { w, h, d }: Size): void {
  const profile = [
    [.760, 4], [.764, 1], [.769, 0], [.857, 0], [.861, 2],
    [.865, 8], [.866, 12], [.870, 13], [.881, 13], [.884, 15],
    [.885, 24], [.888, 27], [.893, 30], [.929, 30], [.944, 33], [.950, 42],
  ] as const;
  const band = [[.950, 52], [.953, 50], [.957, 50], [1.053, 50], [1.058, 51], [1.060, 55]] as const;
  for (const section of [profile, band]) {
    const steps = section.length - 1;
    shell(out, 52, steps, (angle, t) => {
      const [y, setback] = section[Math.round(t * steps)] ?? [0, 0];
      const c = Math.cos(angle), s = Math.sin(angle);
      const k = mix(.87, .44 + .33 * smooth(-.79, .46, s), smooth(.1, -.54, c));
      return [(.40 - setback * .001) * spow(s, k) / w, y / h, (.32 - setback * .001) * spow(c, k) / d];
    });
  }
}

export const hamiltonStone = /* glsl */ `
  vec3 h = standPoint * vec3(1.05, 1.06, 1.028);
  float level = h.y;
  vec2 hCut = vec2(h.x * 1.08 + h.z * .83, level - .79 * h.x + .31 * h.z);
  vec4 hStreaks = texture(finishGrain, hCut * vec2(1.32, 3.4));
  vec4 hPits = texture(finishGrain, hCut * vec2(5.13, 15.81));
  vec3 charcoal = vec3(.061, .066, .071) * (.90 + .20 * hStreaks.a);
  if (level > .7601) {
    float split = abs(.12 - h.x + .19 * h.z + .17 * (level - .9) + .002 * (hPits.x - .5));
    float line = 1. - smoothstep(.0003, max(.002, fwidth(split) * 1.1), split);
    float stain = .28 * hStreaks.g + .39 * hPits.r + .19 * hStreaks.r;
    vec3 porphyry = mix(vec3(.044, .019, .008), vec3(.204, .102, .041), stain);
    float scuff = smoothstep(.67, .83, hPits.b * .6 + hStreaks.r * .4);
    vec3 black = mix(vec3(.018, .015, .016), vec3(.077, .054, .04), scuff);
    float edge = 1. - .55 * (1. - smoothstep(0., .012, abs(level - .95)));
    diffuseColor.rgb = mix(porphyry * (1. - .58 * line), black, step(.9501, level)) * edge;
  } else {
    float ledge = 1. - .36 * (1. - smoothstep(.0, .023, abs(level - .46)));
    diffuseColor.rgb = charcoal * ledge * (.93 + .15 * hPits.g);
  }
`;
