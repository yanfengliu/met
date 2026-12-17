/**
 * How polished steel is lit, shared by the armour's two forms so that the far form the timeline keeps and the detailed form the page's detail layer
 * draws within reach read as one metal when one gives way to the other (src/viewer/detail-pattern.ts, ./far.ts). Two GLSL blocks for three.js's
 * standard fragment shader, after `#include <lights_fragment_end>`: the room's reflection raised for polished plate, before the exhibit light; and the
 * light the plate gives back held under a shoulder, toned by an expression (the etching's tone, or 1 on plain plate), after it.
 */

/**
 * How much more of the room polished steel reflects than the scene's environment gives every material: the steel's own gain, so that its plates read
 * light silver, as the photographs show them, without the room being brighter.
 */
export const SURROUNDINGS = 1.8;
/** Where the reflected light begins to bend under its shoulder: linear, about 0.8 of white on screen through the page's ACES. */
export const SHOULDER = 0.5;

/** Before the exhibit light: polished plate mirrors the room, the light from above and the darker floor and walls below the eye; `gain` its strength. */
export const surroundingsLight = (gain: string): string => /* glsl */ `
{
  vec3 mirrored = reflect(-inverseTransformDirection(geometryViewDir, viewMatrix), inverseTransformDirection(geometryNormal, viewMatrix));
  reflectedLight.indirectSpecular *= ${gain} * mix(.95, 1.2, smoothstep(-.55, .45, mirrored.y));
}
`;

/** Last: the light the plate gives back held under its shoulder, and `tone` laid over all of it. */
export const finishingLight = (tone: string): string => /* glsl */ `
{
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
