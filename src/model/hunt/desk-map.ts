/**
 * The Great Hall's paper directory and the four screens behind the counter (interior-images.md #P1).
 * The print and the screen layouts are estimates. These outlines follow the main floor sections of
 * galleries/floormap-1.ts, to a few metres at this scale. North is right, Fifth Avenue below.
 */
import type { Cell, On } from './hall-pictures.js';

type Ink = CanvasRenderingContext2D;
type Area = readonly [colour: string, outline: readonly number[]];

const AREAS: readonly Area[] = [
  // West to east, south to north. Join the parts the map's tiles split.
  ['#96b8c8', [-140, -159, -89, -159, -89, -97, -140, -97]], // Modern
  ['#dfafa2', [-28, -156, -5, -179, 5, -179, 28, -156, 28, -147, 19, -147, 15, -136, -15, -136, -19, -147, -28, -147]], // Lehman
  ['#a7c3ac', [50, -135, 89, -135, 89, -160, 139, -160, 139, -98, 94, -98, 73, -93, 54, -96, 50, -102]], // American
  ['#bdabd0', [-150, -97, -89, -97, -89, -38, -95, -38, -95, -32, -150, -32]], // Rockefeller
  ['#ebc888', [-89, -136, 50, -136, 50, -105, 15, -105, 15, -119, -15, -119, -15, -66, -32, -66, -32, -38, -23, -38, -23, -66, -89, -66]], // European
  ['#ebc888', [15, -97, 50, -97, 50, -66, 15, -66]],
  ['#83b6af', [-15, -119, 15, -119, 15, -66, 9, -66, 9, -32, -9, -32, -9, -66, -15, -66]], // Medieval
  ['#a4b3d1', [50, -93, 100, -93, 100, -54, 93, -54, 93, -65, 50, -65]], // Arms
  ['#e5ad91', [-150, -32, -32, -32, -32, -3, -89, -3, -89, 9, -150, 9]], // Greek and Roman
  ['#e7d28a', [-30, -32, 30, -32, 30, -3, -30, -3]], // Great Hall
  ['#99b9cd', [32, -32, 103, -32, 103, -52, 115, -52, 115, -95, 152, -95, 152, 9, 90, 9, 90, -3, 32, -3]], // Egyptian
];

function map(ctx: Ink, centre: number, front: number, scale: number, x: number, z: number): void {
  ctx.save();
  ctx.translate(centre, front);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#fffefa';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  for (const [ink, points] of AREAS) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i] ?? 0, points[i + 1] ?? 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, z, 7, 0, 2 * Math.PI);
  ctx.fillStyle = '#bd0024';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function paperMap(ctx: Ink, on: On, panel: Cell): void {
  on(ctx, panel, '#f5f3ee', () => {
    ctx.fillStyle = '#29272e';
    ctx.font = 'bold 24px Arial';
    ctx.fillText('Floor 1', 40, 37);
    // South wall of the Great Hall, beside the door into Greek and Roman Art.
    map(ctx, 310, 231, 1.21, -27, -19);
    ctx.font = '15px Arial';
    const key = [['Great Hall', 9], ['Greek and Roman Art', 8], ['Egyptian Art', 10], ['Medieval Art', 6], ['Arms and Armor', 7], ['The American Wing', 2]] as const;
    for (const [i, [label, area]] of key.entries()) {
      const x = 60 + (i % 3) * 175, y = 271 + Math.floor(i / 3) * 22;
      ctx.fillStyle = AREAS[area]?.[0] ?? '#333333';
      ctx.fillRect(x - 18, y - 11, 12, 12);
      ctx.fillStyle = '#29272e';
      ctx.fillText(label, x, y);
    }
  });
}

// In the lit strip of the hall sheet, with a gutter above its plain white patch.
export const EGYPT: Cell = { x: 1588, y: 8, w: 216, h: 122 };
export const ROME: Cell = { x: 1588, y: 144, w: 216, h: 122 };
export const KEYS: Cell = { x: 1341, y: 455, w: 198, h: 52 };

export function deskScreens(ctx: Ink, on: On): void {
  for (const [panel, number, name, x, z] of [
    [EGYPT, '131', 'Temple of Dendur', 134, -66],
    [ROME, '162', 'Roman Court', -118, -17],
  ] as const) {
    on(ctx, panel, '#f3f5f4', (w, h) => {
      ctx.fillStyle = '#1e3446';
      ctx.fillRect(0, 0, w, 17);
      ctx.fillStyle = '#c11f35';
      ctx.fillRect(0, 0, 57, 17);
      ctx.fillStyle = '#f6faff';
      ctx.font = 'bold 8px Arial';
      ctx.fillText('Fifth Avenue', 5, 11);
      ctx.fillText('Find a gallery', 66, 11);
      ctx.fillStyle = '#c5d1da';
      ctx.fillRect(0, 17, 57, h - 17);
      ctx.fillStyle = '#182e46';
      ctx.font = 'bold 10px Arial';
      ctx.fillText('Floor 1', 6, 32);
      ctx.font = '7px Arial';
      ctx.fillText('Gallery', 6, 49);
      ctx.font = 'bold 20px Arial';
      ctx.fillText(number, 5, 69);
      ctx.font = '6px Arial';
      ctx.fillText(name, 6, 79, 46);
      ctx.fillStyle = '#465e77';
      ctx.fillRect(6, 93, 45, 13);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 7px Arial';
      ctx.fillText('Print map', 12, 102);
      map(ctx, 136, 110, 0.48, x, z);
    });
  }
  on(ctx, KEYS, '#1b1d21', () => {
    ctx.fillStyle = '#57565a';
    for (let row = 0; row < 5; row++) {
      for (let k = 0; k < 16; k++) {
        if (row === 4 && k > 3 && k < 10) continue;
        ctx.fillRect(4 + k * 12, 2 + row * 10, row === 4 && k === 3 ? 70 : 10, 8);
      }
    }
  });
}
