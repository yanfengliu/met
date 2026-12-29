/**
 * Gallery 165 is the room itself. The Met's object 247017 (https://www.metmuseum.org/art/collection/search/247017), its description and
 * public-domain installation photograph DP143704 give the mirrored four bays, the rear garden, bowl of fruit, gridded light, vaulted ceiling
 * and floor borders. The overall dimensions are the record's. All smaller measurements, pigments and painted details are estimates.
 */
import { BoxGeometry, DataTexture, LinearMipmapLinearFilter, Matrix4, MeshStandardMaterial, SRGBColorSpace, Vector3 } from 'three';

import type { Kit } from '../../build/types.js';
import { unitBox } from '../collection/kinds.js';
import { artworkTag } from '../collection/place.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { barrelVault } from '../lib/index.js';
import { panelColour, partition } from './material.js';

const X = -119.3; // Midpoint of the door at X −120.21..−118.39 on the map.
const Z = 0.38; // Just inside the doorway at Z 0.11.
const W = 3.34;
const H = 2.654;
const D = 5.839;
const WALL = 0.085;
const SPAN = W - 2 * WALL;
const LENGTH = D - WALL;
const SPRING = 2.22;

export const CUBICULUM_VIEW = {
  number: '165', id: 247017,
  eye: [X, MAIN_FLOOR_Y + 1.61, Z + 0.85],
  target: [X, MAIN_FLOOR_Y + 1.28, Z + LENGTH],
} as const;

// Pigment is drawn on the plaster, so even the finest painted details occupy no walkable space. All coordinates below are in the
// painted elevation, measured up from the floor. Neither the geometry nor the material reads an image.
const RED = 0x993d2d;
const EARTH = 0x67382f;
const IVORY = 0xe5c993;
const GOLD = 0xc4954f;
const SHADE = 0x493438;
const STONE = 0xb29676;
const SKY = 0x89a9a1;
const OLIVE = 0x4e6253;

class Fresco {
  readonly width: number;
  private readonly colours: Uint32Array;
  private seed = 165;

  constructor(readonly bays: number) {
    this.width = 200 * bays;
    this.colours = new Uint32Array(this.width * 360).fill(0xb09b80);
  }

  private random(): number {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  /** Draw a rectangle or a sloping course such as a roof or a receding ledge. */
  strip(x: number, y: number, width: number, height: number, colour: number, rise = 0): void {
    for (let i = 0; i < width; i++) {
      const base = Math.round(y + i * rise / width);
      for (let j = 0; j < height; j++) this.colours[(base + j) * this.width + x + i] = colour;
    }
  }

  oval(x: number, y: number, w: number, h: number, colour: number): void {
    for (let i = -w; i <= w; i++) {
      const half = Math.round(h * Math.sqrt(1 - (i / w) ** 2));
      this.strip(x + i, y - half, 1, half * 2 + 1, colour);
    }
  }

  /** Architectural dado, raised courses and a deep red frieze under the vault. */
  base(): void {
    const w = this.width;
    this.strip(0, 16, w, 73, EARTH);
    for (let i = 0; i < this.bays; i++) {
      const x = 200 * i;
      this.strip(x + 5, 20, 190, 62, STONE);
      this.strip(x + 13, 27, 174, 48, SHADE);
      this.strip(x + 15, 28, 171, 44, i % 2 ? 0x9f6550 : 0x8c8d7d);
      this.strip(x + 15, 28, 170, 2, IVORY);
      this.strip(x + 96, 29, 2, 42, GOLD);
    }
    this.strip(0, 86, w, 12, GOLD);
    this.strip(0, 96, w, 3, IVORY);
    this.strip(0, 99, w, 3, EARTH);
    this.strip(0, 102, w, 196, SKY);
    this.strip(0, 298, w, 18, RED);
    this.strip(0, 300, w, 2, GOLD);
    this.strip(0, 312, w, 3, IVORY);
    for (let x = 6; x < w; x += 12) this.strip(x, 305, 4, 5, GOLD);
  }

  column(x: number): void {
    this.strip(x - 11, 102, 22, 196, EARTH);
    this.strip(x - 9, 102, 15, 196, RED);
    for (const i of [-7, -3, 2]) this.strip(x + i, 107, 1, 182, GOLD);
    for (const y of [102, 286]) {
      this.strip(x - 14, y, 28, 12, GOLD);
      this.strip(x - 16, y + 3, 32, 2, IVORY);
      this.strip(x - 12, y + 8, 24, 2, EARTH);
    }
    for (const side of [-9, 9]) {
      this.oval(x + side, 289, 6, 5, IVORY);
      this.oval(x + side, 289, 4, 3, EARTH);
      this.oval(x + side, 289, 2, 1, GOLD);
    }
  }

  /** View through the painted columns to a portico with a pediment and receding wings. */
  portico(x: number, courtyard: boolean): void {
    const base = courtyard ? 165 : 127;
    this.strip(x, 102, 200, base - 102, courtyard ? RED : 0x866450);
    this.strip(x + 55, base, 90, 69, SHADE);
    this.strip(x + 72, base, 56, 60, RED);
    this.strip(x + 85, base, 30, 47, EARTH);
    this.strip(x + 90, base, 2, 45, GOLD);
    for (const u of [54, 67, 126, 139]) {
      this.strip(x + u, base, 8, 69, GOLD);
      this.strip(x + u + 1, base, 2, 69, IVORY);
      this.strip(x + u - 2, base + 63, 12, 4, STONE);
    }
    for (let i = 0; i < 108; i++) {
      const h = Math.round((54 - Math.abs(i - 54)) / 2);
      this.strip(x + i + 46, base + 69, 1, h + 4, EARTH);
      this.strip(x + i + 46, base + 72 + h, 1, 4, GOLD);
    }
    this.strip(x + 46, base + 67, 108, 3, IVORY);
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 46; j++) {
        const u = x + 100 + sign * (54 + j);
        this.strip(u, base - 9, 1, 99 + j, j % 15 < 5 ? GOLD : EARTH);
        this.strip(u, base + 82 + j, 1, 6, RED);
        this.strip(u, base + 90 + j, 1, 3, IVORY);
      }
    }
    for (let k = 1; k <= 4; k++) this.strip(x + 100 - k * 14, base - k * 4, k * 28, 2, IVORY);
    if (courtyard) {
      this.strip(x + 15, 108, 170, 7, GOLD);
      this.strip(x + 15, 151, 170, 5, GOLD);
    }
  }

  /** Rocky garden with a dark grotto, a balustrade above and an arbour reaching over it. */
  garden(x: number): void {
    this.strip(x, 102, 200, 111, 0x846554);
    for (let k = 0; k < 65; k++) {
      const u = x + 15 + Math.floor(this.random() * 170);
      const v = 115 + Math.floor(this.random() * 106);
      this.oval(u, v, 14, 12, k % 2 ? 0x5b4944 : STONE);
    }
    this.oval(x + 107, 138, 29, 43, SHADE);
    this.oval(x + 107, 116, 24, 6, GOLD);
    this.strip(x + 102, 121, 9, 17, STONE);
    this.oval(x + 107, 138, 24, 5, IVORY);
    this.strip(x + 13, 221, 174, 5, IVORY);
    for (let k = 19; k < 188; k += 11) this.strip(x + k, 226, 5, 13, GOLD);
    this.strip(x + 13, 239, 174, 3, IVORY);
    for (let i = 0; i < 145; i++) {
      const theta = Math.PI * this.random();
      const u = Math.round(x + 100 + (50 + this.random() * 29) * Math.cos(theta));
      const v = Math.round(238 + (31 + this.random() * 20) * Math.sin(theta));
      this.oval(u, v, 5, 4, i % 2 ? OLIVE : 0x849063);
    }
  }

  /** Speckle and broader patches of faded pigment, fixed across builds. */
  finish(): DataTexture {
    const { colours, width } = this;
    const data = new Uint8Array(colours.length * 4);
    const wash = new Float32Array(width * 4);
    for (let x = 0; x < wash.length; x++) wash[x] = 8 * Math.sin(x * 0.07) + 5 * Math.sin(x * 0.29);
    for (let i = 0, y = 0; i < colours.length; y++) {
      for (let x = 0; x < width; x++, i++) {
        const c = colours[i] ?? 0;
        const patina = (wash[x + y] ?? 0) + (wash[x + 2 * y] ?? 0) + 35 * (this.random() - 0.5);
        data[4 * i] = Math.max(0, Math.min(255, ((c >> 16) & 255) + patina));
        data[4 * i + 1] = Math.max(0, Math.min(255, ((c >> 8) & 255) + patina));
        data[4 * i + 2] = Math.max(0, Math.min(255, (c & 255) + patina));
        data[4 * i + 3] = 255;
      }
    }
    const map = new DataTexture(data, this.width, 360);
    map.colorSpace = SRGBColorSpace;
    map.generateMipmaps = true;
    map.minFilter = LinearMipmapLinearFilter;
    map.needsUpdate = true;
    return map;
  }
}

function plaster(rear: boolean): MeshStandardMaterial {
  const scene = new Fresco(rear ? 2 : 4);
  scene.base();
  if (rear) {
    scene.garden(0);
    scene.garden(200);
    // The fruit bowl above the ochre parapet, south of the light.
    scene.strip(195, 102, 65, 67, GOLD);
    scene.strip(195, 167, 65, 4, RED);
    scene.oval(227, 183, 24, 12, 0x6f9089);
    for (const x of [211, 222, 233, 244]) scene.oval(x, 191, 6, 6, x % 2 ? GOLD : RED);
    scene.oval(227, 200, 6, 6, IVORY);
    scene.strip(201, 185, 52, 2, IVORY);
    scene.column(72);
    scene.column(260);
  } else {
    for (let i = 0; i < 4; i++) scene.portico(200 * i, i % 2 === 1);
    for (const x of [200, 400, 600]) scene.column(x);
  }
  const map = scene.finish();
  return new MeshStandardMaterial({ name: rear ? 'cubiculum-garden' : 'cubiculum-porticoes', map, roughness: 0.95 });
}

/** Only the face looking into the room carries pigment. Mirror the composition across the room by UVs, keeping the solids outward-facing. */
function wall(mirror: boolean, height: number): BoxGeometry {
  const g = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const uv = g.getAttribute('uv');
  const normal = g.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) {
    if (normal.getZ(i) < 0.5) uv.setXY(i, 0, 0);
    else uv.setXY(i, mirror ? 1 - uv.getX(i) : uv.getX(i), uv.getY(i) * height / H);
  }
  return g;
}

const mural = wall(false, H);
const sideHeight = SPRING + 0.06;
const left = wall(false, sideHeight);
const right = wall(true, sideHeight);
let back: MeshStandardMaterial | undefined;
let side: MeshStandardMaterial | undefined;
const stone = new MeshStandardMaterial({ name: 'cubiculum-stone', color: 0xc3ac8b, roughness: 0.95 });
const trim = new MeshStandardMaterial({ name: 'cubiculum-moulding', color: 0xffe7bd, roughness: 0.88 });
const dark = panelColour('#453735');
const light = new MeshStandardMaterial({ name: 'cubiculum-light', color: 0xf4f4e6, emissive: 0xe9f2e6, emissiveIntensity: 0.35 });

export function cubiculum(kit: Kit): void {
  const tag = artworkTag(CUBICULUM_VIEW.id);
  const at = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeTranslation(X + x, MAIN_FLOOR_Y + y, Z + z);
  const box = (material: MeshStandardMaterial, x: number, y: number, z: number, w: number, h: number, d: number): void => {
    kit.addTagged(unitBox(), material, at(x, y, z).scale(new Vector3(w, h, d)), tag, material === partition ? dark : undefined);
  };

  kit.addTagged(mural, back ??= plaster(true), at(0, 0, LENGTH + WALL / 2).multiply(new Matrix4().makeRotationY(Math.PI)).scale(new Vector3(W, H, WALL)), tag);
  for (const s of [-1, 1]) {
    const axis = at(s * (W - WALL) / 2, 0, LENGTH / 2).multiply(new Matrix4().makeRotationY(-s * Math.PI / 2));
    kit.addTagged(s > 0 ? left : right, side ??= plaster(false), axis.scale(new Vector3(LENGTH, sideHeight, WALL)), tag);
    box(stone, s * (SPAN / 2 - 0.022), SPRING - 0.12, LENGTH / 2, 0.044, 0.12, LENGTH);
    box(trim, s * (SPAN / 2 - 0.035), SPRING - 0.05, LENGTH / 2, 0.07, 0.05, LENGTH);
  }
  // A shallow segmental barrel with two projecting transverse ribs.
  const rise = H - SPRING - 0.05;
  kit.addTagged(barrelVault({ span: SPAN, rise, length: LENGTH, thickness: 0.05 }), stone, at(0, SPRING, LENGTH / 2), tag);
  const rib = barrelVault({ span: SPAN - 0.08, rise, length: 0.09, thickness: 0.055 });
  for (const z of [LENGTH * 0.64, LENGTH - 0.055]) kit.addTagged(rib, trim, at(0, SPRING - 0.055, z), tag);

  // The rear grille is west of the painted surface, with the light offset to the viewer's left.
  const windowX = 0.465;
  box(trim, windowX, 0.91, LENGTH - 0.018, 1.03, 1.14, 0.036);
  box(light, windowX, 0.964, LENGTH - 0.041, 0.925, 1.035, 0.01);
  for (let k = -2; k <= 2; k++) box(partition, windowX + 0.18 * k, 0.964, LENGTH - 0.052, 0.012, 1.035, 0.012);
  for (let k = 1; k <= 5; k++) box(partition, windowX, 0.964 + k * 0.17, LENGTH - 0.062, 0.925, 0.011, 0.01);

  // A low mosaic finish with twin black borders. Leave the full width of the entry open.
  box(trim, 0, 0, LENGTH / 2, SPAN, 0.01, LENGTH);
  for (const inset of [0.23, 0.32]) {
    for (const s of [-1, 1]) {
      box(partition, s * (SPAN / 2 - inset), 0.01, LENGTH / 2, 0.04, 0.002, LENGTH - inset * 2 + 0.04);
      box(partition, 0, 0.01, LENGTH / 2 + s * (LENGTH / 2 - inset), SPAN - inset * 2 - 0.04, 0.002, 0.04);
    }
  }
}
