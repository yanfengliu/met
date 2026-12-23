/**
 * The laylights of the second-floor picture galleries (interior.md, "Second-floor European Paintings galleries"): a flat glowing pane over each opening in
 * the ceiling, one unit quad stretched, on frames of its own (gallery-trim.ts). The roofs over them, whose skylights feed the light, are
 * ../roofscape/core-roofs.ts's.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit } from '../../build/types.js';
import { MeshBuilder, sheet } from '../lib/index.js';
import { LAYLIGHT_LIFT } from './gallery-surfaces.js';
import type { Gallery } from './layout.js';
import { core } from './materials.js';

/** A unit pane in the XZ plane (x and z ±0.5) facing +Y, a sheet (../lib/sheet.ts). */
export const UNIT_PANE: BufferGeometry = (() => {
  const b = new MeshBuilder();
  b.polygon([new Vector3(-0.5, 0, 0.5), new Vector3(0.5, 0, 0.5), new Vector3(0.5, 0, -0.5), new Vector3(-0.5, 0, -0.5)]);
  return sheet(b.build());
})();

/** A unit box stretched into a bar from `a` to `b`, `width` across and `depth` along `normal` (made perpendicular to the bar). */
export function barMatrix(a: Vector3, b: Vector3, width: number, depth: number, normal: Vector3): Matrix4 {
  const axis = b.clone().sub(a);
  const length = axis.length();
  axis.normalize();
  const n = normal.clone().addScaledVector(axis, -normal.dot(axis)).normalize();
  const side = new Vector3().crossVectors(axis, n).normalize();
  return new Matrix4().makeBasis(side.multiplyScalar(width), axis.multiplyScalar(length), n.multiplyScalar(depth)).setPosition(a);
}

/** A matrix taking the unit pane's x to `u`, its z to `v` and its normal to u × v, centred on `centre` (always right-handed). */
export function paneMatrix(centre: Vector3, u: Vector3, v: Vector3): Matrix4 {
  const normal = new Vector3().crossVectors(v, u).normalize();
  // Columns: x → u, y → normal, z → v; det = u · (normal × v) > 0 when normal = v × u.
  return new Matrix4().makeBasis(u, normal, v).setPosition(centre);
}

/** The laylight's glass: one pane on its frame (gallery-trim.ts), facing down into the gallery; its material draws the bars under it (gallery-surfaces.ts). */
export function laylightGlass(kit: Kit, gallery: Gallery): void {
  const [x0, z0, x1, z1] = gallery.opening;
  const centre = new Vector3((x0 + x1) / 2, gallery.ceilingY + LAYLIGHT_LIFT, (z0 + z1) / 2);
  kit.add(UNIT_PANE, core.laylight, paneMatrix(centre, new Vector3(x1 - x0, 0, 0), new Vector3(0, 0, -(z1 - z0))));
}
