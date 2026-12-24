/**
 * The plaza fountains' water as the model holds it: a level sheet and plain streams, for whoever builds the model without a page (the light's tracing, a chapter
 * on its own). Where the page draws the water itself, the pool with all it mirrors and the jets with their drops (src/planting/spray.ts), these give way.
 */
import { MeshStandardMaterial } from 'three';

import { givesWay } from '../../planting/presence.js';

function water(material: MeshStandardMaterial): MeshStandardMaterial {
  material.userData['castShadow'] = false;
  // Landscape, walked through.
  material.userData['sectionCut'] = false;
  material.userData['solid'] = false;
  return givesWay(material);
}

/** What lies on the block; it is drawn over the stone four millimetres under it. */
export const poolMaterial = (name: string): MeshStandardMaterial =>
  water(new MeshStandardMaterial({ name, color: 0x3a4540, roughness: 0.09, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));

export const streamMaterial = (name: string): MeshStandardMaterial =>
  water(new MeshStandardMaterial({ name, color: 0xeef5f8, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.7, depthWrite: false }));
