/**
 * The marble tablets in the Grand Staircase's walls (P3, interior-images.md #8, #82 and #83) with the names of the Museum's benefactors cut and painted in two
 * columns under a heading. No photograph is sharp enough to read them, so the names here are our own choice of the Museum's well-known early givers, and the
 * years round the heading are left out. One sheet, drawn here in code, holds two of them.
 */
import { MeshStandardMaterial, SRGBColorSpace, Texture, Vector3, type BufferGeometry, type Matrix4 } from 'three';

import { MeshBuilder } from '../lib/index.js';
import { seededRandom } from '../lib/organic.js';
import { textureUniform } from '../texture-uniform.js';
import { at } from './shapes.js';
import { LOW_ARCH, PASSAGE_TABLET, TABLET, TABLETS } from './stair-dims.js';

const SIZE = 1024;
/** One tablet's share of the sheet across, and the blank between the two in pixels. */
const SHARE = TABLET.width / TABLET.height;
const GAP = 24;

const NAMES: readonly string[] = [
  'CATHARINE LORILLARD WOLFE', 'HENRY GURDON MARQUAND', 'JACOB S. ROGERS', 'JOHN PIERPONT MORGAN', 'BENJAMIN ALTMAN', 'CORNELIUS VANDERBILT', 'SAMUEL P. AVERY', 'HEBER R. BISHOP',
  'FRANCIS L. LELAND', 'JOHN STEWART KENNEDY', 'FREDERICK C. HEWITT', 'GEORGE A. HEARN', 'EDWARD C. MOORE', 'WILLIAM H. RIGGS', 'THEODORE M. DAVIS', 'HARRIS BRISBANE DICK',
  'ISAAC D. FLETCHER', 'MICHAEL DREICER', 'COLLIS P. HUNTINGTON', 'LEVI HALE WILLARD', 'FRANK A. MUNSEY', 'MARY CLARK THOMPSON', 'MICHAEL FRIEDSAM', 'GEORGE F. BAKER',
  'WILLIAM K. VANDERBILT', 'EDWARD S. HARKNESS', 'ROBERT W. DE FOREST', 'JOHN TAYLOR JOHNSTON', 'LOUISINE W. HAVEMEYER', 'H. O. HAVEMEYER', 'JOSEPH PULITZER', 'WILLIAM T. BLODGETT',
  'DARIUS OGDEN MILLS', 'J. HENRY SMITH', 'WILLIAM E. DODGE', 'LUCY W. DREXEL', 'JOHN L. CADWALADER', 'RUTHERFURD STUYVESANT', 'JULES S. BACHE', 'MARIA DEWITT JESUP',
];

/** Without a page there is no picture: building, checking and lighting the model take the stone's own colour. */
const sheet = typeof document === 'undefined' ? null : Object.assign(new Texture(), { colorSpace: SRGBColorSpace, anisotropy: 8 });

function draw(texture: Texture): Texture {
  if (texture.version > 0) return texture;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error("No 2D canvas to letter the staircase's tablets on.");
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, SIZE, SIZE);
  const random = seededRandom(1870);
  const w = SIZE * SHARE;
  // Clouds in the marble, warmer and greyer.
  for (let k = 0; k < 150; k++) {
    const [x, y, r] = [random() * SIZE, random() * SIZE, 30 + 110 * random()];
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = k % 2 === 0 ? '214,196,160' : '196,192,190';
    cloud.addColorStop(0, `rgba(${tone},0.13)`);
    cloud.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = cloud;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  ctx.fillStyle = 'rgba(74,52,38,0.86)';
  for (const [k, from] of [0, w + GAP].entries()) {
    ctx.textAlign = 'center';
    ctx.font = '29px Georgia, "Times New Roman", serif';
    ctx.letterSpacing = '1.5px';
    ctx.fillText('BENEFACTORS OF THE MUSEUM', from + w / 2, 74, w - 40);
    ctx.fillRect(from + w / 2 - 60, 98, 120, 1.5);
    ctx.textAlign = 'left';
    ctx.font = '15px Georgia, "Times New Roman", serif';
    ctx.letterSpacing = '0.4px';
    for (let row = 0; row < 33; row++) {
      for (const column of [0, 1]) {
        const name = NAMES[(row * 2 + column + k * 17) % NAMES.length] ?? '';
        ctx.fillText(name, from + 28 + column * (w / 2 - 8), 142 + row * 26, w / 2 - 34);
      }
    }
  }
  texture.image = canvas;
  texture.needsUpdate = true;
  return texture;
}

/** Veined marble, warmer than the walls and polished: from the steps it shows the bright vault (interior-images.md #82, #83), from the bridge the dark steps (P3). */
export const tabletMarble = new MeshStandardMaterial({ name: 'stairTablet', color: '#a8967c', map: sheet, roughness: 0.14 });
if (sheet !== null) {
  textureUniform(tabletMarble, () => draw(sheet));
  tabletMarble.onBeforeRender = () => { draw(sheet); };
}

/** One slab, its head's middle at the origin and its front on z = 0. `from` says where on the sheet its lettering begins, and `way` is -1 where the frame it goes into mirrors. */
function slab(b: MeshBuilder, joint: number, from: number, way: 1 | -1): void {
  const [half, top, foot] = [(TABLET.width - joint) / 2, -joint / 2, joint / 2 - TABLET.height];
  const corners = [[-1, foot], [1, foot], [1, top], [-1, top]] as const;
  const point = ([s, y]: readonly [number, number], z: number, n: Vector3): number => b.vertexAt(new Vector3(s * half, y, z), n, from + SHARE * (0.5 + 0.5 * s * way), (y - foot) / (top - foot));
  const [i0 = 0, i1 = 0, i2 = 0, i3 = 0] = corners.map((c) => point(c, 0, new Vector3(0, 0, 1)));
  b.quad(i0, i1, i2, i3);
  corners.forEach((c, i) => {
    const d = corners[(i + 1) % 4] ?? c;
    const n = new Vector3(d[1] - c[1], (c[0] - d[0]) * half, 0);
    b.quad(point(c, 0, n), point(c, -0.03, n), point(d, -0.03, n), point(d, 0, n));
  });
}

/**
 * Every tablet of both walls, in the world's frame, given the walls' frames (./stair-walls.ts) and where the arch at the stair's foot stands on them: slabs flush
 * with the stones between which they are let in, and one on either wall of the passage behind the arch.
 */
export function tablets(walls: readonly Matrix4[], archX: number, joint: number): BufferGeometry {
  const b = new MeshBuilder();
  walls.forEach((m, side) => {
    const inPassage = (s: 1 | -1): Matrix4 => at(archX + s * (LOW_ARCH.half - 0.014), PASSAGE_TABLET, -0.02 - TABLET.width / 2, (-s * Math.PI) / 2);
    const places = [...[...TABLETS.both, ...(side === 0 ? TABLETS.north : TABLETS.south)].map(([x, head]) => at(x, head, 0)), inPassage(1), inPassage(-1)];
    places.forEach((place, k) => {
      const mark = b.vertexCount;
      slab(b, joint, (k + side) % 2 === 0 ? 0 : SHARE + GAP / SIZE, side === 0 ? 1 : -1);
      b.transform(mark, place.premultiply(m));
    });
  });
  return b.build();
}
