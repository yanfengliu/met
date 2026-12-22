/** Tiffany's Laurelton Hall entrance in gallery 701. The sculpture and the
 * backlit window behind it are different works. Only the screen, capitals
 * and lanterns carry 1978.10.1. See docs/research/loggia.md. */
import { MeshStandardMaterial } from 'three';

import type { Kit } from '../../build/types.js';
import { NORTHROP } from './plan.js';
import { FIT_OUT, artworkKit } from '../collection/fit-out.js';
import { surfaced } from '../finishes.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { arcade } from './loggia-arcade.js';
import { capitals } from './loggia-capitals.js';
import { lanternGlass, mosaic } from './loggia-enamel.js';
import { lanterns } from './loggia-lamps.js';
import { HALF, Inlay, enamel } from './loggia-parts.js';
import { garden } from './loggia-garden.js';
import { COURT, COURT_AXIS_Z } from './plan.js';
import { boxAt, facingMatrix, memo, prismZ } from './shapes.js';

/** A backlit triptych behind the colonnade since November 2024. Each
 * arched opening has two narrow outer lights and a wider central one. */
function window(frame: Inlay, lights: Inlay): void {
  // The rear wall is shaded by the full depth of the arcade. Keep the
  // light at floor level and the darker head visible through the capitals.
  frame.finish(0x998777, (p, _, c) => {
    c.multiplyScalar(1 - .09 * p.y);
    return undefined;
  });
  frame.box([-3.91, 0, -5.18], [3.91, 5.5, -4.83]);
  for (const i of [-1, 0, 1]) {
    const x = i * 2.58, w = (i ? 2.073 : 2.083) / 2;
    const top = 3.774, sill = top - (i ? 2.254 : 3.15);
    const arch = (l: number, r: number, bottom: number, y: number): [number, number][] => {
      const ridge: [number, number][] = [];
      for (let j = 0; j <= 8; j++) {
        const u = r + (l - r) * j / 8;
        ridge.push([x + u, y - .268 * (u / w) ** 2]);
      }
      return [[x + l, bottom], [x + r, bottom], ...ridge];
    };
    frame.finish(0x877e6e);
    frame.append(prismZ(arch(-w - .029, w + .029, sill - .029, top + .029), -4.83, -4.786));
    frame.finish(0x392e24);
    frame.append(prismZ(arch(-w, w, sill, top), -4.786, -4.77));
    for (const [a, b] of [[-1, -.464], [-.373, .373], [.464, 1]] as const) {
      lights.finish(0xffffff, (p) => [
        (278 + (i + 1) * 555 + (p.x - x) / w * 255) / 1668,
        (30 + (top - p.y) * (i ? 252.5 : 249)) / 878,
      ]);
      lights.append(prismZ(arch(a * w, b * w, sill + .012, top - .009), -4.77, -4.739));
    }
    frame.finish(0x574b3b);
    for (const side of [-1, 1]) {
      const mid = x + side * .4185 * w;
      frame.box([mid - .044, sill, -4.77], [mid + .044, top - .05, -4.727]);
    }
  }
}

const triptych = enamel('rn-loggia-window', garden, 1668, 878, .52);

/** The drawing shared by the glass and backlight in Northrop's three windows. */
export const northropTexture = triptych.texture;

function buildLoggia() {
  const stone = new Inlay(), glass = new Inlay(), metal = new Inlay(), shades = new Inlay();
  capitals(stone, glass);
  arcade(stone, glass);
  lanterns(metal, shades);
  const frames = new Inlay(), lights = new Inlay();
  window(frames, lights);
  const glaze = enamel('rn-loggia-favrile', mosaic, 2048, 1280).material();
  // The indents on the small stone corbels share the glass drawing.
  const masonry = surfaced(new MeshStandardMaterial({ name: 'rn-loggia-stone', map: glaze.map, vertexColors: true, roughness: .61 }), 'statuary');
  const surface = masonry.onBeforeCompile.bind(masonry);
  masonry.onBeforeCompile = (shader, renderer) => {
    glaze.onBeforeCompile(shader, renderer);
    surface(shader, renderer);
  };
  return {
    ashlar: surfaced(new MeshStandardMaterial({ name: 'rn-loggia-ashlar', color: 0xddd4ca, roughness: .8 }), 'ashlar'),
    installation: [
      [frames.coloured(), surfaced(new MeshStandardMaterial({ name: 'rn-loggia-frame', vertexColors: true, roughness: .82 }), 'plaster')],
      [lights.coloured(), triptych.material()],
    ] as const,
    loggia: [
      [stone.coloured(), masonry],
      [glass.coloured(), glaze],
      [metal.coloured(), new MeshStandardMaterial({ name: 'rn-loggia-bronze', vertexColors: true, metalness: .49, roughness: .39 })],
      [shades.coloured(), enamel('rn-loggia-lantern', lanternGlass, 512, 768, .94).material()],
    ] as const,
  };
}

export function loggia(plain: Kit): void {
  const g = memo('rn-laurelton-hall', buildLoggia);
  const x = COURT.minX, z = COURT_AXIS_Z, y = MAIN_FLOOR_Y;
  const base = facingMatrix('+x', [x, y, z]);
  // Ashlar facing towards the court with a narrow projecting surround.
  // The western return keeps the same face for French's Milmore memorial.
  for (const [a, b] of [[COURT.minZ, z - HALF], [z + HALF, COURT.maxZ]] as const)
    boxAt(plain, g.ashlar, [x - .54, y, a], [x, y + 7.35, b]);
  boxAt(plain, g.ashlar, [x - .54, y + 6.401, z - HALF], [x, y + 7.35, z + HALF]);
  for (const dz of [-HALF - .174, HALF])
    boxAt(plain, g.ashlar, [x, y, z + dz], [x + .137, y + 6.401, z + dz + .174]);
  boxAt(plain, g.ashlar, [x, y + 6.401, z - HALF - .174], [x + .137, y + 6.502, z + HALF + .174]);
  for (const dz of [-HALF - .19, HALF + .151])
    boxAt(plain, g.ashlar, [x + .137, y, z + dz], [x + .154, y + 6.468, z + dz + .039]);
  boxAt(plain, g.ashlar, [x + .137, y + 6.468, z - HALF - .19], [x + .154, y + 6.518, z + HALF + .19]);
  // The approach is level in the current installation. The wall inside
  // gallery 701 carries Northrop's window on the axis of the central bay.
  const [[frame, surround], [lights, panes]] = g.installation;
  plain.add(frame, surround, base);
  plain.addTagged(lights, panes, base, { kind: 'artwork', id: String(NORTHROP) });
  const tagged = artworkKit(plain, FIT_OUT.laureltonLoggia);
  for (const [geometry, material] of g.loggia) tagged.add(geometry, material, base);
}
