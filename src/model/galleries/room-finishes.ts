/**
 * How the numbered galleries beyond the rooms finished by hand are finished: their walls' paint and mouldings, doors, floors and ceilings, by department and,
 * where a photograph shows the room itself, by room (docs/research/interior-images.md #190 and the entries after it). A gallery without a finish here is finished
 * elsewhere and keeps the walls it has. Colours are read by eye in the photographs named, as reflectance and not as the camera shows them; heights are over the room's floor,
 * scaled from a work or a dado of known size, and lie under the photographs' where the model's roof is lower than the building's. E marks a choice: no
 * photograph of that room was found, and it takes its department's floor and mouldings with a colour of its own.
 */
import type { MapFloorId } from './types.js';

/** The dado: stone slabs under a dark groove, a board with raised panels, or the wall's own plaster under a rail. */
export type Dado = 'stone' | 'panelled' | 'plain';
/** The frame of a doorway: a flat band of stone with a dark gap round it, a moulded architrave, or a bare edge. */
export type Casing = 'stone' | 'moulded' | 'bare';
export type Tread = 'boards' | 'herringbone' | 'slabs' | 'terrazzo' | 'carpet' | 'mosaic';
/** A ceiling: a cove up to a laylight; a level plaster ceiling with tracks for the lamps; ribs under a shallow vault; a shallow vault from wall to wall. */
export type Overhead = 'laylight' | 'level' | 'ribs' | 'vault';

export interface Floor {
  readonly tread: Tread;
  readonly tint: string;
  /** The joints, and the strip along the walls where there is a `border`. */
  readonly joint: string;
  /** A slab's sides, or a board's length and width. */
  readonly size?: readonly [number, number];
  readonly border?: number;
}

export interface Finish {
  /** The walls' paint. */
  readonly wall: string;
  /** The skirting, the casings and the cornice. */
  readonly trim: string;
  readonly skirting: number;
  readonly dado?: { readonly kind: Dado; readonly height: number; readonly paint: string };
  /** The rail pictures hang from: its height, and the paint of the wall over it. */
  readonly rail?: { readonly height: number; readonly over: string };
  /** Tall panels over the dado, as French rooms have them: the colour of the mouldings that frame them. */
  readonly panels?: string;
  readonly casing: Casing;
  /** The doorways' height. */
  readonly door: number;
  readonly floor: Floor;
  readonly overhead: Overhead;
  readonly ceiling: string;
  /** The ceiling's height, and how far under it a cove or a vault springs. */
  readonly height: number;
  readonly rise: number;
  /** The room stands open to a slope of glass beside it, and its ceiling ends there. */
  readonly sky?: true;
  /** A room taken from an old house keeps its own ceiling, without a gallery's tracks for lamps. */
  readonly old?: true;
  /** A period room's ornament. See ./room-ornament.ts. */
  readonly ornament?: 'plaster' | 'tapestry' | 'paper' | 'oak';
}

const BY_GALLERY = new Map<string, Finish>();
const give = (finish: Finish, ...galleries: readonly number[]): void => { for (const g of galleries) BY_GALLERY.set(String(g), finish); };
const from = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const boards = (tint: string, width = 0.076, length = 1.65): Floor => ({ tread: 'boards', tint, joint: '#5d3f24', size: [length, width] });
const slabs = (tint: string, joint: string, size: readonly [number, number]): Floor => ({ tread: 'slabs', tint, joint, size });
const carpet = (tint: string, border?: number): Floor => ({ tread: 'carpet', tint, joint: '#44474a', ...(border === undefined ? {} : { border }) });
/** Oak in herringbone, redder than the American Wing's (#202, #204, #205). */
const HERRINGBONE: Floor = { tread: 'herringbone', tint: '#9a6338', joint: '#5d3f24' };
/** Dark oak in small squares, for the French rooms' parquet (#218). */
const PARQUET: Floor = { tread: 'mosaic', tint: '#6f4629', joint: '#3f2816' };
/** The wide old boards of the American rooms (#195, #196). */
const WIDE = boards('#8f6137', 0.27, 3.4);

// ── The American Wing ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Its picture galleries (#191, one of them; #190 and #192, gallery 760): pale warm grey walls over a dado of limestone 0.82 m high with a dark groove along its
 * top, doorways wholly lined with the stone, a thin black rail at 4.1 m and a band of the stone over it, white plaster rising to the laylight, strip oak inside
 * a border of stone. The photographs' doors are 3.2 m high and their laylight about 6 m; the model's roof leaves 5.3 m.
 */
const PICTURES: Finish = {
  wall: '#d8d3ca', trim: '#cfc7b7', skirting: 0,
  dado: { kind: 'stone', height: 0.82, paint: '#cfc7b7' },
  rail: { height: 4.06, over: '#cfc7b7' },
  casing: 'stone', door: 3,
  floor: { ...boards('#a5763f'), joint: '#bfb5a2', border: 0.34 },
  overhead: 'laylight', ceiling: '#efede8', height: 5.26, rise: 0.9,
};
give(PICTURES, ...from(755, 759), ...from(761, 772));
// Gallery 760 (#190): the same walls, oak laid in herringbone, and a white vault from wall to wall.
give({ ...PICTURES, floor: { tread: 'herringbone', tint: '#a5763f', joint: '#bfb5a2', border: 0.45 }, overhead: 'vault', rise: 0.96 }, 760);
// The furniture and silver of the eighteenth century, on the same floor: the grey-green of the wing's old woodwork (E).
give({ ...PICTURES, wall: '#96a79f' }, 703, ...from(747, 753));

/** A room of an old American house: plaster over a panelled dado, doors, cornice and skirting in one paint. */
const house = (wall: string, wood: string, floor: Floor = WIDE, more: Partial<Finish> = {}): Finish => ({
  wall, trim: wood, skirting: 0.16, dado: { kind: 'panelled', height: 0.86, paint: wood },
  casing: 'moulded', door: 2.4, floor, overhead: 'level', ceiling: '#ebe7dc', height: 3.5, rise: 0, old: true, ...more,
});
give(house('#e2d69c', '#77765f'), 718); // #195: pale yellow plaster, olive grey woodwork
give(house('#e3d8ba', '#4f7580'), 719); // #198: cream plaster, blue woodwork
give(house('#a9a589', '#7f8a78'), 720, 721); // E
give(house('#b98e42', '#e0d9c0', WIDE, { ornament: 'paper' }), 722); // #197: the Chinese paper's gold ochre over cream woodwork
give(house('#d8a17c', '#e6dcc0'), 724); // #196: salmon plaster, cream woodwork
give(house('#c9b46a', '#d9d3bd'), 725); // E
give(house('#8ea6a3', '#6d3320', carpet('#24457f')), 728); // #199: the scenic paper's blues over mahogany, a blue carpet
give(house('#d6cabd', '#7b7a61', carpet('#56643a')), 729); // #199: greyish plaster, olive woodwork, a green carpet
give(house('#e8e2d0', '#96562f', boards('#b58a55', 0.2, 3)), 734); // E: a Shaker room's white plaster and red-brown pegs and doors
give(house('#d9d5c0', '#e4e0cf', carpet('#a34a30')), 737); // #200
give(house('#dbd4ac', '#e6dfc4', carpet('#a8362c')), 738); // #200
give(house('#c9c3c1', '#e2dcc9', carpet('#93403a')), 739); // #200
give(house('#cdc3a2', '#452a18', boards('#8a5a30', 0.09, 2.2)), 740); // #200: dark oak in a library of 1859
give(house('#80522c', '#5a371c', boards('#7a4c28')), 741); // E: an oak stair hall
give(house('#8a5a32', '#6a4022', carpet('#4f6b6a')), 742); // E: a dressing room panelled in satinwood
give(house('#b8904c', '#4d3018', boards('#a5763f'), { dado: { kind: 'plain', height: 0.7, paint: '#4d3018' }, height: 4.1, ornament: 'oak' }), 745); // #201: ochre plaster between dark oak rails

/** The wing's galleries for decorative arts, by #193 (743): walls in one strong paint, with the rail and the skirting in it, over strips of light oak. */
const strong = (wall: string, more: Partial<Finish> = {}): Finish => ({
  wall, trim: wall, skirting: 0.18, dado: { kind: 'plain', height: 0.95, paint: wall }, casing: 'moulded', door: 2.6,
  floor: boards('#ab8250'), overhead: 'level', ceiling: '#ece9e1', height: 4.3, rise: 0, ...more,
});
give(strong('#8b8a4a'), 743, 744);
give(strong('#4f7277', { height: 3.6 }), 717, 730, 732, 754); // E
give(strong('#7f9489', { height: 3.6, trim: '#ddd8ca' }), 723); // E
give(strong('#a9bcc0', { height: 3.6, trim: '#e2ded2' }), 726, 727, 733); // E
give(strong('#94503f'), 731); // E
give(strong('#6c7f5d'), 736); // E
// Vanderlyn's panorama of Versailles, 3.6 m high, has 735 to itself (E): a high room in one quiet blue-grey, without a dado.
give({ wall: '#8d9ba3', trim: '#8d9ba3', skirting: 0.18, casing: 'bare', door: 2.6, floor: carpet('#5f666b'), overhead: 'level', ceiling: '#ece9e1', height: 5.4, rise: 0 }, 735);
/** The Luce Center (#194): a black ceiling over glass cases, reddish oak in small squares. */
give({ wall: '#dcd8ce', trim: '#26282a', skirting: 0.1, casing: 'bare', door: 2.6, floor: { tread: 'mosaic', tint: '#9c5f34', joint: '#4f2f1a' }, overhead: 'level', ceiling: '#1b1c1e', height: 3.4, rise: 0 }, 774);

// ── Nineteenth-century and modern art ────────────────────────────────────────────────────────────────────────────────────────────────

/** The nineteenth-century rooms (#202 to #206): a panelled dado, doors and a full cornice in one paint, white coves to a laylight, oak herringbone. */
const salon = (wall: string, wood: string, more: Partial<Finish> = {}): Finish => ({
  wall, trim: wood, skirting: 0.2, dado: { kind: 'panelled', height: 0.95, paint: wood }, casing: 'moulded', door: 2.85,
  floor: HERRINGBONE, overhead: 'laylight', ceiling: '#f0eee9', height: 5.2, rise: 0.95, ...more,
});
give(salon('#c4a986', '#e6e1d4', { dado: { kind: 'plain', height: 0.2, paint: '#e6e1d4' } }), 800); // #204: buff walls, white trim
give(salon('#97503f', '#c6c5b2'), 801); // #202: terracotta red over pale grey-green
give(salon('#6e7a5c', '#c9c6b4'), 802); // E
give(salon('#7d3a34', '#cfc6b2'), 803); // E
give(salon('#2f5f66', '#c8c5b6'), 804); // E
give(salon('#cbb06c', '#cbb06c'), 805, 827); // #206: straw yellow
give(salon('#6f7d8b', '#8c97a1'), 806, 813); // #206: blue-grey
give(salon('#a9bba0', '#b9c7b1'), 807, 829); // #206: pale green
give(salon('#a5bdca', '#b7c9d2'), 808, 818); // #206: pale blue
give(salon('#e0d9c7', '#8f877e'), 819, 822, 823, 824, 825); // #205: cream over warm grey
give(salon('#c8bfb2', '#8a8771'), 809, 810, 814, 815, 816, 817); // #203: warm grey over olive grey
give(salon('#d9d1bf', '#a29a8c'), 811, 812, 820, 821, 826, 828, 830); // between the two photographs' greys (E)

/** Modern art, by #216: warm white walls, a high moulded skirting, a level ceiling, a carpet. */
const MODERN: Finish = {
  wall: '#e6e3dc', trim: '#e9e6df', skirting: 0.24, casing: 'bare', door: 2.75, floor: carpet('#b4a894'),
  overhead: 'level', ceiling: '#f0eee9', height: 4.3, rise: 0,
};
give(MODERN, ...from(900, 913), ...from(916, 925));
give({ ...MODERN, floor: boards('#b08a59', 0.12, 2.4), height: 6.2 }, 914, 915);
/** Photographs (E): paler or darker greys, strips of oak. */
give({ ...MODERN, floor: boards('#9a7145'), height: 4 }, 851, 852);
give({ ...MODERN, wall: '#5e676c', trim: '#5e676c', floor: boards('#9a7145'), height: 4 }, 850);

// ── Asian art ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The galleries of Chinese painting and ceramics (#208): cream walls, a dark skirting, a grey-brown carpet inside an edge of slate, a level white ceiling. */
const CHINESE: Finish = {
  wall: '#ddd3be', trim: '#3a342e', skirting: 0.1, casing: 'bare', door: 2.75, floor: carpet('#6e655c', 0.22),
  overhead: 'level', ceiling: '#f0ede6', height: 4.3, rise: 0,
};
give(CHINESE, 200, 201, ...from(210, 216));
give({ ...CHINESE, floor: slabs('#5a5c5c', '#3c3e3e', [0.45, 0.45]) }, 209, 218); // E: beside the garden court, its grey tiles
/** Buddhist sculpture, 208 (#209): warm grey walls, blue-grey slate. */
give({ ...CHINESE, wall: '#b8ada2', trim: '#b8ada2', floor: slabs('#4b4d50', '#2f3134', [0.62, 0.31]), height: 4.6 }, 207, 208);
/** 206 (#210): white walls, a cove to a gridded laylight, pale terrazzo, doors cased in tan. */
give({ wall: '#e4e0d6', trim: '#b39a75', skirting: 0.14, casing: 'stone', door: 3.2, floor: { tread: 'terrazzo', tint: '#c8c3b7', joint: '#8f897d', size: [1.5, 1.5] }, overhead: 'laylight', ceiling: '#f0eee9', height: 6, rise: 1 }, 206);
/** Japan and Korea (E): quiet sand and celadon over dark stone or pale boards, wood at the doors. */
const JAPAN: Finish = { ...CHINESE, wall: '#c2b79f', trim: '#6b4f33', casing: 'moulded', door: 2.5, floor: slabs('#53534f', '#383836', [0.9, 0.45]) };
give(JAPAN, 223, 224, 225, 227, 228, 230, 231);
give({ ...JAPAN, wall: '#8d9a8a' }, 226, 229, 232);
give({ ...CHINESE, wall: '#c3cfc0', trim: '#dfe2d6', floor: boards('#b08a59') }, 233);
/** South Asian sculpture (#207): taupe walls, large brown-grey slabs, plinths in the walls' colour. */
const SOUTH_ASIA: Finish = { ...CHINESE, wall: '#a89887', trim: '#a89887', floor: slabs('#6f655b', '#4a433c', [1.2, 0.9]) };
give(SOUTH_ASIA, ...from(234, 238));
/** 239 to 244 (#211): olive grey walls over a stepped dado of the same, dark slate. */
give({ ...SOUTH_ASIA, wall: '#8b8675', trim: '#8b8675', dado: { kind: 'plain', height: 0.6, paint: '#8b8675' }, casing: 'moulded', floor: slabs('#4b4b49', '#323230', [0.9, 0.6]), height: 4.6 }, ...from(239, 244));
/** 245 to 248 (#212, through 249's doors): deep maroon. */
give({ ...SOUTH_ASIA, wall: '#6a2325', trim: '#6a2325', casing: 'moulded', floor: slabs('#7c726b', '#544c46', [1.1, 0.8]), height: 4.3 }, 245, 246, 247, 248);
/** 249 (#212): tall grey-beige walls under a cornice, pale sky blue over it, bluish and pinkish sandstone. */
give({ ...SOUTH_ASIA, wall: '#b9b2a5', trim: '#c4bdb0', rail: { height: 4.2, over: '#cbe0ea' }, casing: 'moulded', door: 3, floor: slabs('#aca7a5', '#7f7976', [1.1, 0.8]), height: 6 }, 249, 250);

// ── European sculpture and decorative arts ───────────────────────────────────────────────────────────────────────────────────────────

/** Its plain galleries: one paint, stone at the doors, grey-brown slabs (E). */
const sculpture = (wall: string, more: Partial<Finish> = {}): Finish => ({
  wall, trim: '#d3cab9', skirting: 0.2, casing: 'stone', door: 2.75, floor: slabs('#9b9183', '#6a6257', [0.9, 0.6]),
  overhead: 'level', ceiling: '#edeae2', height: 4.7, rise: 0, ...more,
});
/** French rooms (#218): tall panels in gilt mouldings over a low dado of the same paint, and dark parquet. */
const boiserie = (wall: string, gilt: string, more: Partial<Finish> = {}): Finish => ({
  wall, trim: wall, skirting: 0.14, dado: { kind: 'panelled', height: 0.8, paint: wall }, panels: gilt, casing: 'moulded', door: 2.75, floor: PARQUET,
  overhead: 'level', ceiling: '#e7e3da', height: 4.5, rise: 0, old: true, ...more,
});
const GILT = '#b98d43';
give(sculpture('#d9cfbb'), 500, 502, 503);
give(boiserie('#7a5230', '#5d3b20', { floor: slabs('#a2603f', '#6e4029', [0.3, 0.3]), ceiling: '#7d5a3a', height: 4.2 }), 501); // E: the studiolo's walnut
give(sculpture('#7a312c'), 504); // E
give(boiserie('#8d6236', '#6a4423', { floor: boards('#8a5a30', 0.24, 3), ceiling: '#9a7246', height: 3.4 }), 505); // E: a room of oak
give(boiserie('#cdb583', GILT, { height: 4.2 }), 506); // E: gilt and amber brocade
give(boiserie('#93a58e', GILT, { height: 4.2 }), 507); // E
give(strong('#2f4d47', { floor: boards('#7a5230', 0.2, 3) }), 508); // E
/** The British Galleries: dark boards; rooms from three houses (#219), and strong paints between them (E). */
const british = (wall: string, wood: string, more: Partial<Finish> = {}): Finish => ({ ...house(wall, wood, boards('#5f3f26', 0.2, 3)), height: 4.5, door: 2.75, ...more });
give(british('#46606a', '#46606a'), 509);
give(british('#6c5a48', '#4b3222'), 510);
give(british('#e3c25a', '#ece8dc', { ornament: 'plaster', floor: boards('#926236', 0.2, 3) }), 511); // #219: Kirtlington Park, yellow under white stucco
give(british('#5f7f72', '#5f7f72'), 512, 513);
give(british('#a32f43', '#e6e1d3', { ornament: 'tapestry' }), 514); // #219: Croome Court, crimson tapestry and white stucco
give(british('#8f9b87', '#e8e5da', { ornament: 'plaster', ceiling: '#8f9b87' }), 515); // #219: Lansdowne House, grey-green and white
give(british('#7f8f9b', '#dedbd0'), 516);
// 520 and 521, the long galleries of the oldest wings (E).
give(sculpture('#b9b1a1', { floor: slabs('#8d8579', '#5f584e', [0.9, 0.6]) }), 520);
// Only the thin finish over the floor and the gallery text. Match the warm grey and dark paving in ../core/vaux-stairs.ts (#60–62).
give(sculpture('#8c8377', { height: 6.28, floor: slabs('#64564a', '#483b32', [0.9, 0.6]) }), 521);
give(boiserie('#c9cdbd', '#e9e6d8'), 522, 523); // #218: the Hôtel Lauzun, off-white in one tone
give(strong('#33475f', { floor: PARQUET, trim: '#c9c1ab' }), 524); // E
give(boiserie('#e3dfd0', GILT), 525, 531, 547); // #218: the Hôtel de Varengeville, ivory and gold; 531 and 547 E
give(boiserie('#7fb0a2', GILT), 526); // #218: the Palais Paar, turquoise and gold
give(boiserie('#b1c2c9', GILT), 527); // #218: the Hôtel de Cabris, pale blue and gold
give(boiserie('#a9ac8c', GILT), 528, 529); // #218: the Hôtel de Tessé, sage and gold
give(strong('#6f8fa3', { floor: PARQUET, trim: '#dcd8cb', height: 4 }), 530); // E
give(strong('#7d3538', { floor: PARQUET, trim: '#cdbf9c' }), 532); // E
give(boiserie('#c3ccc9', GILT, { floor: HERRINGBONE }), 533); // E
give(sculpture('#87392f'), 536); // E
give(boiserie('#b9c9c0', GILT, { height: 3.9 }), 546); // #218: the Hôtel de Crillon
/** The Linsky rooms (E): cloth in deep colours over a dado, parquet. */
const linsky = (wall: string): Finish => ({ ...house(wall, '#d8cfb8', PARQUET), height: 4 });
give(linsky('#7c2f33'), 537, 541);
give(linsky('#4d6b62'), 538, 542);
give(linsky('#5f7587'), 539, 543);
give(linsky('#b59a63'), 540);
give(sculpture('#5b6b72'), 544); // E
give(strong('#3f6552', { trim: '#d3cab4', height: 4 }), 545); // E: a deep green, between the blues of the rooms beside it
give(sculpture('#d8d1c2', { height: 5.8 }), 549); // E: Petrie Court's light stone, with the ceiling clear of its 5.4 m arches
give(sculpture('#8f6a55'), 550); // E
give(sculpture('#c4c3b2'), 551);
give(sculpture('#8b9a8d'), 552);
give(sculpture('#a8b7c0'), 553);
give(sculpture('#8c4a3e'), 554);
give(sculpture('#6f7f74'), 555);
/** 556 (#213): beige walls over a skirting of light oak, a dark grey-green carpet, a white ceiling with tracks. */
give({ ...MODERN, wall: '#d2c7b1', trim: '#b58a55', skirting: 0.12, floor: carpet('#4c5650') }, 556);

// ── Greek, Roman, Near Eastern and Islamic art ───────────────────────────────────────────────────────────────────────────────────────

/** By #214 (169): pale grey walls under a small cornice, brown-grey limestone in running bond, stone at the doors. */
const classical = (wall: string, more: Partial<Finish> = {}): Finish => ({
  wall, trim: '#d2c9b8', skirting: 0.16, casing: 'stone', door: 2.75, floor: slabs('#a1978a', '#6f675c', [1.2, 0.6]),
  overhead: 'level', ceiling: '#eeebe4', height: 5, rise: 0, ...more,
});
give(classical('#cfcbc2'), ...from(154, 161), 163, 168, 169);
give(classical('#8f4a38'), 164, 166); // E: the red of Pompeian walls
give(classical('#2e2826', { casing: 'bare', height: 3.6, trim: '#6a2b22', floor: { tread: 'terrazzo', tint: '#cfc9bb', joint: '#8c8475', size: [2.4, 2.4] } }), 167); // E: the Black Room
give(classical('#d5cebf', { height: 3.9 }), 170, 171, 172);
give(classical('#cbb78f', { height: 4.6 }), ...from(173, 176)); // E: the sand of Cypriot limestone
give(classical('#cdb994', { height: 4.6 }), ...from(400, 406)); // E
/** The galleries of 2011 for the Islamic lands (E): white or strong plaster, walnut at the doors, pale stone. */
const islamic = (wall: string, more: Partial<Finish> = {}): Finish => ({ ...classical(wall), trim: '#5f3d23', casing: 'moulded', door: 2.75, floor: slabs('#b9ad98', '#857a68', [0.6, 0.6]), height: 4.3, ...more });
give(islamic('#ddd5c4'), 450, 451, 453);
give(islamic('#7f9a99'), 452, 455);
give(islamic('#e6e0d1', { dado: { kind: 'plain', height: 1.5, paint: '#2f6d66' }, height: 4.6 }), 456); // E: a court of carved plaster over tiles
give(islamic('#d9c9a3'), 457, 463);
give(islamic('#8a3a30'), 454, 458);
give(islamic('#2f5566'), 459, 460);
give(islamic('#7a4a30', { dado: { kind: 'panelled', height: 1.1, paint: '#5a3320' }, ceiling: '#8a6236', height: 4.4 }), 461); // E: a reception room of painted wood
give(islamic('#a7b8a5'), 462, 464);

// ── Arms, instruments, prints ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The rooms beside the armour court (E). */
const arms = (wall: string): Finish => ({ ...classical(wall), trim: '#c8bfae', floor: slabs('#77706a', '#4d4742', [0.6, 0.6]), height: 4.6 });
give(arms('#6d2a2c'), 373, 374, 376);
give(arms('#5d7a62'), 375);
give(arms('#6d7480'), 377, 378);
give(arms('#2f5b63'), 379);
give(arms('#b3a68e'), 370, 372, 380);
/** Musical instruments, by #215 (684 before its refit): buff yellow walls, a mauve-grey carpet. */
const music = (wall: string): Finish => ({ ...MODERN, wall, trim: '#cfc6b4', skirting: 0.16, casing: 'moulded', floor: carpet('#7f747b'), height: 4.4 });
give(music('#dcc68e'), 682, 684);
give(music('#44606b'), 681); // E
// The balconies onto the Arms and Armor Court have its plaster, mouldings and lamps.
give({ ...music('#dcc68e'), old: true }, 683);
give({ ...music('#44606b'), old: true }, 680);
/** Drawings and prints (E): deep paints under low light. */
give(strong('#e0dcd2', { trim: '#e6e3da', floor: HERRINGBONE }), 690);
give(strong('#43584c', { trim: '#43584c', floor: HERRINGBONE }), 691, 692);
give(strong('#763532', { trim: '#763532', floor: HERRINGBONE }), 693);
give({ ...MODERN, wall: '#3c4755', trim: '#3c4755', floor: carpet('#4a4d52'), height: 3.4 }, 599); // E: the Costume Institute's darker rooms
give({ ...MODERN, height: 3.6 }, 980, 981);

// ── The Michael C. Rockefeller Wing ──────────────────────────────────────────────────────────────────────────────────────────────────

/** As it reopened in 2025 (#217): white walls without a skirting, close white ribs under a shallow vault, grey slabs. */
const ROCKEFELLER: Finish = {
  wall: '#e8e5de', trim: '#e8e5de', skirting: 0, casing: 'bare', door: 2.75, floor: slabs('#928e8b', '#67635f', [1.2, 0.6]),
  overhead: 'ribs', ceiling: '#f1efe9', height: 5.7, rise: 1.15,
};
give(ROCKEFELLER, 341, 343, 344, 350, 351, 352, 361, 362);
give({ ...ROCKEFELLER, sky: true }, 354, 360); // along the glass wall
give({ ...ROCKEFELLER, overhead: 'level', height: 4.4 }, 340, 342, 345, 353, 359, 363);
give({ ...ROCKEFELLER, overhead: 'level', height: 5 }, 399); // E: the long hall between this wing and the next

// ── Passages ────────────────────────────────────────────────────────────────────────────────────

/**
 * The passages that the map draws between these rooms, each by a place in it: they have no number and no works, and no photograph was found of any (E). Off-white
 * walls under a white ceiling, on the pale stone of the wings; the walls that the map draws round one are built as
 * a room's are, and toward a stair it stays open.
 */
const PASSAGE: Finish = {
  wall: '#ece8df', trim: '#cfc7b7', skirting: 0.14, casing: 'bare', door: 2.75, floor: slabs('#aba294', '#7b7365', [1.2, 0.6]), overhead: 'level', ceiling: '#eeebe4', height: 4, rise: 0,
};
const WHITE: Finish = { ...PASSAGE, wall: '#e8e5de', trim: '#e8e5de', skirting: 0, floor: { ...HERRINGBONE, tread: 'boards', size: [1.65, 0.076] } };
/** A space of the map without a gallery's number: the name it has here, and a place in it. */
interface Space {
  readonly name: string;
  readonly floor: MapFloorId;
  readonly at: readonly [x: number, z: number];
  readonly finish: Finish;
}
export const PASSAGES: readonly Space[] = [
  // To the stairs of the Wallace Wing's three floors, and from it into the Rockefeller Wing and Petrie's court.
  ...(['1', '1M', '2'] as const).flatMap((floor) => [
    { name: `passage-${floor}-a`, floor, at: [-137.6, -149.4] as const, finish: WHITE }, { name: `passage-${floor}-b`, floor, at: [-91.6, -149.4] as const, finish: WHITE },
  ]),
  { name: 'passage-1-c', floor: '1', at: [-132.6, -105.9], finish: PASSAGE },
  { name: 'passage-1-d', floor: '1', at: [-103.5, -106], finish: PASSAGE },
  { name: 'passage-2-c', floor: '2', at: [-132.6, -105.4], finish: WHITE },
  { name: 'passage-2-d', floor: '2', at: [-108, -102.2], finish: WHITE },
  // Between the galleries of the south wings' second floors, and to the study rooms under their roof.
  { name: 'passage-2-e', floor: '2', at: [-97, -35.2], finish: PASSAGE },
  { name: 'passage-2-f', floor: '2', at: [-94, -5.6], finish: PASSAGE },
  { name: 'passage-2-g', floor: '2', at: [-90.7, -44], finish: PASSAGE },
  { name: 'passage-2-h', floor: '2', at: [-72, -60.3], finish: PASSAGE },
  { name: 'passage-1M-c', floor: '1M', at: [-97.6, -6.1], finish: PASSAGE },
  // Beside the lifts between the Rockefeller Wing and the Greek galleries under it and over it.
  { name: 'passage-1-j', floor: '1', at: [-135.5, -33.4], finish: PASSAGE },
  { name: 'passage-2-m', floor: '2', at: [-135.5, -33.4], finish: PASSAGE },
  // The American Wing's, round the lift and between the old rooms.
  { name: 'passage-1-e', floor: '1', at: [117, -106.7], finish: PASSAGE },
  { name: 'passage-1-f', floor: '1', at: [120.8, -104], finish: PASSAGE },
  { name: 'passage-1-g', floor: '1', at: [109.5, -101], finish: PASSAGE },
  { name: 'passage-1-h', floor: '1', at: [129.6, -148.4], finish: PASSAGE },
  { name: 'passage-1-i', floor: '1', at: [124.4, -152.7], finish: PASSAGE },
  { name: 'passage-1-k', floor: '1', at: [91.5, -133.4], finish: PASSAGE },
  { name: 'passage-1M-d', floor: '1M', at: [118.9, -104.6], finish: PASSAGE },
  { name: 'passage-1M-e', floor: '1M', at: [136.6, -104.6], finish: PASSAGE },
  // In the Asian wing.
  { name: 'passage-2-i', floor: '2', at: [103, -90.1], finish: PASSAGE },
  { name: 'passage-2-j', floor: '2', at: [104.5, -34], finish: PASSAGE },
  { name: 'passage-2-k', floor: '2', at: [110.5, -13.9], finish: PASSAGE },
  { name: 'passage-2-l', floor: '2', at: [143.2, -5.4], finish: PASSAGE },
];

/** A hall for exhibitions between two of them (E): one paint that the last has left, white woodwork, strips of oak, lamps on tracks, and nothing in it but benches. */
const exhibition = (wall: string, height = 4.8): Finish => ({ ...MODERN, wall, floor: boards('#a5763f', 0.09, 2.2), height });
/** The rooms that the map names but does not number, and its halls for exhibitions, which hold no works that the records give a place. */
export const HALLS: readonly Space[] = [
  { name: 'hall-099', floor: '1', at: [21.6, -53.6], finish: exhibition('#9fb6c2') },
  { name: 'hall-199', floor: '1', at: [-71.8, -52.2], finish: exhibition('#a3b18f') },
  { name: 'hall-899', floor: '2', at: [-76.2, -125.1], finish: exhibition('#b5674c') },
  { name: 'hall-999', floor: '2', at: [-116.1, -120.3], finish: exhibition('#57788a') },
  // The members' lounge beside the Great Hall's balcony (E).
  { name: 'hall-lounge', floor: '2', at: [14.8, -50.2], finish: { ...MODERN, wall: '#8ea39a', floor: carpet('#6e655c') } },
  // The two rooms of 746, on the oak of the galleries beside them (E).
  { name: 'hall-746-north', floor: '1', at: [118.6, -132.2], finish: strong('#a9bcc0', { trim: '#e2ded2' }) },
  { name: 'hall-746-south', floor: '1', at: [108.3, -145.3], finish: strong('#47707c', { trim: '#ddd8ca' }) },
];
for (const { name, finish } of [...PASSAGES, ...HALLS]) BY_GALLERY.set(name, finish);

/** The finish of a gallery by its number, or of a passage or a hall by its name; null where none of them is finished here. */
export const finishOf = (room: string): Finish | null => BY_GALLERY.get(room) ?? null;
