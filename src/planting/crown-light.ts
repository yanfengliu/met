/**
 * Soft light inside a crown. The page's traced light (src/viewer/light/field-shader.ts) knows each of the model's trees as the solid lumps that throw its shade,
 * and is black within them; the leaves, the limbs and a crown's dark inside stand there all the same. So each asks for the light a step farther out, at
 * `crownReach` from where it is, and none takes less than a share of open air's. Where the page has no such light, nothing changes.
 */

/** Declares the step, metres of the world: a material sets it before its lights are added up. For after `#include <common>`. */
export const CROWN_REACH = 'vec3 crownReach = vec3(0.);';

/** For after `#include <lights_physical_pars_fragment>`. The field keeps open air's mean radiance in `probesMin`. */
export const CROWN_LIGHT = /* glsl */ `
#ifdef USE_LIGHT_PROBES_GRID
  vec3 crownAround(vec3 p, vec3 n) {
    return max(getLightProbeGridIrradiance(p + crownReach, n), .3 * PI * probesMin);
  }
  #define getLightProbeGridIrradiance crownAround
#endif
`;
