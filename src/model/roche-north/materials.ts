/**
 * Materials of the Roche north area that the shared palette lacks, each defined once (docs/design/spec.md, Batching).
 * Colours are the suggested bases of docs/research/interior.md ("The Temple of Dendur", "The Charles Engelhard Court"), read from photographs P4 and P5.
 * Glass never casts shadows: it is transparent. Water comes from the shared palette.
 * Single-pane glass is double-sided, as the parts library's glazing expects.
 */
import { Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';

import { carvingMaterial } from '../collection/sculpture/far.js';
import { surfaced } from '../finishes.js';

function stone(name: string, colour: string, roughness: number): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color: new Color(colour), roughness, metalness: 0 });
}

function sheet(name: string, colour: string, opacity: number, roughness: number): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({ name, color: new Color(colour), roughness, metalness: 0, transparent: true, opacity, depthWrite: false, side: DoubleSide, envMapIntensity: 1.2 });
  material.userData['sunThrough'] = 0.5;
  return material;
}

export const areaMaterials = Object.freeze({
  /** The Sackler's stippled north glass: clear enough to see the park through from inside (P4), a blue-grey mirror of the sky from the park (Jfcapdet 2013). */
  stippledGlass: sheet('rn-stippledGlass', '#9fb4c3', 0.5, 0.06),
  /** The hung stippled glass ceiling, a diffuser with the day above it (scripts/light/bake.ts DIFFUSER): interior.md suggests #c9ccc4. */
  ceilingGlass: (() => {
    const material = sheet('rn-ceilingGlass', '#d4d8d0', 0.9, 0.55);
    material.userData = { diffuses: true };
    material.emissive = new Color('#ebeef0');
    material.emissiveIntensity = 0.52;
    return material;
  })(),
  /** Clear glazing seen from inside and out: roofs, the west curtain wall, balcony fronts. */
  clearGlass: sheet('rn-clearGlass', '#b4c6d2', 0.24, 0.05),
  /** White-painted steel: the Sackler mullions and fins, the Engelhard Court's tubular roof frame (interior.md: #d8dcdc and #f0efec). */
  whiteSteel: new MeshStandardMaterial({ name: 'rn-whiteSteel', color: new Color('#eeede9'), roughness: 0.45, metalness: 0.1 }),
  /** The same white steel above the Sackler's stippled ceiling, which diffuses the sun, so its bars and girders cast no stripes on the gallery. */
  whiteSteelDiffused: (() => {
    const material = new MeshStandardMaterial({ name: 'rn-whiteSteelDiffused', color: new Color('#eeede9'), roughness: 0.45, metalness: 0.1 });
    material.userData['castShadow'] = false;
    return material;
  })(),
  /** The Dendur back wall's light ashlar (interior.md: #b2aca2). */
  ashlar: surfaced(stone('rn-ashlar', '#b9b1a3', 0.9), 'sandstone'),
  /** The grey granite facing of the Dendur platform and pool walls (interior.md: #5a524c, lifted toward the lit photographs). */
  platformGranite: surfaced(stone('rn-platformGranite', '#7a716a', 0.55), 'granite'),
  /** The Dendur gallery floor (interior.md: #8e7d70; P4 reads lighter in daylight). */
  galleryFloor: surfaced(stone('rn-galleryFloor', '#958372', 0.45), 'sandstone'),
  /** Worn sandstone flagstones of the gate and forecourt, lighter than the temple's walls (Haklai 2012). */
  oldPaving: surfaced(stone('rn-oldPaving', '#b9a68a', 0.9), 'sandstone'),
  /** Rough-hewn pale blocks at the platform's west end, suggesting the cliff (P4). */
  roughStone: surfaced(stone('rn-roughStone', '#c9c1b2', 0.95), 'sandstone'),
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
