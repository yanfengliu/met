/**
 * The armours the kit builds, as the model places them (docs/design/spec.md, Collection; Page: Detail layer): a standing armour among the
 * collection's placeholders (../place.ts), a mounted one in the Arms and Armor Court's parade (src/model/mmw/armor-court.ts). Each is one piece,
 * its far form (./form.ts `standingArmourFar`, ./mounted-form.ts `mountedArmourFar`), declared detailed (src/build/types.ts `DetailForm`) with the
 * records of its detailed form and its mid form, so that within `ARMOUR_REACH` of it the page's detail layer draws the kit's whole armour in its
 * place, and within `ARMOUR_MID_REACH` its mid form, the kit's armour on coarser grids, with the detailed form's helmet, sabatons, stand and
 * quilted saddle but without its rivets, straps and rolled edges (./built.ts `Level`); and the far form stays the piece the walk meets, the picker
 * and the look target find, the cut cuts and the sun's shadow falls from.
 * The far form is the armour's open plates and its stand, a sheet (src/model/lib/sheet.ts): the cut leaves its back uncapped, as a cut through a
 * hollow armour shows, and so under the cut the detail layer may draw the detailed or mid form, clipped by the same plane and as open
 * (src/viewer/detail-near.ts). It is drawn from both sides, as the detailed form is, and lit as it is: its colour the square roots of its linear
 * values, squared in the vertex shader, its roughness and metalness on its vertices, its reflection raised and the light it gives back held
 * under a shoulder (./metal-light.ts), and the exhibit light between; polished steel (src/build/steel.ts), it mirrors the steel environment as the
 * detailed form does (src/viewer/steel-environment.ts), so neither changes tone where one gives way to the other.
 * The walk passes through the far form (`userData.solid === false`) and meets instead the armour's proxy, a closed box over the far form's plan
 * box and height in a material three.js never draws (`visible` false), which the cut's cap pass and the picker pass (src/viewer/section-cut.ts,
 * src/viewer/pick.ts): so the walker stops a body's radius outside the armour's plan box, never between its plates or on its stand.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, Float32BufferAttribute, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three';

import type { FormShape } from '../../../build/forms.js';
import { polishedSteel, roomIrradiance } from '../../../build/steel.js';
import type { DetailForm } from '../../../build/types.js';
import { exhibitLight } from '../../../model/collection/exhibit-light.js';
import { sheet } from '../../../model/lib/sheet.js';
import { standingArmourFar, standingRecord } from './form.js';
import { mountedArmourFar, mountedRecord } from './mounted-form.js';
import { finishingLight, SURROUNDINGS, surroundingsLight } from './metal-light.js';

/**
 * Metres from the eye to an armour's world box within which the page draws its detailed form, and its mid form (work unit 35, design A: from 3 m
 * the mid form reads as the detailed one beside the armour's photographs, and from 12 m the far form as the mid one; 12 m frames the court's
 * preset view as 16 m does, with fewer forms to build and draw).
 */
export const ARMOUR_REACH = 3;
export const ARMOUR_MID_REACH = 12;

/** What the model places of an armour: standing or mounted, and its detailed and mid forms' triangles. */
interface Placed {
  readonly kind: 'standing' | 'mounted';
  readonly triangles: number;
  readonly mid: number;
}

/**
 * The armours of the kit's tables the model places, by Met object id: standing (./standing.ts STANDING) or mounted (./mounted.ts MOUNTED), with
 * their detailed and mid forms' triangles (held by ./kit.test.ts, ./mounted.test.ts and ./lochner.test.ts).
 */
export const PLACED_ARMOURS: Readonly<Record<number, Placed>> = {
  22973: { kind: 'standing', triangles: 55_358, mid: 18_942 },
  22874: { kind: 'mounted', triangles: 110_106, mid: 29_786 },
  35739: { kind: 'mounted', triangles: 144_467, mid: 34_889 },
};

/** Whether the collection places object `id` as a standing kit armour among its placeholders (a mounted one stands in the parade's step). */
export const isKitArmour = (id: number): boolean => PLACED_ARMOURS[id]?.kind === 'standing';

function placedArmour(id: number): Placed {
  const placed = PLACED_ARMOURS[id];
  if (placed === undefined) throw new Error(`Object ${String(id)} is no armour the model places from the kit (src/model/collection/armour/far.ts PLACED_ARMOURS).`);
  return placed;
}

/** The far form's attribute of roughness and metalness. */
export const ARMOUR_FINISH = 'armourFinish';

const geometries = new Map<number, BufferGeometry>();

/**
 * Armour `id`'s far form as a geometry, in its own frame (a standing armour's: the middle of its stand's foot at the origin, facing +Z; a mounted
 * one's: hooves on y = 0, the horse's middle over the origin, facing +X); one for the page, however placed, of `prepared` when it is built already.
 */
export function armourFarGeometry(id: number, prepared?: FormShape): BufferGeometry {
  const known = geometries.get(id);
  if (known !== undefined) return known;
  const shape = prepared ?? (placedArmour(id).kind === 'standing' ? standingArmourFar(id) : mountedArmourFar(id));
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(shape.position, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(shape.normal, 3));
  geometry.setAttribute('color', new BufferAttribute(shape.colour, 3, true));
  geometry.setAttribute(ARMOUR_FINISH, new BufferAttribute(shape.finish, 2, true));
  geometry.setIndex(new BufferAttribute(shape.index, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  geometry.name = `armour-${String(id)}-far`;
  geometries.set(id, sheet(geometry));
  return geometry;
}

/** Armour `id`'s declaration as a detailed object, with its mid form. */
export function armourDetail(id: number): DetailForm {
  const placed = placedArmour(id);
  const record = placed.kind === 'standing' ? standingRecord : mountedRecord;
  return { record: record(id), triangles: placed.triangles, reach: ARMOUR_REACH, mid: { record: record(id, 'mid'), triangles: placed.mid, reach: ARMOUR_MID_REACH } };
}

/** Armour `id`'s proxy in its own frame: the unit box (x and z −0.5..0.5, y 0..1, src/model/collection/kinds.ts `unitBox`) over its far form's box. */
export function armourProxyMatrix(id: number): Matrix4 {
  const box = armourFarGeometry(id).boundingBox;
  if (box === null) throw new Error(`Armour ${String(id)}'s far form has no bounding box.`);
  return new Matrix4().makeTranslation((box.min.x + box.max.x) / 2, 0, (box.min.z + box.max.z) / 2).scale(new Vector3(box.max.x - box.min.x, box.max.y, box.max.z - box.min.z));
}

/** The proxies' material: solid for the walk, never drawn, and so never capped by the cut (src/viewer/section-cut.ts `cappedBySection`). */
export const armourProxyMaterial: MeshBasicMaterial = (() => {
  return new MeshBasicMaterial({ name: 'collection-armour-proxy', visible: false });
})();

const after = (anchor: string, code: string): [string, string] => [anchor, `${anchor}\n${code}`];

/** The far forms' material: one for every armour the collection places. */
export const armourFarMaterial: MeshStandardMaterial = (() => {
  const material = polishedSteel(new MeshStandardMaterial({ name: 'collection-armour', color: 0xffffff, vertexColors: true, side: DoubleSide }));
  material.userData['solid'] = false;
  material.onBeforeCompile = (shader) => {
    const vertex = [after('#include <color_vertex>', 'vColor.rgb *= vColor.rgb;'), after('#include <begin_vertex>', `vArmourFinish = ${ARMOUR_FINISH};`)];
    const fragment = [
      after('#include <roughnessmap_fragment>', 'roughnessFactor = vArmourFinish.x;'),
      after('#include <metalnessmap_fragment>', 'metalnessFactor = vArmourFinish.y;'),
      after('#include <lights_fragment_end>', `${surroundingsLight(SURROUNDINGS.toFixed(1))}\n${exhibitLight}\n${finishingLight('1.')}`),
    ];
    const missing = [...vertex.filter(([a]) => !shader.vertexShader.includes(a)), ...fragment.filter(([a]) => !shader.fragmentShader.includes(a))];
    if (missing.length > 0) throw new Error(`armourFarMaterial: three.js's standard shader has no ${missing.map(([a]) => `"${a}"`).join(', ')} to add the armour's look after.`);
    shader.vertexShader = `attribute vec2 ${ARMOUR_FINISH};\nvarying vec2 vArmourFinish;\n${vertex.reduce((s, [a, b]) => s.replace(a, b), shader.vertexShader)}`;
    shader.fragmentShader = `varying vec2 vArmourFinish;\n${fragment.reduce((s, [a, b]) => s.replace(a, b), shader.fragmentShader)}`;
    roomIrradiance(shader, material);
  };
  material.customProgramCacheKey = () => 'met-armour-far';
  return material;
})();
