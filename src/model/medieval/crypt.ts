/**
 * Gallery 302 below the Grand Staircase. The Met describes a bare brick crypt (docs/research/interior.md, The medieval galleries).
 * The map gives the entries, the two rows of piers and the curve round the back of the apse. The shallow vaults, thicknesses and
 * lighting are estimates. Photos #180–182 in interior-images.md show the neighbouring rooms.
 */
import { CRYPT, STAIR_OUTER_X } from '../hunt/dims.js';
import { arched, band, BRICK, field, LIT, reveal, wallAt } from './fabric.js';
import { CRYPT_LIGHTS } from './lamps.js';
import type { Pen } from './pen.js';
import { FLOOR, stuff } from './tones.js';

const X = CRYPT.x - 0.004;
const [WEST, EAST] = [CRYPT.west + 0.01, CRYPT.east - 0.01];
const [SPRING, CROWN, TOP] = [2.72, 3.22, 3.3];

interface Niche { readonly half: number; readonly spring: number }

/** A ring of brick inside the plaster niche, a continuous reveal and a wall under the vault. */
function entrance(pen: Pen, s: number, niche: Niche): void {
  const half = s < 0 ? CRYPT.south : CRYPT.north;
  const door = arched(0, half, 0, CRYPT.spring);
  const ring = arched(0, half + 0.24, 0, CRYPT.spring);
  const arch = arched(0, niche.half, 0, niche.spring);
  pen.at(wallAt(s * STAIR_OUTER_X, CRYPT.z, s < 0 ? 'south' : 'north')).use(BRICK);
  field(pen, -niche.half, 0, niche.half, niche.spring, 0.05, [ring]);
  pen.board([...arch.slice(1, -1)].reverse(), 0.05, 0.05, 'f');
  band(pen, door, ring, 0.09);
  reveal(pen, ring, 0.05, 0.09);
  reveal(pen, door, X - STAIR_OUTER_X, 0.09);
  pen.at(wallAt(s * X, CRYPT.z, s < 0 ? 'north' : 'south'));
  const [a, b] = [WEST - CRYPT.z, EAST - CRYPT.z];
  field(pen, s < 0 ? -b : a, 0, s < 0 ? -a : b, TOP, 0, [door]);
}

/** Brick piers either side of the middle aisle. An arch springs across each gap in the map. */
function divider(pen: Pen, x: number): void {
  const [from, to, thick] = [-53.25, -49.47, 0.11];
  const mid = (from + to) / 2;
  const way = arched(mid, to - mid, 0, 2.05, 0.57);
  pen.at(wallAt(x, 0, 'south')).use(BRICK);
  field(pen, WEST, 0, EAST, TOP, thick, [way]);
  reveal(pen, way, -thick, thick);
  pen.at(wallAt(x, 0, 'north'));
  field(pen, -EAST, 0, -WEST, TOP, thick, [arched(-mid, to - mid, 0, 2.05, 0.57)]);
}

export function crypt(pen: Pen, niche: Niche): void {
  for (const s of [-1, 1]) {
    entrance(pen, s, niche);
    divider(pen, s * X / 3);
  }
  pen.at(wallAt(0, EAST, 'west')).use(BRICK);
  field(pen, -X, 0, X, TOP, 0);
  pen.at(wallAt(0, WEST, 'east'));
  // The apse projects into the west end, as on the floor map, without shifting the display in 303.
  const [half, depth] = [2.57, 2.35];
  field(pen, -X, 0, -half, TOP, 0);
  field(pen, half, 0, X, TOP, 0);
  pen.skin(20, 1, (i, j) => {
    const a = Math.PI * (i / 20 - 0.5);
    return [half * Math.sin(a), j * TOP, depth * Math.cos(a)];
  });
  pen.at(null);
  for (const centre of [-2 * X / 3, 0, 2 * X / 3]) {
    pen.skin(14, 1, (i, j) => {
      const a = Math.PI * (i / 14 - 0.5);
      return [centre + X / 3 * Math.sin(a), FLOOR + SPRING + (CROWN - SPRING) * Math.cos(a), j === 0 ? WEST : EAST];
    });
  }
  const metal = stuff('#53402e', 0.42, 'plaster');
  const opal = LIT('#ffdfaa', 0.8);
  for (const { x, y, z } of CRYPT_LIGHTS) {
    pen.at(wallAt(x, z, 'east', y)).use(metal).lathe([[0.16, 0.06], [0.16, 0.2]], 10, 50);
    pen.use(opal).lathe([[0, -0.04], [0.12, -0.02], [0.16, 0.06]], 10, 50);
  }
  pen.at(null);
}
