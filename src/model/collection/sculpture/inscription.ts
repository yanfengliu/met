/** Labels on inclined plinths and alongside the wall reliefs. Only the
 * paper face bears ink. Use the same title and date as the artwork card. */
import { BoxGeometry, CanvasTexture, Matrix4, MeshStandardMaterial, SRGBColorSpace, Texture, Vector3 } from 'three';

import { COURT } from '../../roche-north/plan.js';
import type { ArtPiece, Placement } from '../place.js';
import { plainText } from '../plain-text.js';
import type { PlaceholderEntry } from '../types.js';

function typeset(entry: PlaceholderEntry): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  const folds = entry.id === 247004;
  canvas.height = folds ? 906 : 418;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable for sculpture label');
  ctx.fillStyle = '#eee6d3';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#2c2924';
  ctx.font = '40px Arial, sans-serif';
  ctx.fillText(plainText(entry.maker), 48, 66, 928);
  ctx.font = 'bold 48px Georgia, serif';
  let y = 137, line = '';
  const write = (): void => { ctx.fillText(line, 48, y, 928); y += 51; };
  for (const word of plainText(entry.title).split(/\s+/u)) {
    if (line && ctx.measureText(line + ' ' + word).width > 920 && y <= 188) {
      write();
      line = '';
    }
    line = line ? line + ' ' + word : word;
  }
  write();
  ctx.font = '38px Arial, sans-serif';
  ctx.fillText(plainText(entry.date), 48, y + 2, 928);
  ctx.fillText(plainText(entry.medium), 48, y + 48, 928);
  ctx.font = '34px Arial, sans-serif';
  if (folds) {
    // The card against the shallow upper stone is nearly square.
    // The observation is adapted from The Met's catalogue, 03.12.17.
    ctx.fillText(plainText(entry.creditLine), 48, 346, 928);
    ctx.font = '42px Arial, sans-serif';
    const lines = [
      'Look at the fine folds of linen across the',
      'chest and compare them with the weight',
      'of the wool mantle over the arm.',
      'The small holes along the sleeves once',
      'held metal buttons.',
    ];
    lines.forEach((line, i) => { ctx.fillText(line, 48, 467 + i * 54, 928); });
    ctx.fillStyle = '#2c2924';
    ctx.fillRect(332, 839, 360, 67);
    ctx.fillStyle = '#f7f2e7';
    ctx.font = 'bold 46px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(plainText(entry.accession), 512, 889, 344);
  } else ctx.fillText(plainText(entry.accession), 48, 385, 928);
  return canvas;
}

export function inscription(entry: PlaceholderEntry): CanvasTexture {
  const t = new CanvasTexture(typeset(entry));
  t.anisotropy = 8;
  return t;
}

/** Signed displacement towards the east from the centre of the relief. */
export function beside(id: number): number | undefined {
  return id === 10909 ? -1.77 : id === 10912 ? 1.05 : undefined;
}

function paper() {
  const g = new BoxGeometry().translate(0, .5, 0);
  const uv = g.getAttribute('uv'), n = g.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) if (n.getZ(i) < .99) uv.setXY(i, .01, .01);
  return g;
}
const geometry = paper();
const inks = new Map<number, MeshStandardMaterial>();

export const isWallCard = (material: object): boolean => Array.from(inks.values()).some(m => m === material);

function print(entry: PlaceholderEntry): MeshStandardMaterial {
  const found = inks.get(entry.id);
  if (found) return found;
  const map = new Texture();
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const material = new MeshStandardMaterial({ name: 'memorial-card', map, roughness: .76 });
  material.onBeforeCompile = () => {
    if (map.version > 0) return;
    map.image = typeset(entry);
    map.needsUpdate = true;
  };
  inks.set(entry.id, material);
  return material;
}

/** Like the inclined plaques this is part of the work for picking. */
export function wallCard(entry: PlaceholderEntry, at: Placement): ArtPiece | undefined {
  const side = beside(entry.id);
  if (side === undefined) return undefined;
  const matrix = new Matrix4().makeRotationY(at.facing);
  matrix.scale(new Vector3(.305, .14, .013));
  matrix.setPosition(COURT.minX + .007, at.floor + 1.33, at.z + side);
  return { role: 'plinth', geometry, material: print(entry), matrix };
}
