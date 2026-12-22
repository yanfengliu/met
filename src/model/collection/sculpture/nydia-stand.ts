/** Rogers, 99.7.2. Top width 813 mm and total height 641 mm.
 * Estimate the projecting lip and short fillets under it from DP340535
 * and the images of the previous installation. See docs/research/nydia.md. */
export const nydiaBase = [
  [0, .012], [.008, .012], [.01, .003], [.014, .001], [.059, .001], [.061, .003],
  [.062, .012], [.075, .017], [.081, .033], [.086, .038], [.091, .045], [.096, .046],
  [.535, .046], [.552, .045], [.56, .041], [.569, .034], [.578, .027], [.582, .027],
  [.586, .019], [.591, .016], [.604, .016], [.61, .012], [.617, .002],
  [.621, 0], [.6395, 0], [.641, .0015],
] as const;

/** The inclination of the vein changes on separate pieces of marble. Use
 * local coordinates through the cut corners to keep the veins continuous. */
export const nydiaStone = /* glsl */ `
  vec3 nydia = standPoint * vec3(.813, .641, .813);
  float sheet = step(.0955, nydia.y) + step(.55, nydia.y);
  vec2 veinUV = vec2(dot(nydia, vec3(.71, -.64, .52)), nydia.y + nydia.z * .49 - nydia.x * .35);
  veinUV += vec2(.17, .49) * sheet;
  float bend = texture(finishGrain, veinUV * .76).r - .5;
  float coarse = texture(finishGrain, veinUV * vec2(1.69, .63) + bend * .05).r - .5;
  float fine = texture(finishGrain, veinUV * vec2(5.38, 2.55)).r - .5;
  float track = .057 * bend + .08 * coarse + .029 * fine;
  float distanceToVein = abs(fract(veinUV.x * 2.66 + .41 + track) - .5);
  float thickness = distanceToVein * (1. + .65 * bend);
  float iron = (.36 * (1. - smoothstep(.008, .071, thickness)) +
                .17 * (1. - smoothstep(.056, .25, thickness))) * clamp(.61 + .77 * coarse + .61 * fine, 0., 1.);
  float cutLight = 1. - .25 * smoothstep(.52, .617, nydia.y) * (1. - step(.618, nydia.y));
  vec3 ground = mix(vec3(.762, .69, .585), vec3(.705, .569, .345), smoothstep(.547, .64, nydia.y));
  diffuseColor.rgb = cutLight * mix(ground, vec3(.428, .195, .088), iron) *
    (1. + .071 * cloud + .064 * fleck + .072 * coarse + .029 * fine);
`;
