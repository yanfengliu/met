/**
 * The walls this area builds on lines it shares with newer wings (the coordinator's rule: the older block builds the shared wall): the north end pavilion's and
 * the Morgan wing's walls against the Sackler Wing (1978) and the American Wing (1980), and the south wings' walls against the Rockefeller (1982) and Kravis (1990)
 * wings. They stood as outside walls until those wings closed round them. Plain ashlar with a coping, PARTY_WALL thick, outer face on the block line.
 * Where a newer wing rose higher than the old roof beside it, the shared wall was carried up past the new roof: the raises below, built in steps of the newer
 * wings' chapters, so the walls keep their 1910 and 1926 heights until then. Without them the Dendur hall, the Engelhard Court and the Rockefeller and Kravis
 * galleries show sky between the old coping and their roofs (seen from inside, 2026-10-13).
 */
import type { Kit } from '../../build/types.js';
import { palette } from '../palette.js';
import { END_PARAPET_Y, KRAVIS_LINE_TOP_Y, LEVEL_1, LEVEL_2_NORTH, LINK_TIER, MORGAN_ROOF_Y, PARTY_WALL, SLAB, SOUTH_LINK } from './dims.js';
import { WALL_FOOT_Y } from './facade-parts.js';
import { COURT_WALL, COURT_X0 } from '../roche-south/kravis.js';
import { addBox } from './shapes.js';

/** A passage through a party wall: from `a` to `b` along its line (world X or Z), between heights `y0` and `y1`. */
export interface Passage {
  readonly a: number;
  readonly b: number;
  readonly y0: number;
  readonly y1: number;
}

/** One party wall: a line of the block outline and the side its outer face looks to. */
interface Party {
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;
  /** The outward side: the wall's mass lies on the other side of the line. */
  readonly out: '+x' | '-x' | '+z' | '-z';
  /** Top of the coping. */
  readonly top: number;
  readonly passage?: Passage;
}

/** A shared wall carried up: the wall it stands on, and the new coping's top. */
interface Raise {
  readonly wall: Party;
  readonly top: number;
}

/** The Morgan wing's walls stop a parapet above its lower roof. */
const MORGAN_PARAPET_Y = MORGAN_ROOF_Y + 1.0;

/** E: a doorway's height through a party wall, as the Kravis Wing's main-floor doorways (roche-south/kravis.ts); the map gives none. */
const DOORWAY_HEIGHT = 4.0;

/**
 * The way from Arms and Armor into the Engelhard Court (work unit 2, M4): the map's corridor X 72.56..74.86 from gallery 374 to the court's east walk, with
 * a door at each end, through this wall on Z −96.0 (interior.md, The Charles Engelhard Court). Without it nothing on the main floor reached the American Wing.
 * Like the Dendur east walk's, the opening stands in the wall from its own campaign.
 */
export const ENGELHARD_PASSAGE: Passage = { a: 72.56, b: 74.86, y0: LEVEL_1, y1: LEVEL_1 + DOORWAY_HEIGHT };

/** D: the map's corridor from Exhibition Gallery 199 into gallery 549 is X −63.80..−62.03, 1.77 m wide (interior.md, Other skylit volumes). */
const PETRIE_CORRIDOR_WIDTH = 1.77;

/**
 * The way from the Greek and Roman galleries into the Petrie Court's wing (work unit 2, M4): the map's corridor from Exhibition Gallery 199 to the east end
 * of gallery 549, whose doors open into the court (interior.md, Other skylit volumes). The map's corridor runs through the link's west wall, which its floor 2
 * draws on Z −64.85; here it opens through this wall on the block line, 0.09 m west of that (SOUTH_LINK.z0, moved from Z −69.0 by work unit 22 when the court
 * was carried out to its real east end), as wide as on the map, its north side on the south face of the court's limestone wall (roche-south/kravis.ts;
 * 0.22 m south of the map's), so that wall is not cut. It does not need Weston's 1888 door, which opens (work unit 2, M2b) but which reach.test.ts counts shut.
 */
export const PETRIE_PASSAGE: Passage = { a: COURT_X0 - COURT_WALL - PETRIE_CORRIDOR_WIDTH, b: COURT_X0 - COURT_WALL, y0: LEVEL_1, y1: LEVEL_1 + DOORWAY_HEIGHT };

/**
 * The way from the Greek and Roman galleries into the Rockefeller Wing: the map's doorway between galleries 340 and 341, 4.8 m wide. Without it nothing in that
 * wing, and with roche-south/doorways.ts nothing in the Kravis and Wallace Wings' main floor beyond it, was reached from the older galleries.
 */
export const ROCKEFELLER_PASSAGE: Passage = { a: -99.39, b: -94.55, y0: LEVEL_1, y1: LEVEL_1 + DOORWAY_HEIGHT };

const SACKLER_X118: Party = { x0: 118.0, z0: -96.0, x1: 118.0, z1: -41.3, out: '+x', top: MORGAN_PARAPET_Y };
const AMERICAN_Z96: Party = { x0: 49.4, z0: -96.0, x1: 118.0, z1: -96.0, out: '-z', top: MORGAN_PARAPET_Y, passage: ENGELHARD_PASSAGE };
const ROCKEFELLER_X88: Party = { x0: -88.1, z0: SOUTH_LINK.z0, x1: -88.1, z1: -38.5, out: '-x', top: LINK_TIER.top };
const KRAVIS_LINE: Party = { x0: -88.1, z0: SOUTH_LINK.z0, x1: -49.7, z1: SOUTH_LINK.z0, out: '-z', top: LINK_TIER.top, passage: PETRIE_PASSAGE };

/**
 * The Temple of Dendur hall runs on past this block line, to Z −35.7 (exterior.md [K3], the roche-north modeller): on the main floor its east walkway lies inside
 * the end pavilion here, and the map draws no wall on Z −41.3 from the hall's south side (X 118.07) to the foot of its glass wall (X 151.95, interior.md, The
 * Temple of Dendur). The wall stands open there under the pavilion's second floor, the way into the hall from the Egyptian galleries.
 */
const DENDUR_EAST_WALK: Passage = { a: 118.07, b: 151.95, y0: LEVEL_1, y1: LEVEL_2_NORTH - SLAB };

/** Under the gutters of the Sackler Wing's glass ridges, and at the foot of the Engelhard Court's short glass slope (../roofscape/american-roofs.ts). */
const SACKLER_GUTTER_Y = 21.25;
const COURT_SLOPE_FOOT_Y = 20.3;

/** North campaign: against the Sackler Wing (Z −41.3 and X 118.0) and the American Wing (Z −96.0). */
export const NORTH_PARTY: readonly Party[] = [{ x0: 118.0, z0: -41.3, x1: 153.13, z1: -41.3, out: '-z', top: SACKLER_GUTTER_Y, passage: DENDUR_EAST_WALK }, SACKLER_X118, AMERICAN_Z96];

/** South campaign: against the Kravis Wing (Z −64.94, SOUTH_LINK.z0) and the Rockefeller Wing (X −88.1 and Z −38.5). */
export const SOUTH_PARTY: readonly Party[] = [KRAVIS_LINE, ROCKEFELLER_X88, { x0: -151.61, z0: -38.5, x1: -88.1, z1: -38.5, out: '-z', top: END_PARAPET_Y, passage: ROCKEFELLER_PASSAGE }];

/**
 * 1978–1980: the Dendur hall's glass roof and the Engelhard Court's slope (20.05 at Z −96) stand over the Morgan wing's parapet; its walls rise to them.
 */
export const NORTH_RAISES: readonly Raise[] = [
  { wall: SACKLER_X118, top: SACKLER_GUTTER_Y },
  { wall: AMERICAN_Z96, top: COURT_SLOPE_FOOT_Y },
];

/**
 * 1982–1990: the Rockefeller Wing's roof (19.6 under a 20.9 parapet, roche-south) and the Kravis Wing's (dims.ts KRAVIS_LINE_TOP_Y) stand over the south link's
 * cornice; the link's south wall rises to the south pavilion's parapet, which meets it at the corner (−88.1, −38.5), and its park wall to the Kravis parapet.
 */
export const SOUTH_RAISES: readonly Raise[] = [
  { wall: ROCKEFELLER_X88, top: END_PARAPET_Y },
  { wall: KRAVIS_LINE, top: KRAVIS_LINE_TOP_Y },
];

/** The wall's plan box [x0, x1, z0, z1]: its outer face on the line, PARTY_WALL deep on the inner side. */
function plan(p: Party): readonly [number, number, number, number] {
  const t = PARTY_WALL;
  if (p.out === '-z') return [p.x0, p.x1, p.z0, p.z0 + t];
  if (p.out === '+z') return [p.x0, p.x1, p.z0 - t, p.z0];
  if (p.out === '+x') return [p.x0 - t, p.x0, p.z0, p.z1];
  return [p.x0, p.x0 + t, p.z0, p.z1];
}

/**
 * Full-length sill and lintel, piers between. Even the narrow jambs beside the Dendur opening are separate closed blocks.
 * These pieces instance with the solid walls and the pavilion seam without joining across the openings.
 */
function addWall(kit: Kit, p: Party, y0: number, top: number): void {
  const [x0, x1, z0, z1] = plan(p);
  const end = top - 0.3;
  const door = p.passage;
  if (door === undefined || door.y0 >= end || door.y1 <= y0) {
    addBox(kit, palette.limestone, x0, y0, z0, x1, end, z1);
  } else {
    const sill = Math.max(y0, door.y0);
    const head = Math.min(end, door.y1);
    if (sill > y0) addBox(kit, palette.limestone, x0, y0, z0, x1, sill, z1);
    if (end > head) addBox(kit, palette.limestone, x0, head, z0, x1, end, z1);
    const alongX = p.out === '-z' || p.out === '+z';
    addBox(kit, palette.limestone, x0, sill, z0, alongX ? door.a : x1, head, alongX ? z1 : door.a);
    addBox(kit, palette.limestone, alongX ? door.b : x0, sill, alongX ? z0 : door.b, x1, head, z1);
  }
  addBox(kit, palette.limestoneDark, x0 - 0.05, top - 0.3, z0 - 0.05, x1 + 0.05, top, z1 + 0.05);
}

/** The party walls, rising from the outer walls' foot to the parapet, with a dark coping. */
export function buildPartyWalls(kit: Kit, walls: readonly Party[]): void {
  walls.forEach((p) => {
    addWall(kit, p, WALL_FOOT_Y, p.top);
  });
}

/** The raised walls, from the old coping up to the new one; the old coping stays in the wall as a band. */
export function buildRaisedWalls(kit: Kit, raises: readonly Raise[]): void {
  raises.forEach(({ wall, top }) => {
    addWall(kit, wall, wall.top, top);
  });
}
