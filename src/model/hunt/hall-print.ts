/**
 * Everything in the Great Hall that is printed, painted or lit from behind, on one sheet drawn here in code: the desk's guides, the hanging signs, the
 * ticket kiosks' screens, the clock. One material shows it all. A part's colour is its vertex colour times the sheet, and the sheet's blank corner also
 * says how rough and how metallic a plain part is, so furniture of wood, brass and steel is one mesh. The words are the museum's rooms and plain
 * instructions; the exhibitions, the pictures and the plan are made up for the model.
 */
import { Color, Float32BufferAttribute, MeshStandardMaterial, SRGBColorSpace, Texture, Vector3 } from 'three';
import type { BufferGeometry, ColorRepresentation, Material, Matrix4 } from 'three';

import { MeshBuilder } from '../lib/index.js';
import { seededRandom } from '../lib/organic.js';
import { textureUniform } from '../texture-uniform.js';
import { pruned } from './hall-build.js';
import { gleaming } from './hall-gleam.js';
import { pictures, type Cell } from './hall-pictures.js';
import { dishes } from './stair-dishes.js';
import { signs } from './hall-signs.js';

const SHEET = { width: 2048, height: 2048 } as const;
const cell = (x: number, y: number, w: number, h: number): Cell => ({ x, y, w, h });

/** Four small guides for the desk's racks. */
export const GUIDES: readonly Cell[] = [0, 1, 2, 3].map((k) => cell(224 * k, 0, 224, 384));
/** The blank corner: from left to right rougher, and in its upper half metal. */
const PLAIN = cell(896, 0, 128, 384);
/** Parts with this cell glow. Their vertex colour says how strongly. Its upper half is blank, and its lower half is a case's lit back. */
const GLOW = cell(1568, 256, 256, 256);
export const LIT_BACK = cell(1568, 384, 256, 128);
export const SCREEN = cell(1024, 0, 288, 512);
export const CLOCK = cell(1312, 0, 256, 256);
export const QUEUE = cell(1312, 256, 256, 192);
/** The shop's banner, a panel with the same word large at its foot, and that word alone on a small sign, each with its ground painted round it so that the sheet's smaller copies bring in nothing else. */
export const SHOP = cell(1836, 12, 200, 205);
export const SHOP_PANEL = cell(1836, 190, 200, 310);
export const SHOP_PLATE = cell(1850, 374, 197, 128);
const SHOP_GROUND = cell(1824, 0, 224, 512);
/** The sign over the cases. */
export const BAND = cell(26, 388, 972, 92);
/** The case fronts' paint, a grey brown near the stone's own tone (P2: ./hall-cases.ts). */
export const FRONT = '#9e978a';
const BAND_GROUND = cell(0, 384, 1024, 100);
export const NORTH_SIGNS: readonly Cell[] = [cell(0, 484, 512, 443), cell(512, 484, 512, 443)];
export const SOUTH_SIGNS: readonly Cell[] = [cell(1024, 516, 512, 350), cell(1536, 516, 512, 350)];
export const TABLET = cell(0, 1024, 232, 512);
export const PLAN = cell(324, 1024, 620, 316);
export const STANDS: readonly Cell[] = [cell(948, 1024, 256, 320), cell(1208, 1024, 256, 320), cell(1468, 1024, 256, 320)];
/** The light type on the west wall, white on black: a share of light, not a colour (./hall-finish.ts `lightType`). */
const TYPE = cell(0, 1536, 2048, 512);
/** What the wall takes of it: in the sheet's smaller copies the cells above run into its upper edge. */
export const TITLE = cell(0, 1550, 2048, 498);

const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const INK = '#33312f';

type Ink = CanvasRenderingContext2D;

/** Draws one cell with the origin at its corner and nothing spilling over its edges. */
function on(ctx: Ink, { x, y, w, h }: Cell, ground: string, draw: (w: number, h: number) => void): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);
  draw(w, h);
  ctx.restore();
}

/** Lines of type one under the other, the first with its foot at `y`. */
function lines(ctx: Ink, font: string, colour: string, x: number, y: number, step: number, texts: readonly string[]): void {
  ctx.font = font;
  ctx.fillStyle = colour;
  texts.forEach((text, k) => { ctx.fillText(text, x, y + step * k); });
}

function guides(ctx: Ink): void {
  const covers = [
    ['#b50c2c', '#ffede2', 'Map', 'Fifth Avenue'],
    ['#6d1e2d', '#f9d4af', 'Guide', 'European Paintings'],
    ['#ede7d7', '#382b1c', 'Gallery', 'Egyptian Art'],
    ['#2a4650', '#f0cd99', 'Gallery', 'Greek and Roman Art'],
  ] as const;
  covers.forEach(([ground, ink, title, line], k) => {
    const place = GUIDES[k];
    if (place === undefined) return;
    on(ctx, place, ground, () => {
      lines(ctx, `bold 13px ${SERIF}`, ink, 18, 35, 0, ['THE MET']);
      ctx.fillRect(18, 48, 188, 2);
      lines(ctx, `46px ${SERIF}`, ink, 16, 99, 0, [title]);
      lines(ctx, `16px ${SERIF}`, ink, 18, 126, 0, [line]);
      if (k === 0) {
        // Three arcaded openings and a stepped podium.
        for (const [x, y, w, h] of [[24, 314, 176, 4], [31, 307, 162, 3], [32, 222, 160, 6], [29, 239, 166, 2]] as const) ctx.fillRect(x, y, w, h);
        for (let i = 0; i < 4; i++) {
          const x = 34 + i * 50;
          ctx.fillRect(x, 247, 6, 55);
          ctx.fillRect(x - 2, 244, 10, 3);
          if (i === 3) continue;
          ctx.beginPath();
          ctx.arc(x + 28, 272, 19, Math.PI, 2 * Math.PI);
          ctx.strokeStyle = ink;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      } else if (k === 1) {
        ctx.fillRect(42, 179, 140, 154);
        ctx.fillStyle = '#28364a';
        ctx.fillRect(47, 184, 130, 144);
        ctx.fillStyle = '#ddab82';
        ctx.beginPath();
        ctx.arc(111, 251, 48, 0, 2 * Math.PI);
        ctx.fill();
      } else if (k === 2) {
        for (let i = -3; i <= 3; i++) {
          ctx.save();
          ctx.translate(112, 289);
          ctx.rotate(i * 0.39);
          ctx.fillStyle = i % 2 === 0 ? '#34746b' : '#be793d';
          ctx.beginPath();
          ctx.ellipse(0, -47, 12, 50, 0, 0, 2 * Math.PI);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillRect(106, 289, 12, 48);
      } else {
        ctx.beginPath();
        ctx.moveTo(94, 191);
        ctx.bezierCurveTo(115, 220, 26, 205, 103, 311);
        ctx.lineTo(121, 311);
        ctx.bezierCurveTo(198, 205, 109, 220, 130, 191);
        ctx.fill();
        ctx.fillRect(87, 184, 50, 7);
        ctx.fillRect(94, 311, 36, 6);
      }
    });
  });
}

/** A kiosk's screen: white type on magenta (P1). */
function screen(ctx: Ink): void {
  on(ctx, SCREEN, '#a832d6', (w, h) => {
    const wash = ctx.createLinearGradient(0, 0, w * 0.4, h);
    wash.addColorStop(0, '#7a22cf');
    wash.addColorStop(0.55, '#bb22c4');
    wash.addColorStop(1, '#d62f92');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
    lines(ctx, `bold 46px ${SANS}`, '#ffffff', 26, 92, 0, ['Tickets']);
    lines(ctx, `21px ${SANS}`, '#ffffff', 28, 134, 28, ['Welcome.', 'Touch to begin.']);
    ['Adults', 'Seniors', 'Students', 'Members'].forEach((text, k) => {
      const y = 206 + 50 * k;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.fillRect(26, y, w - 52, 40);
      lines(ctx, `20px ${SANS}`, '#ffffff', 40, y + 27, 0, [text]);
    });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(26, 430, w - 52, 46);
    lines(ctx, `bold 22px ${SANS}`, '#a02fc0', w / 2 - 28, 460, 0, ['Start']);
  });
}

/** Ten past eleven, the hour of the sun outside (src/viewer/sun.ts: late morning in spring). */
function clock(ctx: Ink): void {
  on(ctx, CLOCK, '#f4f1e8', (w) => {
    const c = w / 2;
    const hand = (turn: number, from: number, to: number, wide: number, colour: string): void => {
      const [x, y] = [Math.sin(turn * 2 * Math.PI), -Math.cos(turn * 2 * Math.PI)];
      ctx.strokeStyle = colour;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(c + x * from, c + y * from);
      ctx.lineTo(c + x * to, c + y * to);
      ctx.stroke();
    };
    for (let k = 0; k < 60; k++) hand(k / 60, k % 5 === 0 ? 96 : 107, 114, k % 5 === 0 ? 7 : 2, '#22201e');
    hand((11 + 10 / 60) / 12, -16, 64, 11, '#22201e');
    hand(10 / 60, -20, 98, 7, '#22201e');
    ctx.fillStyle = '#22201e';
    ctx.beginPath();
    ctx.arc(c, c, 9, 0, 2 * Math.PI);
    ctx.fill();
  });
}

/** The hanging signs name what lies beyond each end of the hall, small type high on a white field (P2). */
function hangingSigns(ctx: Ink): void {
  const text: readonly (readonly [Cell | undefined, string, readonly string[]])[] = [
    [NORTH_SIGNS[0], 'Floor 1', ['Egyptian Art', 'The Temple of Dendur', 'The American Wing']],
    [NORTH_SIGNS[1], 'Floor 2', ['Asian Art', 'China, India, Japan, Korea', 'South and Southeast Asia']],
    [SOUTH_SIGNS[0], 'Floor 1', ['Greek and Roman Art', 'Arts of Oceania', 'Modern and Contemporary Art']],
    [SOUTH_SIGNS[1], 'Floor 2', ['Ancient Near Eastern Art', 'Islamic Art', 'Musical Instruments']],
  ];
  for (const [place, head, rooms] of text) {
    if (place === undefined) continue;
    on(ctx, place, '#f3f1ec', (w, h) => {
      lines(ctx, `bold 26px ${SANS}`, INK, 30, 58, 0, [head]);
      lines(ctx, `30px ${SANS}`, INK, 30, 112, 46, rooms);
      ctx.fillStyle = 'rgba(60, 55, 50, 0.25)';
      ctx.fillRect(0, h - 2, w, 2);
    });
  }
}

/** A made-up plan of a building round courts, for the panels on the south wall. */
function plan(ctx: Ink): void {
  on(ctx, PLAN, '#f5f3ee', () => {
    ctx.translate(65, 0);
    ctx.scale(0.79, 0.79);
    lines(ctx, `bold 26px ${SANS}`, INK, 28, 48, 0, ['Floor 1']);
    const rooms: readonly (readonly [number, number, number, number, string])[] = [
      [150, 250, 320, 54, '#e6cf9f'], [40, 250, 104, 54, '#d9a58b'], [476, 250, 104, 54, '#e3d7b4'], [40, 150, 104, 94, '#d9a58b'], [476, 104, 104, 140, '#c9b4cf'],
      [150, 196, 96, 48, '#a9c0b4'], [374, 196, 96, 48, '#a9c0b4'], [252, 150, 116, 94, '#b5c7da'], [150, 104, 96, 86, '#dcd3bd'], [374, 104, 96, 86, '#dcd3bd'], [252, 72, 116, 72, '#e5b98f'],
    ];
    for (const [x, y, w, h, colour] of rooms) {
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#8b857c';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
    }
    ctx.fillStyle = '#d2232a';
    ctx.beginPath();
    ctx.arc(310, 278, 9, 0, 2 * Math.PI);
    ctx.fill();
    lines(ctx, `17px ${SANS}`, INK, 326, 284, 0, ['You are here']);
    lines(ctx, `17px ${SANS}`, INK, 40, 346, 24, ['Great Hall', 'Egyptian Art']);
    lines(ctx, `17px ${SANS}`, INK, 250, 346, 24, ['Medieval Art', 'Arms and Armor']);
    lines(ctx, `17px ${SANS}`, INK, 440, 346, 24, ['Greek and Roman Art', 'The American Wing']);
  });
}

/** The tablet of names on a centre pier (P1), its lettering too small to read from the floor and drawn as strokes. */
function tablet(ctx: Ink): void {
  on(ctx, TABLET, '#ece6d8', (w) => {
    const random = seededRandom(1870);
    ctx.textAlign = 'center';
    lines(ctx, `16px ${SERIF}`, '#6a5f4e', w / 2, 36, 0, ['BENEFACTORS']);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(96, 84, 66, 0.62)';
    for (let column = 0; column < 3; column++) {
      for (let row = 0; row < 56; row++) {
        let x = 14 + column * 72;
        const words = 2 + Math.floor(random() * 2);
        for (let k = 0; k < words; k++) {
          const long = 9 + random() * 14;
          ctx.fillRect(x, 58 + row * 7.8, long, 2.6);
          x += long + 4;
        }
      }
    }
  });
}

function standSigns(ctx: Ink): void {
  const panels = [
    ['#83382a', '#fbeadd', 'Welcome', ['Tickets are at the', 'desk and at the', 'kiosks by the wall.', '', 'Members, please go', 'straight in.']],
    ['#83382a', '#fbeadd', 'Today', ['11:15  Highlights tour', '12:00  Egyptian Art', '14:00  Drawing for all', '15:30  Arms and Armor', '', 'Meet by the flowers.']],
    ['#f2efe8', '#2c2a28', 'Coat check', ['South end, down', 'the stairs', '', 'Bags larger than', '28 × 43 cm stay here.']],
  ] as const;
  panels.forEach(([ground, ink, head, text], k) => {
    const place = STANDS[k];
    if (place !== undefined) on(ctx, place, ground, () => {
      lines(ctx, `36px ${SERIF}`, ink, 20, 58, 0, [head]);
      ctx.fillRect(20, 78, 216, 2);
      lines(ctx, `20px ${SANS}`, ink, 20, 120, 30, text);
    });
  });
  on(ctx, QUEUE, '#25231f', (w) => {
    ctx.textAlign = 'center';
    lines(ctx, `30px ${SANS}`, '#efe9dc', w / 2, 84, 40, ['Line starts', 'here']);
    ctx.textAlign = 'left';
  });
}

/** The exhibitions on view and the title of one of them, as P2 shows them on the stone: a list at the left and large italics beside it. */
function lightType(ctx: Ink): void {
  on(ctx, TYPE, '#000000', () => {
    lines(ctx, `31px ${SANS}`, '#ffffff', 60, 40, 0, ['Exhibitions on view']);
    ctx.fillRect(60, 49, 276, 2);
    const shows = [['In Full Flower:', 'Branch, Bloom, Ornament'], ['River and Reed', 'Boats of the Nile'], ['Gold Ground', 'Painting in Siena'], ['The Turning Wheel', 'Clay from Four Continents'], ['Roof Garden', 'Late Light']] as const;
    shows.forEach((show, k) => { lines(ctx, `28px ${SANS}`, '#ffffff', 60, 104 + 88 * k, 33, show); });
    lines(ctx, `italic 172px ${SERIF}`, '#ffffff', 700, 300, 0, ['In Full Flower']);
    ctx.letterSpacing = '7px';
    lines(ctx, `36px ${SERIF}`, '#ffffff', 1010, 384, 0, ['BRANCH, BLOOM, ORNAMENT']);
    ctx.letterSpacing = '0px';
  });
}

/** The sheet's texture, blank until it is wanted. There is none without a page: building, checking and lighting the model need no picture. */
export const sheet = typeof document === 'undefined' ? null : Object.assign(new Texture(), { colorSpace: SRGBColorSpace, anisotropy: 8 });

/** Draws the sheet, once: about a tenth of a second. The canvas keeps its pixels in memory, where the texture takes them from. */
function draw(texture: Texture): Texture {
  if (texture.version > 0) return texture;
  const canvas = document.createElement('canvas');
  canvas.width = SHEET.width;
  canvas.height = SHEET.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('No 2D canvas to draw the Great Hall\'s signs on.');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, SHEET.width, SHEET.height);
  guides(ctx);
  screen(ctx);
  clock(ctx);
  on(ctx, SHOP_GROUND, '#cf1f1c', (_, h) => {
    lines(ctx, `35px ${SANS}`, '#ffffff', 75, 177, 0, ['Shop']);
    lines(ctx, `72px ${SANS}`, '#ffffff', 34, h - 54, 0, ['Shop']);
  });
  // Small spaced capitals, dark on the case front's paint (P2).
  on(ctx, BAND_GROUND, FRONT, (w) => {
    ctx.textAlign = 'center';
    ctx.letterSpacing = '15px';
    lines(ctx, `40px ${SERIF}`, '#3a3028', w / 2, 61, 0, ['GALLERIES OF ASIAN ART']);
    ctx.letterSpacing = '0px';
    ctx.textAlign = 'left';
  });
  // Cloth lit from in front, pale cream (P1), its head in the shade of the frame and ochre there, which is all that the floor sees of it (P2).
  on(ctx, LIT_BACK, '#ffffff', (w, h) => {
    const wash = ctx.createLinearGradient(0, 0, 0, h);
    for (const [at, colour] of [[0, '#a8812f'], [0.12, '#d3a854'], [0.28, '#eccb8a'], [0.5, '#f9e6b9'], [0.76, '#fbecc6'], [1, '#efdcae']] as const) wash.addColorStop(at, colour);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
  });
  pictures(ctx, on);
  dishes(ctx, on);
  signs(ctx, on);
  hangingSigns(ctx);
  plan(ctx);
  tablet(ctx);
  standSigns(ctx);
  lightType(ctx);
  texture.image = canvas;
  texture.needsUpdate = true;
  return texture;
}

/** Has the sheet drawn for `material`: once the page has ordered its programs (../texture-uniform.ts), or at the first draw where nothing has asked before. */
export function withSheet<T extends Material>(material: T): T {
  const texture = sheet;
  if (texture === null) return material;
  textureUniform(material, () => draw(texture));
  material.onBeforeRender = () => { draw(texture); };
  return material;
}

/** Where a cell lies in the sheet's texture, from its lower left corner: x, y, width, height. */
export const cellUv = (c: Cell): readonly [number, number, number, number] => [c.x / SHEET.width, 1 - (c.y + c.h) / SHEET.height, c.w / SHEET.width, c.h / SHEET.height];

const uv = (x: number, y: number): string => `vec2(${(x / SHEET.width).toFixed(6)}, ${(1 - y / SHEET.height).toFixed(6)})`;
const inside = (c: Cell): string => `all(greaterThan(vMapUv, ${uv(c.x, c.y + c.h)})) && all(lessThan(vMapUv, ${uv(c.x + c.w, c.y)}))`;

/**
 * The sheet's material. A blank part's place in the corner gives its roughness and whether it is metal; a glowing part sends out its own colour. Metal is drawn
 * half matt: what a whole one mirrors on this page is the sky (src/viewer/light/field-shader.ts), and a brass foot in the hall sees none.
 */
export const print = withSheet(new MeshStandardMaterial({ name: 'huntHallPrint', map: sheet, vertexColors: true, roughness: 0.55 }));
print.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <metalnessmap_fragment>', /* glsl */ `
      #include <metalnessmap_fragment>
      #ifdef USE_MAP
        if (${inside(PLAIN)}) {
          vec2 plain = (vMapUv - ${uv(PLAIN.x, PLAIN.y + PLAIN.h)}) / vec2(${(PLAIN.w / SHEET.width).toFixed(6)}, ${(PLAIN.h / SHEET.height).toFixed(6)});
          roughnessFactor = plain.x;
          metalnessFactor = .5 * step(.5, plain.y);
        }
      #endif`)
    .replace('#include <emissivemap_fragment>', /* glsl */ `
      #include <emissivemap_fragment>
      #ifdef USE_MAP
        if (${inside(GLOW)}) {
          totalEmissiveRadiance += diffuseColor.rgb;
          diffuseColor.rgb *= .2;
        } else if (${inside(SCREEN)}) {
          totalEmissiveRadiance += diffuseColor.rgb * .13;
          diffuseColor.rgb *= .25;
        }
      #endif`);
};
print.customProgramCacheKey = () => 'met-hall-print';
gleaming(print);

/** What a plain part is made of: its roughness, and whether it is bare metal. */
export interface Stuff {
  readonly rough: number;
  readonly metal?: boolean;
}

/** The share of its colour that a point keeps, by its place in its part's own frame. */
export type Shade = (x: number, y: number, z: number) => number;

/** Builds geometry for `print` part by part: plain parts in a colour and a stuff, glowing ones, and panels with a cell of the sheet on their face. */
export class Fittings {
  private readonly builder = new MeshBuilder();
  private readonly colours: number[] = [];
  private readonly uvs: number[] = [];

  private fill(colour: ColorRepresentation, place: (k: number) => readonly [number, number], share?: (k: number) => number): void {
    const c = new Color(colour);
    for (let k = this.uvs.length / 2; k < this.builder.vertexCount; k++) {
      const spot = place(k);
      const s = share?.(k) ?? 1;
      this.colours.push(c.r * s, c.g * s, c.b * s);
      this.uvs.push(spot[0] / SHEET.width, 1 - spot[1] / SHEET.height);
    }
  }

  /** Adds what `draw` builds; with a `shade`, says each new point's. */
  private drawn(draw: (b: MeshBuilder) => void, shade?: Shade): ((k: number) => number) | undefined {
    if (shade === undefined) {
      draw(this.builder);
      return undefined;
    }
    const own = new MeshBuilder();
    draw(own);
    const [from, part] = [this.builder.vertexCount, own.build()];
    this.builder.append(part);
    const p = part.getAttribute('position');
    return (k) => shade(p.getX(k - from), p.getY(k - from), p.getZ(k - from));
  }

  plain(colour: ColorRepresentation, stuff: Stuff, draw: (b: MeshBuilder) => void, shade?: Shade): this {
    const share = this.drawn(draw, shade);
    const spot = [PLAIN.x + PLAIN.w * Math.min(0.97, Math.max(0.03, stuff.rough)), PLAIN.y + PLAIN.h * (stuff.metal === true ? 0.25 : 0.75)] as const;
    this.fill(colour, () => spot, share);
    return this;
  }

  /** `strength` is the light it sends out, in the scene's units, as a share of white. */
  glow(colour: ColorRepresentation, strength: number, draw: (b: MeshBuilder) => void): this {
    draw(this.builder);
    this.fill(new Color(colour).multiplyScalar(strength), () => [GLOW.x + GLOW.w / 2, GLOW.y + GLOW.h / 4]);
    return this;
  }

  /** A board `w` by `h` about the origin of `place`, its printed face on +Z and `thick` deep behind it, its edges and back in one plain colour. */
  board(from: Cell, place: Matrix4, w: number, h: number, thick: number, edge: ColorRepresentation, stuff: Stuff, tint: ColorRepresentation = 0xffffff): this {
    this.plain(edge, stuff, (b) => {
      const mark = b.vertexCount;
      b.box([-w / 2, -h / 2, -thick], [w / 2, h / 2, 0], ['+z']);
      b.transform(mark, place);
    });
    const at = (x: number, y: number): Vector3 => new Vector3(x, y, 0).applyMatrix4(place);
    this.builder.polygon([at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)]);
    const start = this.uvs.length / 2;
    const corners = [[0, 1], [1, 1], [1, 0], [0, 0]] as const;
    this.fill(tint, (k) => {
      const [x, y] = corners[k - start] ?? [0, 0];
      return [from.x + 1 + (from.w - 2) * x, from.y + 1 + (from.h - 2) * y];
    });
    return this;
  }

  /** Parts that wear a cell all over: `at` gives the place in it of the k-th point that `draw` adds, in the cell's pixels. */
  worn(from: Cell, tint: ColorRepresentation, at: (k: number) => readonly [number, number], draw: (b: MeshBuilder) => void, shade?: Shade): this {
    const start = this.uvs.length / 2;
    const share = this.drawn(draw, shade);
    this.fill(tint, (k) => {
      const [x, y] = at(k - start);
      return [from.x + x, from.y + y];
    }, share);
    return this;
  }

  /** A round printed face of radius `r` about the origin of `place`, looking along +Z, on a body `thick` deep. */
  dial(from: Cell, place: Matrix4, r: number, thick: number, steps: number, edge: ColorRepresentation, stuff: Stuff): this {
    const ring = (z: number): Vector3[] => Array.from({ length: steps }, (_, k) => new Vector3(r * Math.cos((k / steps) * 2 * Math.PI), r * Math.sin((k / steps) * 2 * Math.PI), z).applyMatrix4(place));
    this.plain(edge, stuff, (b) => {
      b.grid([ring(-thick), ring(0)], { wrapU: true });
      b.polygon(ring(-thick).reverse());
    });
    this.builder.polygon(ring(0));
    const start = this.uvs.length / 2;
    this.fill(0xffffff, (k) => {
      const a = ((k - start) / steps) * 2 * Math.PI;
      return [from.x + from.w * (0.5 + 0.49 * Math.cos(a)), from.y + from.h * (0.5 - 0.49 * Math.sin(a))];
    });
    return this;
  }

  get vertexCount(): number {
    return this.builder.vertexCount;
  }

  /** Moves everything added since `mark`. */
  move(mark: number, m: Matrix4): this {
    this.builder.transform(mark, m);
    return this;
  }

  build(): BufferGeometry {
    const g = pruned(this.builder.build());
    g.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2));
    g.setAttribute('color', new Float32BufferAttribute(this.colours, 3));
    return g;
  }
}
