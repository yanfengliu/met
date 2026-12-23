/**
 * The oak of the European Paintings galleries: floors of square blocks of parallel strips, turned one against the next and laid at 45° to the walls inside a
 * border of straight boards, as in galleries 616 and 624 (interior-images.md #143 and #146); long straight boards in gallery 632 (interior-images.md #142),
 * in the doorways and in the benches. Every floor, doorway and bench part is a unit box; the material draws the boards from each box's own size, in metres from its middle, so
 * all of them share one mesh and no floor needs a shape of its own.
 */
import { MeshStandardMaterial } from 'three';

import { grainTile } from '../finish-grain.js';
import { EAST_FRONT_SECOND_DOOR_WIDTH, EAST_FRONT_SECOND_DOOR_X, GALLERY_600_DOOR_HALF_WIDTH } from '../frame.js';
import { reflects } from '../reflects.js';
import { EAST_Z, L2, OUTER_WALL } from './constants.js';
import { DOOR_FACES, LEAF, PAINTING_ROOMS, SIDES, floorOf, openingsIn, roomsOf, type GalleryRoom } from './gallery-plan.js';
import { shaded } from './gallery-shade.js';
import type { Rect } from './layout.js';

/** The floors' boards lie this deep; the slabs under them (vaux-shell.ts, wings-walls.ts) stop this far under the second floor's level. */
export const FLOOR_FINISH = 0.03;
/** How far a doorway's boards stand over the rooms' floors: clear of the masonry's own sills at the level (E). */
const SADDLE = 0.004;
/** A block's side and a strip's width: #146 measures blocks of 0.52 m and #147 of 0.43 m, six strips each; 18 inches in 3-inch strips lies between. */
const BLOCK = 0.457;
const STRIP = 0.0762;
/** The border: four boards along each wall (#143). */
const BORDER = 4 * STRIP;
/** A floor narrower than this has straight boards along its length instead of blocks, and so has one laid deeper than the others. */
const NARROW = 2.6;
const DEEPER = 0.01;
/** Rooms laid with long straight boards instead of blocks: 632 (#142). */
const BOARDED: readonly number[] = [632];

/** A floor as a box: its plan rectangle, its underside and its top. */
export interface Floor {
  readonly rect: Rect;
  readonly y0: number;
  readonly y1: number;
}
const floor = (rect: Rect, top = L2, deeper = 0): Floor => ({ rect, y0: L2 - FLOOR_FINISH - deeper, y1: top });
const stoneRoom = (room: GalleryRoom): boolean => room.number === 600;

/** The floors before the shut leaves of the rooms' other doors, as far as the leaves. */
function shutSills(stone: boolean): Floor[] {
  return PAINTING_ROOMS.filter((room) => stoneRoom(room) === stone).flatMap((room) =>
    SIDES.flatMap((side) =>
      openingsIn(room, side).filter((o) => o.shut === true).map(({ from, to }) => {
        const { face } = room.sides[side];
        const out = side === 'west' || side === 'south' ? -LEAF.back : LEAF.back;
        const [near, far] = [Math.min(face, face + out), Math.max(face, face + out)];
        return floor(side === 'west' || side === 'east' ? [from, near, to, far] : [near, from, far, to], L2 + SADDLE);
      }),
    ),
  );
}

/** The oak floors: every room's but gallery 600's and its passages', which are stone, and the boards through the doorways. */
export function oakFloors(): Floor[] {
  const rooms = PAINTING_ROOMS.filter((room) => !stoneRoom(room)).map((room) => floor(floorOf(room), L2, BOARDED.includes(room.number) ? DEEPER : 0));
  const doors = [...DOOR_FACES].filter(([door]) => !roomsOf(door).every(stoneRoom)).map(([door, [low, high]]) => floor(door.axis === 0 ? [door.from, low, door.to, high] : [low, door.from, high, door.to], L2 + SADDLE));
  return [...rooms, ...doors, ...shutSills(false)];
}

/**
 * The stone floors: gallery 600's and its passages', the doorways between them, the arch's to the Grand Staircase's own threshold, and the north passage's
 * to the stair hall through the old east wall.
 */
export function stoneFloors(): Floor[] {
  const rooms = PAINTING_ROOMS.filter(stoneRoom).map((room) => floor(floorOf(room)));
  const doors = [...DOOR_FACES].filter(([door]) => roomsOf(door).every(stoneRoom)).map(([door, [low, high]]) => floor([low, door.from, high, door.to]));
  const [arch, x, half] = [GALLERY_600_DOOR_HALF_WIDTH, EAST_FRONT_SECOND_DOOR_X, EAST_FRONT_SECOND_DOOR_WIDTH / 2];
  return [...rooms, ...doors, ...shutSills(true), floor([-arch, -67.89, arch, EAST_Z - OUTER_WALL]), floor([x - half, -67.89, x + half, EAST_Z], L2 + SADDLE)];
}

/**
 * Oiled oak, satin. In linear light the floors of #142 and #143 send back 1.8 to 2.1 times as much red as green and a third to a half as much blue, 0.57 of
 * 632's pale wall and 2.2 times 616's blue one: this is that hue, somewhat lighter, since the traced laylights light a floor more, against the walls, than the
 * real ones do. The strips' tones, the grain and the joints are painted in the shader, about that mean.
 */
export function oak(name: string): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, color: '#7d5832', roughness: 0.4 });
  material.userData['castShadow'] = false;
  material.customProgramCacheKey = () => 'met-gallery-oak';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['finishGrain'] = { value: grainTile() };
    shader.vertexShader = `varying vec3 vBoards;\nvarying vec3 vBoardPlace;\nflat varying vec3 vBoardFacing;\nflat varying vec4 vBoardBox;\nflat varying vec2 vBoardEye;\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${PLACE}`)}`;
    shader.fragmentShader = `varying vec3 vBoards;\nvarying vec3 vBoardPlace;\nflat varying vec3 vBoardFacing;\nflat varying vec4 vBoardBox;\nflat varying vec2 vBoardEye;\nuniform sampler2D finishGrain;\nfloat oakPolish = 0.;\n${OAK}\n${shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\noakPolish = oak(diffuseColor.rgb);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + oakPolish, .16, 1.);')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${SHEEN}`)}`;
  };
  return reflects(shaded(material, 'vBoardPlace', 'vBoardFacing'), [material.color.r, material.color.g, material.color.b]);
}

/**
 * The traced light tells only roughly where it comes from, so to a floor the laylight shines from far down the walls, and a full reflection lies on the oak like
 * milk; in #142 and #143 it keeps its colour to the far end of the room. This leaves a third of it, a satin gleam toward the glass.
 */
const SHEEN = /* glsl */ `
  material.specularColor *= .35;
  material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor);
  material.specularF90 = .35;
`;

/** Each box's own plan in metres from its middle, the same whichever way it lies: x along its longer side; its half sizes, a seed and whether to lay blocks. */
const PLACE = /* glsl */ `
  #ifdef USE_INSTANCING
    mat4 boardFrame = modelMatrix * instanceMatrix;
  #else
    mat4 boardFrame = modelMatrix;
  #endif
  vec3 boardSize = vec3(length(boardFrame[0].xyz), length(boardFrame[1].xyz), length(boardFrame[2].xyz));
  bool boardLong = boardSize.x >= boardSize.z;
  vec3 boardAt = vec3(position.x, position.y - .5, position.z) * boardSize;
  // On an upright face the boards' width runs up it.
  float boardAcross = abs(normal.y) > .5 ? (boardLong ? boardAt.z : boardAt.x) : boardAt.y;
  float boardAlong = abs(boardLong ? normal.x : normal.z) > .5 ? (boardLong ? boardAt.z : boardAt.x) : (boardLong ? boardAt.x : boardAt.z);
  vBoards = vec3(boardAlong, boardAcross, 0.);
  vBoardPlace = (boardFrame * vec4(position, 1.)).xyz;
  vBoardFacing = normal;
  vec2 boardEye = cameraPosition.xz - boardFrame[3].xz;
  vBoardEye = boardLong ? boardEye : boardEye.yx;
  bool boardBlocks = min(boardSize.x, boardSize.z) > ${NARROW.toFixed(2)} && boardSize.y < ${(FLOOR_FINISH + DEEPER / 2).toFixed(3)};
  vBoardBox = vec4(max(boardSize.x, boardSize.z) * .5, min(boardSize.x, boardSize.z) * .5, fract(dot(boardFrame[3].xz, vec2(.3719, .7331))), boardBlocks ? 1. : 0.);
`;

/** Paints the boards over `tint` and returns what each strip adds to the roughness. */
const OAK = /* glsl */ `
float oakSeed(vec3 p) {
  vec3 q = fract(p * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
// How much of a pixel \`footprint\` metres wide a joint takes, \`halfWidth\` to each side of a line \`d\` metres away.
float oakJoint(float d, float halfWidth, float footprint) {
  float aa = max(footprint * .6, .0002);
  return (1. - smoothstep(max(0., halfWidth - aa), halfWidth + aa, d)) * min(1., halfWidth / aa);
}
float oak(inout vec3 tint) {
  // The benches are 1.4 times as light as the floor (#142).
  if (vBoardPlace.y > ${(L2 + 0.1).toFixed(2)}) tint *= 1.4;
  const float BLOCK = ${BLOCK.toFixed(4)};
  const float STRIP = ${STRIP.toFixed(4)};
  const float BOARD = 1.7;
  vec2 p = vBoards.xy;
  vec2 dx = dFdx(p), dy = dFdy(p);
  float footprint = max(length(dx), length(dy));
  float along = p.x, across = p.y, border = 1e3;
  bool blocks = vBoardBox.w > .5;
  bool turned = false;
  if (blocks) {
    // In from the nearer wall of each pair: the border's boards run along the nearest.
    vec2 rim = vBoardBox.xy - abs(p);
    border = min(rim.x, rim.y) - ${BORDER.toFixed(4)};
    if (border < 0.) {
      turned = rim.x < rim.y;
      along = turned ? p.y : p.x;
      across = min(rim.x, rim.y) + (turned ? 8. : 0.) + (turned ? step(0., p.x) : step(0., p.y)) * 4. * STRIP;
      blocks = false;
    }
  }
  vec3 id;
  float ends;
  if (blocks) {
    // Blocks at 45 degrees from the room's middle, their strips turned one against the next.
    vec2 q = mat2(.70710678, -.70710678, .70710678, .70710678) * p;
    dx = mat2(.70710678, -.70710678, .70710678, .70710678) * dx;
    dy = mat2(.70710678, -.70710678, .70710678, .70710678) * dy;
    vec2 cell = floor(q / BLOCK);
    vec2 f = q - cell * BLOCK;
    turned = mod(cell.x + cell.y, 2.) > .5;
    along = turned ? f.y : f.x;
    across = turned ? f.x : f.y;
    id = vec3(cell, floor(across / STRIP));
    ends = min(along, BLOCK - along);
  } else {
    float row = floor(across / STRIP);
    float start = BOARD * oakSeed(vec3(row, 3., 5. + 40. * vBoardBox.z));
    float board = floor((along + start) / BOARD);
    along = along + start - board * BOARD;
    id = vec3(board, row, 11.);
    ends = min(along, BOARD - along);
  }
  if (turned) { dx = dx.yx; dy = dy.yx; }
  float strip = across - floor(across / STRIP) * STRIP;
  // Oak looks lighter along its grain than across it, so the turned blocks stand out light and dark (#143).
  vec2 away = normalize(vBoardEye - p + 1e-4);
  if (vBoardBox.w > .5 && border > 0.) away = mat2(.70710678, -.70710678, .70710678, .70710678) * away;
  float sheen = (turned ? away.y * away.y : away.x * away.x) - .5;
  float seed = oakSeed(id + 31. * vBoardBox.z);
  float other = oakSeed(id.zxy + 7.7 + 31. * vBoardBox.z);
  // The grain runs along each strip, from a place of its own in the tile.
  vec2 unit = vec2(.21, 1.9);
  float fibre = textureGrad(finishGrain, vec2(along, strip) * unit + vec2(seed * 7., other * 5.), dx * unit, dy * unit).a - .5;
  float cloud = texture(finishGrain, p * .23 + vBoardBox.z).r - .5;
  float near = 1. - smoothstep(.02, .16, footprint);
  float joints = max(max(oakJoint(min(strip, STRIP - strip), .0006, footprint), oakJoint(ends, .0007, footprint)), oakJoint(abs(border), .0009, footprint));
  // Strips differ in tone, a few much darker or lighter (#143, #146).
  float tone = (seed - .5) * .34 + (other > .86 ? -.13 : 0.) + (other < .1 ? .1 : 0.);
  tint *= 1. + .1 * cloud + .22 * sheen * (1. - smoothstep(.12, .4, footprint)) + near * (tone * vec3(.9, 1., 1.15) + fibre * vec3(.3, .36, .42));
  tint *= 1. - .62 * joints * near;
  return near * (.1 * fibre + .06 * (other - .5) + .2 * joints);
}
`;
