/** The spot on a gallery's work: the exhibits' own (../collection/exhibit-light.ts), as strong as it is there in a room as light as most, and dimmer with a dimmer one. */
import { asTheRoom, exhibitLamp } from '../collection/exhibit-light.js';

export const workLight = /* glsl */ `
  vec3 workSpot = vec3(1.32, 1.22, 1.09);
${asTheRoom('workSpot')}${exhibitLamp('mat3(viewMatrix) * normalize(vec3(.48, .8, .36))', 'workSpot')}`;
