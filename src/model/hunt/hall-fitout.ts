/**
 * The Great Hall's fit-out: the flowers in the four pedimented pier niches, the lamps (./hall-lamps.ts) and the lobby's furniture and signs (./hall-lobby.ts),
 * and, from Kevin Roche's 1970 renovation, the round information desk with the tall arrangement in the vase at its middle (./information-desk.ts).
 * Evidence: P1 (Daderot 2020) for the desk, on the axis of the nave, and the flowers; P2 (TheCatalyst31 2025) for the lamps. No step here gives light:
 * ./lamps.ts lists what the light tracer reads.
 */
import type { StepDef } from '../../build/types.js';
import { ProfilePen } from '../lib/index.js';
import { latheInto } from '../lib/sweep.js';
import { MAIN, NAVE_MID_Z } from './dims.js';
import { deskBouquet, nicheBouquet } from './flowers.js';
import { lazy } from './hall-build.js';
import { PIER, SIDES } from './hall-dims.js';
import { lamps } from './hall-lamps.js';
import { lobby } from './hall-lobby.js';
import { HALL_NICHE } from './hall-piers.js';
import { Fittings, print } from './hall-print.js';
import { counterStone, DESK, deskContents, deskStone } from './information-desk.js';
import { hunt } from './materials.js';
import { at } from './shapes.js';

const nicheFlowers = lazy(nicheBouquet);
const deskFlowers = lazy(deskBouquet);
const desk = lazy(deskStone);
const fittings = lazy(deskContents);

/** The niches' urn (P1): a pale glazed bowl on a foot, wide enough for a bush, open 0.14 m deep. */
export const URN = { height: 0.6, mouth: 0.2, floor: 0.46 } as const;
export const nicheUrn = lazy(() => new Fittings().plain('#d8d6c6', { rough: 0.3 }, (b) => {
  latheInto(b, new ProfilePen(0, 0).to(0.13, 0).to(0.135, 0.02).to(0.1, 0.05).to(0.085, 0.09).to(0.15, 0.15).to(0.215, 0.24).to(0.235, 0.33).to(0.22, 0.43).to(0.185, 0.51).to(0.185, 0.54).to(0.22, 0.575).to(0.225, URN.height)
    .to(URN.mouth, URN.height).to(0.165, 0.54).to(0.18, URN.floor).to(0, URN.floor).open(), { segments: 18 });
}).build());

/** How far the urn's middle stands from the pier's face: near the front of the niche's shelf, so that light reaches the wall behind the flowers. */
export const URN_OUT = 0.5;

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
