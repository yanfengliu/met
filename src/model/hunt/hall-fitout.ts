/**
 * The Great Hall's fit-out: the flowers in the four pedimented pier niches, the lamps (./hall-lamps.ts) and the lobby's furniture and signs (./hall-lobby.ts),
 * the seated king (./hall-king.ts), and, from Kevin Roche's 1970 renovation, the round information desk with the tall arrangement in the vase at its middle (./information-desk.ts).
 * Evidence: P1 (Daderot 2020) for the desk, on the axis of the nave, and the flowers; P2 (TheCatalyst31 2025) for the lamps. No step here gives light:
 * ./lamps.ts lists what the light tracer reads.
 */
import { Matrix4, Vector3 } from 'three';

import type { StepDef } from '../../build/types.js';
import { carvingGeometry, sculptureMaterial } from '../collection/sculpture/far.js';
import { carvingDetail } from '../collection/sculpture/form.js';
import { ProfilePen } from '../lib/index.js';
import { latheInto } from '../lib/sweep.js';
import { MAIN, NAVE_MID_Z } from './dims.js';
import { deskBouquet, nicheBouquet } from './flowers.js';
import { lazy, pruned } from './hall-build.js';
import { PIER, SIDES } from './hall-dims.js';
import { KING_FIGURE } from './hall-king.js';
import { lamps } from './hall-lamps.js';
import { lobby } from './hall-lobby.js';
import { HALL_NICHE } from './hall-niche.js';
import { kingPlace } from './hall-pharaoh.js';
import { Fittings, print } from './hall-print.js';
import { counterStone, DESK, deskContents, deskStone } from './information-desk.js';
import { hunt } from './materials.js';
import { at } from './shapes.js';

const nicheFlowers = lazy(() => pruned(nicheBouquet()));
const deskFlowers = lazy(() => pruned(deskBouquet()));
const desk = lazy(deskStone);
const fittings = lazy(deskContents);

/** The niches' urn (P1): a wide pale grey bowl on a stem and a square plinth, open 0.14 m deep. */
export const URN = { height: 0.54, mouth: 0.26, floor: 0.4 } as const;
export const nicheUrn = lazy(() => new Fittings().plain('#b4b4b8', { rough: 0.35 }, (b) => {
  b.box([-0.21, 0, -0.21], [0.21, 0.072, 0.21]);
  latheInto(b, new ProfilePen(0, 0.072).to(0.14, 0.072).to(0.14, 0.095).to(0.075, 0.14).to(0.052, 0.225).to(0.075, 0.25).to(0.06, 0.285).to(0.15, 0.33).to(0.24, 0.405).to(0.272, 0.48).to(0.292, 0.51).to(0.292, URN.height)
    .to(URN.mouth, URN.height).to(0.23, 0.47).to(0, URN.floor).open(), { segments: 16 });
}).build());

/** How far the urn's middle stands out from the pier's face: it stands behind it, in the niche (P1). */
export const URN_OUT = -0.2;

export const fitoutSteps: readonly StepDef[] = [
  {
    id: 'great-hall-fitout',
    chapter: 'hunt-1902',
    year: '1902',
    title: 'Light and furnish the Great Hall',
    detail: 'Flowers fill the four pedimented niches of the centre piers, opal lamps hang on chains under the balcony, and kiosks, signs, benches and mats make the hall a lobby.',
    build(kit) {
      for (const side of SIDES) {
        for (const x of [-8.64, 8.64]) {
          const turn = side.out > 0 ? Math.PI : 0;
          const z = side.z - side.out * (PIER.proud + URN_OUT);
          kit.add(nicheUrn(), print, at(x, MAIN + HALL_NICHE.sill, z, turn));
          kit.add(nicheFlowers(), hunt.flowers, at(x, MAIN + HALL_NICHE.sill + URN.height, z, turn));
        }
      }
      lamps(kit);
      lobby(kit);
    },
  },
  {
    id: 'great-hall-king',
    chapter: 'hunt-1902',
    year: '1902',
    title: 'Seat the granite king in the nave',
    detail: "A king of dark granite, twice a man's size, sits on the nave's axis facing the desk, under two lamps on the rims of the domes' eyes.",
    build(kit) {
      const { id, size, foot, middle } = KING_FIGURE;
      const [geometry, detail] = [carvingGeometry(KING_FIGURE), carvingDetail(id, size)];
      if (!geometry || !detail) throw new Error('The seated king has no carving.');
      kit.addDetailed(geometry, sculptureMaterial, kingPlace().multiply(new Matrix4().makeTranslation(0, foot, middle)).scale(new Vector3(size.w, size.h, size.d)), null, detail);
    },
  },
];

/** Roche's 1970 desk: composed into chapter `roche-steps-lehman-1975`, the era it was built in, not Hunt's. */
export const greatHallDesk1970Steps: readonly StepDef[] = [
  {
    id: 'great-hall-desk',
    chapter: 'roche-steps-lehman-1975',
    year: '1970',
    title: 'Set the round information desk',
    detail: "Kevin Roche's 1970 renovation put a round information desk on the axis of the nave, a wide dome of flowering branches rising from the vase at its middle.",
    build(kit) {
      // P1 shows the desk on the camera's line down the middle of the nave.
      const here = at(0, MAIN, NAVE_MID_Z);
      kit.add(desk(), counterStone, here);
      kit.add(fittings(), print, here);
      kit.add(deskFlowers(), hunt.flowers, at(0, MAIN + DESK.mouth - 0.13, NAVE_MID_Z));
    },
  },
];
