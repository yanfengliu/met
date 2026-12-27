/**
 * How polished steel is lit, shared by the armour's two forms so that the far form the timeline keeps and the detailed form the page's detail layer
 * draws within reach read as one metal when one gives way to the other (src/viewer/detail-pattern.ts, ./far.ts). Two GLSL blocks for three.js's
 * standard fragment shader, after `#include <lights_fragment_end>`: the reflection of what it mirrors at the steel's gain, before the exhibit light;
 * and the light the plate gives back held under a shoulder, toned by an expression (the etching's tone, or 1 on plain plate), after it.
 */

/**
 * The gain on what polished steel mirrors: 1, the court as the page draws it (src/viewer/steel-environment.ts) at the steel's own reflectance, its
 * colour (./roles.ts). Before, 1.8, and 0.95 to 1.2 by the reflection's height, raised a darker court than the page draws (work unit 35, the steel
 * room pass).
 */
export const SURROUNDINGS = 1;
/** Where the reflected light begins to bend under its shoulder: linear, about 0.8 of white on screen through the page's ACES. */
export const SHOULDER = 0.5;
/** Above this roughness a non-metal gives back less of the skylight. Compare the stored finish after byte rounding. */
export const MATTE_FROM = 0.98;

/** Before the exhibit light: what polished plate mirrors, at `gain`. */
export const surroundingsLight = (gain: string): string => /* glsl */ `
{
  reflectedLight.indirectSpecular *= ${gain};
}
`;

/** Last: the light the plate gives back held under its shoulder, and `tone` laid over all of it. */
export const finishingLight = (tone: string): string => /* glsl */ `
{
  // Only fully matte surfaces (the horses' coats, olive reins and dark recesses) return a quarter
  // of the highlight. The straps, leather, wood and even the lining at .97 retain their own shine.
  float matte = (1. - smoothstep(.4, .55, metalnessFactor)) * smoothstep(${MATTE_FROM.toFixed(2)}, 1., roughnessFactor);
  float sheen = 1. - .75 * matte;
  reflectedLight.indirectSpecular *= sheen;
  reflectedLight.directSpecular *= sheen;
  vec3 shine = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
  float level = dot(shine, vec3(.2126, .7152, .0722));
  float over = max(level - ${SHOULDER.toFixed(3)}, 0.);
  float kept = level > ${SHOULDER.toFixed(3)} ? (${SHOULDER.toFixed(3)} + over / (1. + over / ${SHOULDER.toFixed(3)})) / level : 1.;
  reflectedLight.directSpecular *= kept * ${tone};
  reflectedLight.indirectSpecular *= kept * ${tone};
  reflectedLight.directDiffuse *= ${tone};
  reflectedLight.indirectDiffuse *= ${tone};
}
`;
