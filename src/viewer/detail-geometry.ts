/** Attribute layout of the cheap program stand-in and of an uploaded worker form. */
import { Box3, BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three';
import type { FormData } from '../build/forms.js';
import type { FormRecord } from '../build/types.js';
import { reliefAddress } from '../model/collection/sculpture/slab-light.js';
import { workAddress } from '../model/galleries/forms/near-light.js';
import { FORM_COLOUR, FORM_FINISH } from './detail-material.js';
import { FORM_PATTERN } from './detail-pattern.js';

/** A form of one triangle with a form's attributes, the pattern's too when `patterned`: a stand-in's, whose program is the one a form of it draws with. */
export function standInForm(patterned: boolean): FormData {
  return {
    position: new Float32Array([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0]),
    normal: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colour: new Uint8Array(9), finish: new Uint8Array(9),
    index: new Uint16Array([0, 1, 2]),
    ...(patterned ? { pattern: new Float32Array(12) } : {}),
    triangles: 1,
    min: [0, 0, 0], max: [0.01, 0.01, 0],
  };
}

export function geometryOf(form: FormData, record?: FormRecord): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(form.position, 3));
  geometry.setAttribute('normal', new BufferAttribute(form.normal, 3));
  geometry.setAttribute(FORM_COLOUR, new BufferAttribute(form.colour, 3, true));
  geometry.setAttribute(FORM_FINISH, new BufferAttribute(form.finish, 3, true));
  if (form.pattern !== undefined) geometry.setAttribute(FORM_PATTERN, new BufferAttribute(form.pattern, 4));
  geometry.setIndex(new BufferAttribute(form.index, 1));
  geometry.boundingBox = new Box3(new Vector3(...form.min), new Vector3(...form.max));
  geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new Sphere());
  if (record?.['work'] !== undefined) workAddress(geometry);
  else if (record) reliefAddress(geometry, record);
  return geometry;
}
