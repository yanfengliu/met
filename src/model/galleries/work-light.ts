/**
 * The spot on a gallery's work: the exhibits' own (../collection/exhibit-light.ts), as strong as it is there in a room as light as most. In a dimmer room it
 * dims with the room and takes on more of its lamps' colour. Left as strong in the Egyptian galleries, which have a tenth of that light, it was nearly all
 * the light a small work had, and turned one side of it white.
 */
import { exhibitLamp } from '../collection/exhibit-light.js';

/** The mean light of a dim ordinary gallery: a tenth of those outside the Egyptian ones had less in the traced light this was read from. */
const ORDINARY = 0.02;

export const workLight = /* glsl */ `
  vec3 workSpot = vec3(1.32, 1.22, 1.09);
  #ifdef USE_LIGHT_PROBES_GRID
    float roomLevel = dot(fieldMean, vec3(.2126, .7152, .0722));
    float ordinary = min(1., roomLevel / ${ORDINARY.toFixed(3)});
    workSpot *= ordinary * mix(sqrt(fieldMean / max(roomLevel, 1e-6)), vec3(1.), ordinary);
  #endif
${exhibitLamp('mat3(viewMatrix) * normalize(vec3(.48, .8, .36))', 'workSpot')}`;
