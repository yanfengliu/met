/**
 * Camera presets (docs/design/spec.md, Page: View menu). Pure data and math, no DOM, so tests can check that every `focus.preset` names one.
 * A `fit` preset looks at the centre of the model's bounds from a direction, as close as it can with the whole box in view; it works for any model.
 * A `box` preset frames a box of its own, whatever the model's bounds, from a direction and at a distance that follow the canvas's shape: one framing
 * for a wide canvas and one for a tall one, and between their shapes a blend (`resolvePreset`); the opening view is one (docs/design/spec.md, First load).
 * A `look` preset is an explicit camera in world metres: the `ref-*` and `int-*` ones are the research proposals (docs/research/exterior-images.md,
 * "Primary images and camera presets"; docs/research/interior-images.md, "Primary images"), to be nudged until renders line up with the photographs.
 * World frame: +X north (up Fifth Avenue), +Z east (toward Fifth Avenue; the main facade faces +Z), +Y up.
 */
import { Box3, MathUtils, Matrix4, QuadraticBezierCurve3, Sphere, Vector3 } from 'three';

import type { Vec3 } from '../build/types.js';
import {
  FACADE_PLANE_Z,
  GRADE_Y,
  GROUND_FLOOR_Y as LG,
  HUNT_ACROTERION_TOP_Y,
  HUNT_PAVILION_HALF_WIDTH_BASE,
  HUNT_PEDESTAL_FRONT_Z,
  MAIN_FLOOR_Y as L1,
  SECOND_FLOOR_Y as L2,
} from '../model/frame.js';

/** The vertical field of view when a preset sets none, in degrees. */
export const DEFAULT_FOV = 45;

/**
 * How a `box` preset frames its box on a canvas of one shape: from `direction` (from the box's centre toward the camera), at `margin` times the closest
 * distance with the whole box in view (under 1 comes nearer, and the box's ends leave the frame), on a canvas `aspect` (width over height) wide.
 */
export interface Framing {
  readonly aspect: number;
  readonly direction: Vec3;
  readonly margin: number;
}

export type PresetCamera =
  | { readonly kind: 'fit'; readonly direction: Vec3; readonly margin?: number }
  | {
      readonly kind: 'box';
      readonly min: Vec3;
      readonly max: Vec3;
      /** The framing at the wide shape and at the tall one; see `resolvePreset`. */
      readonly wide: Framing;
      /** Hold the portrait position through this aspect and arc over the road to the wide framing. */
      readonly tall: Framing & { readonly through: number };
      readonly control: Vec3;
    }
  | {
      readonly kind: 'look';
      readonly position: Vec3;
      readonly target: Vec3;
      /** Vertical field of view in degrees; default DEFAULT_FOV. */
      readonly fov?: number;
      /** Screen-up direction for a view straight down or up, where +Y cannot be up; otherwise +Y. */
      readonly up?: Vec3;
    };

export interface ViewPreset {
  readonly id: string;
  readonly label: string;
  readonly group: 'exterior' | 'interior';
  readonly camera: PresetCamera;
}

const EYE = 1.6;
const look = (position: Vec3, target: Vec3, fov: number, up?: Vec3): PresetCamera => (up === undefined ? { kind: 'look', position, target, fov } : { kind: 'look', position, target, fov, up });

/** The direction toward a camera `round` degrees from the entrance axis (+Z) toward north (+X), and `up` degrees above the level (under it, negative). */
function bearing(round: number, up: number): Vec3 {
  const a = MathUtils.degToRad(round);
  const e = MathUtils.degToRad(up);
  return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
}

/**
 * The entrance front on Fifth Avenue, Hunt's central pavilion of three arches and four column pairs: its base outline across (the cornice reaches
 * 1.6 m further each side), from grade to the peaks of the cresting, and from the main wall face to the fronts of the column pedestals. The front
 * steps stand before it, outside the box.
 */
const ENTRANCE_FRONT = {
  min: [-HUNT_PAVILION_HALF_WIDTH_BASE, GRADE_Y, FACADE_PLANE_Z],
  max: [HUNT_PAVILION_HALF_WIDTH_BASE, HUNT_ACROTERION_TOP_Y, HUNT_PEDESTAL_FRONT_Z],
} as const satisfies { readonly min: Vec3; readonly max: Vec3 };
// The int-* proposals were measured on the decoded floor map, whose frame sits 3.1 m +Z of the world frame (docs/research/interior.md, correction of 2026-10-11).
const MAP_Z_SHIFT = -3.1;
const mapLook = (p: Vec3, t: Vec3, fov: number): PresetCamera => look([p[0], p[1], p[2] + MAP_Z_SHIFT], [t[0], t[1], t[2] + MAP_Z_SHIFT], fov);

export const PRESETS: readonly ViewPreset[] = [
  // North of the axis the sun picks out the columns. On phones the eye stands over the avenue, clear of the East 83rd Street signal.
  // Move between those two positions, so the camera never swings into the trees or the windows of the opposite row.
  {
    id: 'entrance',
    label: 'Entrance, from across Fifth Avenue',
    group: 'exterior',
    camera: {
      kind: 'box', ...ENTRANCE_FRONT,
      wide: { aspect: 16 / 9, direction: bearing(25, -6), margin: 1 },
      tall: { aspect: 3 / 8, direction: bearing(49, -5), margin: 0.382, through: 3 / 4 },
      control: [34, 8.8, 31],
    },
  },
  { id: 'front', label: 'Front, from Fifth Avenue', group: 'exterior', camera: { kind: 'fit', direction: [0, 0.16, 1], margin: 1 } },
  { id: 'aerial-ne', label: 'Aerial from north-east', group: 'exterior', camera: { kind: 'fit', direction: [1, 0.85, 1] } },
  { id: 'aerial-sw', label: 'Aerial from south-west', group: 'exterior', camera: { kind: 'fit', direction: [-1, 0.85, -1] } },
  // Slightly south of straight down, so north (+X) is up on screen.
  { id: 'top', label: 'Top, north up', group: 'exterior', camera: { kind: 'fit', direction: [-0.002, 1, 0], margin: 1.02 } },
  { id: 'ref-front-axis', label: 'Photo: front on the axis', group: 'exterior', camera: look([0, 1.7, 44], [0, 14, 0], 50) },
  { id: 'ref-front-street', label: 'Photo: front from the street', group: 'exterior', camera: look([2, 1.6, 44.5], [0, 11.9, 0], 52) },
  { id: 'ref-column-pair-north', label: 'Photo: north column pair', group: 'exterior', camera: look([60, 1.6, 40], [27, 20, 2], 14) },
  { id: 'ref-entrance-up', label: 'Photo: central arch from the landing', group: 'exterior', camera: look([-2, 5.3, 7], [0, 17, 0], 70) },
  { id: 'ref-fountain-north', label: 'Photo: from the north fountain', group: 'exterior', camera: look([46, 1.4, 21], [5, 9, 2], 55) },
  { id: 'ref-park-south', label: 'Photo: south side from the park', group: 'exterior', camera: look([-207, 3.5, -104], [-151.6, 9.5, -96.7], 47.3) },
  { id: 'ref-park-northwest', label: 'Photo: American Wing from the park', group: 'exterior', camera: look([163.2, 6.5, -144], [144.3, 16.0, -98.7], 40.7) },
  // The research's (230, 6, -110) stood outside the site (SITE_MAX_X 200); this camera is the roche-north modeller's fit to the Sackler glass.
  // ref-park-south, ref-park-northwest, int-dendur-se, int-engelhard-north, int-lehman-pyramid-up, int-medieval-hall-east and both Great Hall views were refitted against their photos by the modellers (2026-10-11).
  { id: 'ref-park-north', label: 'Photo: north side from the park', group: 'exterior', camera: look([178, 7, -118], [145, 12, -68], 45) },
  // Park at the top, Fifth Avenue at the bottom, north to the right.
  { id: 'ref-plan-ortho', label: 'Photo: plan from above', group: 'exterior', camera: look([0, 600, -85], [0, 0, -85], 30, [0, 0, -1]) },
  { id: 'int-great-hall-balcony-south', label: 'Great Hall from the north balcony', group: 'interior', camera: look([25.61, L2 + EYE, -17.54], [6.12, 8.09, -17.49], 52.8) },
  { id: 'int-great-hall-floor-north', label: 'Great Hall floor, looking north', group: 'interior', camera: look([2.57, L1 + EYE, -15.33], [21.38, 10.58, -20.07], 45.5) },
  { id: 'int-grand-stair-west', label: 'Grand Staircase, looking west', group: 'interior', camera: mapLook([0, L2 + EYE, -27], [0, L2 + 3, -62], 68) },
  { id: 'int-dendur-se', label: 'Temple of Dendur from the south-east', group: 'interior', camera: look([118.8, 6.7, -71.5], [141, 9.5, -90], 35) },
  { id: 'int-engelhard-north', label: 'American Wing court, looking north', group: 'interior', camera: look([67.195, 5.85, -113.769], [77.195, 7.734, -114.013], 53.94) },
  { id: 'int-greek-roman-court', label: 'Greek and Roman court', group: 'interior', camera: look([-101.97, 5.763, -21.77], [-117.59, 5.643, -25.22], 45) },
  { id: 'int-arms-armor-court', label: 'Arms and Armor court', group: 'interior', camera: look([61.1, L1 + 1.7, -82.64], [70.04, L1 + 3.2, -80.16], 48) },
  { id: 'int-medieval-hall-east', label: 'Medieval Sculpture Hall, looking east', group: 'interior', camera: look([0, L1 + 1.59, -118.8], [0, L1 + 15.92, -83.32], 53) },
  { id: 'int-lehman-pyramid-up', label: 'Lehman Wing court, looking up', group: 'interior', camera: look([-9.51, LG + 1.74, -150.83], [-4.94, 8.3, -150.87], 45) },
  // The collection's spaces that had no view of their own (src/model/collection/spaces-b.ts), each with its artworks in view.
  // The Petrie Court's camera stands 1.34 m clear of the east end block's podium (src/model/core/weston-ends.ts), whose cap reaches 1.76 m out from the 1888 front.
  { id: 'int-petrie-court', label: 'Petrie Court, looking west', group: 'interior', camera: look([-52.8, L1 + EYE, -70.4], [-57.8, L1 + 1.2, -112], 52) },
  { id: 'int-lehman-galleries', label: 'Lehman Wing, a paintings room', group: 'interior', camera: look([-5.2, L1 + EYE, -169.2], [-11.4, 5.35, -171.6], 60) },
  { id: 'int-great-hall-balcony-west', label: 'Great Hall balcony and its cases', group: 'interior', camera: look([28.6, L2 + EYE, -29.0], [-24, L2 + 0.9, -30.4], 55) },
  { id: 'int-european-paintings-600', label: 'European Paintings, gallery 600', group: 'interior', camera: look([6.2, L2 + EYE, -70.3], [-6, L2 + 2.6, -74.6], 76) },
  { id: 'int-greek-galleries', label: 'Greek Art, gallery 153', group: 'interior', camera: look([-88.2, L1 + EYE, -17.6], [-50, L1 + 1.9, -17.6], 55) },
];

/** The preset the page opens with when the query names none. */
export const DEFAULT_PRESET = 'entrance';

export function presetById(id: string): ViewPreset | undefined {
  return PRESETS.find((preset) => preset.id === id);
}

export interface CameraPose {
  readonly position: Vector3;
  readonly target: Vector3;
  /** Vertical field of view in degrees. */
  readonly fov: number;
}

const UP = new Vector3(0, 1, 0);

/**
 * A camera looking at the centre of `box` from `direction` (toward the camera), as close as it can be with every corner of the box inside the view,
 * then `margin` times that distance. Tighter than a sphere fit for flat sites.
 */
export function fitBox(box: Box3, direction: Vector3, fovDeg: number, aspect: number, margin = 1): CameraPose {
  const centre = box.getCenter(new Vector3());
  const back = direction.clone().normalize();
  const basis = new Matrix4().lookAt(back, new Vector3(), Math.abs(back.y) > 0.999 ? new Vector3(1, 0, 0) : UP);
  const right = new Vector3().setFromMatrixColumn(basis, 0);
  const up = new Vector3().setFromMatrixColumn(basis, 1);
  const tanY = Math.tan(MathUtils.degToRad(fovDeg) / 2);
  const tanX = tanY * aspect;
  let distance = 0;
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) {
        const v = new Vector3(x, y, z).sub(centre);
        const depth = v.dot(back);
        distance = Math.max(distance, depth + Math.abs(v.dot(right)) / tanX, depth + Math.abs(v.dot(up)) / tanY);
      }
    }
  }
  return { position: centre.clone().addScaledVector(back, Math.max(distance, 5) * margin), target: centre, fov: fovDeg };
}

/**
 * Where a preset puts the camera for a model with `bounds`, seen at `aspect`. The orbit controls keep +Y up, so a straight-down or straight-up view
 * with another `up` is taken from a hair beside the axis, on the side that turns that `up` to the top of the screen (the same image).
 * At the two framing shapes or beyond them a box uses the corresponding fit. Hold the phone pose through the portrait range.
 * Interpolate the eye between the two positions on a logarithmic scale, keeping the box centre fixed.
 */
export function resolvePreset(preset: ViewPreset, bounds: Box3, aspect: number): CameraPose {
  const camera = preset.camera;
  if (camera.kind === 'look') {
    const position = new Vector3(...camera.position);
    const target = new Vector3(...camera.target);
    if (camera.up !== undefined) position.addScaledVector(new Vector3(...camera.up).normalize(), -1e-3 * position.distanceTo(target));
    return { position, target, fov: camera.fov ?? DEFAULT_FOV };
  }
  if (camera.kind === 'box') {
    const { wide, tall } = camera;
    const box = new Box3(new Vector3(...camera.min), new Vector3(...camera.max));
    const phone = fitBox(box, new Vector3(...tall.direction), DEFAULT_FOV, Math.min(aspect, tall.aspect), tall.margin);
    if (aspect <= tall.through) return phone;
    const landscape = fitBox(box, new Vector3(...wide.direction), DEFAULT_FOV, Math.max(aspect, wide.aspect), wide.margin);
    if (aspect >= wide.aspect) return landscape;
    const t = Math.log(aspect / tall.through) / Math.log(wide.aspect / tall.through);
    const arc = new QuadraticBezierCurve3(phone.position, new Vector3(...camera.control), landscape.position);
    return { ...phone, position: arc.getPoint(t) };
  }
  const box = bounds.isEmpty() ? new Sphere(new Vector3(), 50).getBoundingBox(bounds.clone()) : bounds;
  return fitBox(box, new Vector3(...camera.direction), DEFAULT_FOV, aspect, camera.margin ?? 1.05);
}
