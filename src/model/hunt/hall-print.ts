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
import { deskScreens, paperMap } from './desk-map.js';
import { pruned } from './hall-build.js';
import { TICKETS } from './hall-dims.js';
import { gleaming } from './hall-gleam.js';
import { pictures, type Cell } from './hall-pictures.js';
import { dishes } from './stair-dishes.js';
import { CUT, signs } from './hall-signs.js';

const SHEET = { width: 2048, height: 2048 } as const;
const cell = (x: number, y: number, w: number, h: number): Cell => ({ x, y, w, h });

/** Four small guides for the desk's racks. */
export const GUIDES: readonly Cell[] = [0, 1, 2, 3].map((k) => cell(224 * k, 0, 224, 384));
/** The blank corner: from left to right rougher, and in its upper half metal. */
const PLAIN = cell(896, 0, 128, 384);
/** Two monitors at the top, a strip of blank white for plain lights, then the lit case back. */
const GLOW = cell(1568, 0, 256, 512);
export const LIT_BACK = cell(1568, 384, 256, 128);
export const SCREEN = cell(1024, 0, 288, 512);
export const CLOCK = cell(1312, 0, 256, 256);
export const QUEUE = cell(1312, 256, 256, 192);
/** The shop's banner and a word alone on a small sign, each with its ground painted round it so that the sheet's smaller copies bring in nothing else. */
export const SHOP = cell(1836, 12, 200, 205);
export const SHOP_PLATE = cell(1850, 374, 197, 128);
const SHOP_GROUND = cell(1824, 0, 224, 512);
/** The sign over the cases. */
export const BAND = cell(26, 388, 972, 92);
/** The case fronts' paint, a grey brown near the stone's own tone (P2: ./hall-cases.ts). */
export const FRONT = '#9e978a';
const BAND_GROUND = cell(0, 384, 1024, 100);
export const NORTH_SIGNS: readonly Cell[] = [cell(0, 484, 512, 432), cell(512, 484, 512, 432)];
export const SOUTH_SIGNS: readonly Cell[] = [cell(1024, 516, 512, 453), cell(1536, 516, 512, 453)];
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

/** P1 shows five magenta screens. On the one in use a darker strip sits above a light panel. The actual ticket prompts are our own. */
function screen(ctx: Ink): void {
  on(ctx, SCREEN, '#b024c0', (w, h) => {
    const wash = ctx.createLinearGradient(0, 0, w * .25, h);
    wash.addColorStop(0, '#9c21bd');
    wash.addColorStop(.5, '#b818ba');
    wash.addColorStop(1, '#d02387');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
    lines(ctx, `bold 17px ${SANS}`, '#ffffff', 24, 42, 0, ['THE MET']);
    lines(ctx, `bold 46px ${SANS}`, '#ffffff', 21, 103, 0, ['Tickets']);
    lines(ctx, `21px ${SANS}`, '#ffffff', 23, 144, 27, ['Welcome to the museum']);
    ['Get tickets', 'Members', 'Groups'].forEach((text, k) => {
      const y = 237 + 63 * k;
      ctx.fillStyle = 'rgba(68, 0, 94, 0.32)';
      ctx.fillRect(22, y, w - 44, 56);
      lines(ctx, `bold 21px ${SANS}`, '#ffffff', 39, y + 34, 0, [text]);
      lines(ctx, `26px ${SANS}`, '#ffffff', w - 54, y + 35, 0, ['›']);
    });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(22, 444, w - 44, 2);
    lines(ctx, `18px ${SANS}`, '#ffffff', 24, 478, 0, ['The Met Fifth Avenue']);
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
/** The hanging signs: a grey head over a thin line, the rooms' names, and on one of them the way out in a red foot (P2; interior-images.md #157). */
function hangingSigns(ctx: Ink): void {
  const text: readonly (readonly [place: Cell | undefined, floor: string, rooms: readonly string[], out?: string])[] = [
    [NORTH_SIGNS[0], 'Floor 1', ['Egyptian Art', 'The Temple of Dendur', 'The American Wing']],
    [NORTH_SIGNS[1], 'Floor 2', ['China, India', 'Japan, Korea', 'East Asia and South Asia']],
    [SOUTH_SIGNS[0], 'Floor 1', ['Greek and Roman', 'Africa', 'Ancient Americas', 'Oceania'], 'Exit to 81 Street'],
    [SOUTH_SIGNS[1], 'Floor 2', ['Arab Lands, Turkey, Iran,', 'Central Asia, and', 'Later South Asia', 'Modern and Contemporary', 'Photographs']],
  ];
  for (const [place, floor, rooms, out] of text) {
    if (place === undefined) continue;
    on(ctx, place, '#f3f1ec', (w, h) => {
      ctx.fillStyle = '#d6d4d2';
      ctx.fillRect(0, 0, w, 68);
      ctx.fillStyle = '#8d8a87';
      ctx.fillRect(0, 68, w, 2);
      lines(ctx, `bold 25px ${SANS}`, INK, 26, 44, 0, [floor]);
      lines(ctx, `29px ${SANS}`, INK, 26, 118, 47, rooms);
      if (out === undefined) return;
      ctx.fillStyle = '#c1272d';
      ctx.fillRect(0, h - 70, w, 70);
      lines(ctx, `29px ${SANS}`, '#ffffff', 26, h - 25, 0, [out]);
      // A wheelchair: head, back and seat, and the wheel round them.
      ctx.fillRect(w - 66, h - 46, 5, 17);
      ctx.fillRect(w - 66, h - 34, 20, 5);
      ctx.fillRect(w - 50, h - 34, 5, 14);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      for (const [y, r, from, to] of [[h - 53, 2.5, 0, 2 * Math.PI], [h - 26, 12, 0.35, 1.45 * Math.PI]] as const) {
        ctx.beginPath();
        ctx.arc(w - 63, y, r, from, to);
        ctx.stroke();
      }
    });
  }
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
  paperMap(ctx, on, PLAN);
  deskScreens(ctx, on);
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
/** For each screen, how far a hand has reached and whether a fingertip is on it. The sheet stays fixed through every change. */
export const atScreen = new Float32Array(2 * TICKETS.count);
print.onBeforeCompile = (shader) => {
  shader.uniforms['atScreen'] = { value: atScreen };
  shader.fragmentShader = `uniform vec2 atScreen[${String(TICKETS.count)}];\n` + shader.fragmentShader
    .replace('#include <metalnessmap_fragment>', /* glsl */ `
      #include <metalnessmap_fragment>
      #ifdef USE_MAP
        if (${inside(PLAIN)}) {
          vec2 plain = (vMapUv - ${uv(PLAIN.x, PLAIN.y + PLAIN.h)}) / vec2(${(PLAIN.w / SHEET.width).toFixed(6)}, ${(PLAIN.h / SHEET.height).toFixed(6)});
          roughnessFactor = plain.x;
          metalnessFactor = .5 * step(.5, plain.y);
        } else if (${CUT.map(inside).join(' || ')}) roughnessFactor = .44;
      #endif`)
    .replace('#include <emissivemap_fragment>', /* glsl */ `
      #include <emissivemap_fragment>
      #ifdef USE_MAP
        if (${inside(GLOW)}) {
          totalEmissiveRadiance += diffuseColor.rgb;
          diffuseColor.rgb *= .2;
        } else if (${inside(SCREEN)}) {
          // The dark heading and light controls on the screen in use (P1). The top button lights at contact.
          int kiosk = int(round((vHallPlace.x - ${TICKETS.first.toFixed(2)}) / ${TICKETS.spacing.toFixed(2)}));
          vec2 held = atScreen[clamp(kiosk, 0, ${String(TICKETS.count - 1)})];
          vec2 sheet = (vec2(vMapUv.x, 1. - vMapUv.y) * vec2(${SHEET.width.toFixed(1)}, ${SHEET.height.toFixed(1)})) - vec2(${SCREEN.x.toFixed(1)}, ${SCREEN.y.toFixed(1)});
          float ink = smoothstep(.07, .9, diffuseColor.g);
          bool heading = sheet.y < 166.;
          bool button = sheet.x > 22. && sheet.x < ${(SCREEN.w - 22).toFixed(1)} && sheet.y > 237. && sheet.y < 293.;
          vec3 panel = heading ? vec3(.012, .018, .09) : (button ? vec3(.29, .01, .4) : vec3(.46, .52, .68));
          if (button) panel = mix(panel, vec3(.68, .007, .098), held.y);
          vec3 readout = mix(panel, heading || button ? vec3(1.) : vec3(.018, .012, .045), ink);
          diffuseColor.rgb = mix(diffuseColor.rgb, readout, held.x);
          totalEmissiveRadiance += diffuseColor.rgb * .055;
          diffuseColor.rgb *= .20;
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

/** Builds geometry for `print` part by part: plain parts in a colour and a stuff, glowing ones, and panels with a cell of the sheet on their face. */
export class Fittings {
  private readonly builder = new MeshBuilder();
  private readonly colours: number[] = [];
  private readonly uvs: number[] = [];

  private fill(colour: ColorRepresentation, place: (k: number) => readonly [number, number], shade: (k: number) => number = () => 1): void {
    const c = new Color(colour);
    for (let first = this.uvs.length / 2, k = first; k < this.builder.vertexCount; k++) {
      const [spot, s] = [place(k), shade(k - first)];
      this.colours.push(c.r * s, c.g * s, c.b * s);
      this.uvs.push(spot[0] / SHEET.width, 1 - spot[1] / SHEET.height);
    }
  }

  /** `shade` darkens the part's vertices, by their numbers from its first. */
  plain(colour: ColorRepresentation, stuff: Stuff, draw: (b: MeshBuilder) => void, shade?: (k: number) => number): this {
    draw(this.builder);
    const spot = [PLAIN.x + PLAIN.w * Math.min(0.97, Math.max(0.03, stuff.rough)), PLAIN.y + PLAIN.h * (stuff.metal === true ? 0.25 : 0.75)] as const;
    this.fill(colour, () => spot, shade);
    return this;
  }

  /** `strength` is the light it sends out, in the scene's units, as a share of white. */
  glow(colour: ColorRepresentation, strength: number, draw: (b: MeshBuilder) => void): this {
    draw(this.builder);
    this.fill(new Color(colour).multiplyScalar(strength), () => [GLOW.x + GLOW.w / 2, LIT_BACK.y - 64]);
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
