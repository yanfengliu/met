/**
 * Materials of the Roche north area that the shared palette lacks, each defined once (docs/design/spec.md, Batching).
 * Colours are the suggested bases of docs/research/interior.md ("The Temple of Dendur", "The Charles Engelhard Court"), read from photographs P4 and P5.
 * Glass never casts shadows: it is transparent. Water comes from the shared palette.
 * Single-pane glass is double-sided, as the parts library's glazing expects.
 */
import { Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';

import { carvingMaterial } from '../collection/sculpture/far.js';
import { surfaced } from '../finishes.js';
import { reflecting } from '../roofscape/sky-glass.js';

function stone(name: string, colour: string, roughness: number): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color: new Color(colour), roughness, metalness: 0 });
}

function sheet(name: string, colour: string, opacity: number, roughness: number): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({ name, color: new Color(colour), roughness, metalness: 0, transparent: true, opacity, depthWrite: false, side: DoubleSide, envMapIntensity: 1.2 });
  material.userData['sunThrough'] = 0.5;
  return material;
}

export const areaMaterials = Object.freeze({
  /** Stippled glass laid under a skylight, a diffuser with the day above it (palette.ts, laylight): the west court's. */
  ceilingGlass: (() => {
    const material = sheet('rn-ceilingGlass', '#d4d8d0', 0.9, 0.55);
    material.userData = { diffuses: true };
    material.emissive = new Color('#ebeef0');
    material.emissiveIntensity = 0.52;
    return material;
  })(),
  /** Clear glazing seen from both sides: balcony fronts, the stair's cheeks, the lamps' shades. */
  clearGlass: sheet('rn-clearGlass', '#b4c6d2', 0.24, 0.05),
  /** The roofs' and the west wall's: as clear from inside, a mirror from outside (../roofscape/sky-glass.ts). */
  mirrorGlass: reflecting(sheet('rn-mirrorGlass', '#b4c6d2', 0.24, 0.05)),
  /** White-painted steel: the Sackler mullions and fins, the Engelhard Court's tubular roof frame (interior.md: #d8dcdc and #f0efec). */
  whiteSteel: new MeshStandardMaterial({ name: 'rn-whiteSteel', color: new Color('#eeede9'), roughness: 0.45, metalness: 0.1 }),
  /** The same white steel above the Sackler's stippled ceiling, which diffuses the sun, so its bars and girders cast no stripes on the gallery. */
  whiteSteelDiffused: (() => {
    const material = new MeshStandardMaterial({ name: 'rn-whiteSteelDiffused', color: new Color('#eeede9'), roughness: 0.45, metalness: 0.1 });
    material.userData['castShadow'] = false;
    return material;
  })(),
  /** Grey-white marble of the Branch Bank facade (interior.md: #c8c8c4). */
  bankMarble: surfaced(stone('rn-bankMarble', '#c7c4bc', 0.62), 'bank'),
  /** White marble sculpture and pedestals in the court (P5). */
  whiteMarble: surfaced(stone('rn-whiteMarble', '#f1f0eb', 0.39), 'statuary'),
  /** Verdigris cast-iron lamp standards (interior.md: #3d5a4a by eye). */
  verdigris: new MeshStandardMaterial({ name: 'rn-verdigris', color: new Color('#3f5e4d'), roughness: 0.55, metalness: 0.5 }),
  /** Saint-Gaudens' Diana, gilded (interior.md: #c49a4a by eye). */
  gilt: carvingMaterial('rn-gilt'),
  /** Favrile glass of the Tiffany loggia's capitals: iridescent blue-green (Met API object 133). */
  favrile: new MeshStandardMaterial({ name: 'rn-favrile', color: new Color('#3f8a8f'), roughness: 0.22, metalness: 0.55 }),
  /** Concrete of foundations and structural slabs, below the finishes. */
  concrete: stone('rn-concrete', '#9a958c', 0.92),
  /** Interior plaster partitions of the period rooms. */
  roomPlaster: surfaced(stone('rn-roomPlaster', '#e6ded0', 0.92), 'plaster'),
  /** The 1924 wing's plain buff walls above the bank facade (P5: a light wall behind the facade). */
  buffWall: surfaced(stone('rn-buffWall', '#ddd3c2', 0.9), 'plaster'),
});
