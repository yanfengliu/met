/**
 * The light on a work's near form in the numbered galleries: the spot its far shape has there (../work-light.ts), not the lamps of the sculpture court,
 * and none of that court's painted reflections, so that nothing changes on the work when its form does. The form's address says that it is one.
 */
import { BufferAttribute } from 'three';
import type { BufferGeometry } from 'three';

import { asTheRoom } from '../../collection/exhibit-light.js';

/** The address of a gallery work, between those of the sculptures' own finishes (../../collection/sculpture/slab-light.ts). */
// The address 21 falls between the gold leaf (12) and the case bronze (32). The king's granite takes 46.
const CODE = 21;

export function workAddress(form: BufferGeometry): void {
  form.setAttribute('uv', new BufferAttribute(new Uint8Array(2 * form.getAttribute('position').count).fill(CODE), 2, true));
}

const LAMP = 'vec3(3.05, 2.94, 2.73);', COURT = 'if (bronze > 0.) {';

/** After the sculptures' surface has been written into the plain near material (../../collection/sculpture/surface.ts). */
export function workLit(shader: { fragmentShader: string }): void {
  for (const mark of [LAMP, COURT]) if (!shader.fragmentShader.includes(mark)) throw new Error(`The near forms' shader no longer holds "${mark}", where a gallery work's own light goes.`);
  shader.fragmentShader = shader.fragmentShader
    .replace(LAMP, `${LAMP}
  bool galleryWork = abs(carvingPanel.x * 255. - ${CODE.toFixed(1)}) < .5;
  if (galleryWork) {
    vec3 workSpot = vec3(1.32, 1.22, 1.09);
    ${asTheRoom('workSpot')}
    exhibit.direction = mat3(viewMatrix) * normalize(vec3(.48, .8, .36));
    exhibit.color = workSpot;
  }`)
    .replace(COURT, 'if (bronze > 0. && !galleryWork) {');
}
