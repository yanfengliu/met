/** Roche's Great Hall desk, after the north balcony view in interior-images.md #P1.
 * Eight straight runs, each with a sloping rack, a ledge and a lower working surface.
 * Distances in the profiles are face distances from the desk axis, in metres. */
import { CanvasTexture, Color, Float32BufferAttribute, Matrix4, MeshStandardMaterial, SRGBColorSpace } from 'three';
import type { BufferGeometry } from 'three';

import { surfaced } from '../finishes.js';
import { MeshBuilder, type V2, type V3 } from '../lib/builder.js';
import { seededRandom } from '../lib/organic.js';
import { lathe } from '../lib/sweep.js';

const face = Math.PI / 8;
function octagon(points: readonly V2[], closed = true): BufferGeometry {
  const profile = points.map(([r, h]): V2 => [r / Math.cos(face), h]);
  const g = lathe({ points: profile, closed }, { segments: 8, start: face }).toNonIndexed();
  // A mitred joint has two different normals along each corner.
  g.computeVertexNormals();
  return g;
}

export const counterStone = surfaced(new MeshStandardMaterial({
  name: 'huntCounterStone', color: '#c8b69f', roughness: .37,
}), 'sandstone');

export function deskBody(): BufferGeometry {
  const b = new MeshBuilder();
  b.append(octagon([
    [2.37, 0], [2.59, 0], [2.59, .115], [2.65, .115], [2.66, .13],
    [2.66, .205], [2.645, .214], [2.645, .785], [2.716, .861],
    [2.826, .861], [2.841, .876], [2.841, .91], [2.835, .917],
    [2.80, .917], [2.66, 1.107], [2.66, 1.122], [2.653, 1.129],
    [2.444, 1.129], [2.433, 1.117], [2.433, 1.08], [2.48, 1.08],
    [2.48, .777], [2.04, .777], [2.04, .73], [2.37, .73],
  ]));
  b.append(octagon([
    [0, 0], [.77, 0], [.77, .15], [.792, .15], [.792, 1.17],
    [.83, 1.17], [.83, 1.21], [.813, 1.226], [.429, 1.226], [.429, 1.61],
    [.451, 1.61], [.451, 1.666], [.42, 1.7], [0, 1.7],
  ], false));
  return b.build();
}

/** The faceted, flared vessel on the central pedestal. The opening is 182 mm deep. */
export function deskVase(): BufferGeometry {
  return octagon([
    [0, 0], [.31, 0], [.31, .072], [.294, .089], [.268, .089], [.238, .162],
    [.235, .275], [.254, .657], [.295, .975], [.339, 1.15], [.39, 1.19],
    [.39, 1.268], [.373, 1.3], [.315, 1.3], [.295, 1.28], [.258, 1.118], [0, 1.118],
  ], false);
}

// Four small original covers. The reference shows runs of red, maroon and pale paper.
// The type and illustrations are designs for the model. Leave a white margin at right
// for the vertex-coloured parts of the same mesh.
function paperStock(): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const paper = document.createElement('canvas');
  paper.width = 1024;
  paper.height = 384;
  const ctx = paper.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, paper.width, paper.height);
  for (const [k, [ground, ink, title, line]] of ([
    ['#b50c2c', '#ffede2', 'Map', 'Fifth Avenue'],
    ['#6d1e2d', '#f9d4af', 'Guide', 'European Paintings'],
    ['#ede7d7', '#382b1c', 'Gallery', 'Egyptian Art'],
    ['#2a4650', '#f0cd99', 'Gallery', 'Greek and Roman Art'],
  ] as const).entries()) {
    ctx.save();
    ctx.translate(224 * k, 0);
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, 224, 384);
    ctx.fillStyle = ink;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('THE MET', 18, 35);
    ctx.fillRect(18, 48, 188, 2);
    ctx.font = '46px Georgia, serif';
    ctx.fillText(title, 16, 99);
    ctx.font = '16px Georgia, serif';
    ctx.fillText(line, 18, 126);
    if (k === 0) {
      // Three arcaded openings and a stepped podium.
      ctx.fillRect(24, 314, 176, 4);
      ctx.fillRect(31, 307, 162, 3);
      ctx.fillRect(32, 222, 160, 6);
      ctx.fillRect(29, 239, 166, 2);
      for (let i = 0; i < 4; i++) {
        const x = 34 + i * 50;
        ctx.fillRect(x, 247, 6, 55);
        ctx.fillRect(x - 2, 244, 10, 3);
        if (i < 3) {
          ctx.beginPath();
          ctx.arc(x + 28, 272, 19, Math.PI, 2 * Math.PI);
          ctx.strokeStyle = ink;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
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
        ctx.rotate(i * .39);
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
    ctx.restore();
  }
  const texture = new CanvasTexture(paper);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export const counterContents = new MeshStandardMaterial({
  name: 'huntCounterContents', map: paperStock(), vertexColors: true, roughness: .52,
});

export function deskContents(): BufferGeometry {
  const b = new MeshBuilder();
  const colours: number[] = [], covers = new Map<number, number>();
  const random = seededRandom(1970);
  const paint = (hex: number): void => {
    const c = new Color(hex);
    while (colours.length < b.vertexCount * 3) colours.push(c.r, c.g, c.b);
  };
  const box = (a: V3, z: V3, c: number): void => { b.box(a, z); paint(c); };
  b.append(octagon([[2.589, .008], [2.594, .008], [2.594, .115], [2.589, .115]]));
  paint(0x715541);
  b.append(octagon([[2.644, .768], [2.648, .768], [2.648, .785], [2.644, .785]]));
  paint(0x876641);
  const slope = Math.atan2(.14, .19);
  const rack = new Matrix4().makeRotationX(-slope).setPosition(0, .917, 2.80);
  // A rack is stocked in runs, with the most-used guides close to its service point.
  // A dash is an empty slot. Keep this deterministic as people move round the desk.
  const stockPlan = ['0000111-22300', '33222-0000011', '1110033-22200', '0000-11222233',
    '00-3320001112', '0033322-11000', '222110000-033', '110002233-000'];
  for (const [i, plan] of stockPlan.entries()) {
    const start = b.vertexCount;
    for (let j = 0; j < 13; j++) {
      if (plan[j] === '-') continue;
      const x = (j - 6) * .161 + .005 * (random() - .5);
      const stock = .003 + random() * .021;
      const cover = Number(plan[j]);
      const height = [.22, .19, .211, .172][cover] ?? .21;
      const slant = (random() - .5) * .032;
      const first = b.vertexCount;
      // A short stack of folded guides, with the printed face sitting on top.
      box([-.074, 0, 0], [.074, height, stock], 0xddd0ba);
      b.box([-.074, 0, stock], [.074, height, stock + .001], ['+z']);
      const end = b.vertexCount;
      const corner = (dx: number, h: number): number => b.vertex(dx, h, stock + .001, 0, 0, 1);
      b.quad(corner(-.074, 0), corner(.074, 0), corner(.074, height), corner(-.074, height));
      paint(0xffffff);
      covers.set(end, cover);
      const lay = new Matrix4().makeRotationZ(slant).setPosition(x, .074 * Math.abs(Math.sin(slant)), 0);
      b.transform(first, lay.premultiply(rack));
    }
    // The retaining lip and staff terminals face opposite ways.
    box([-1.153, .903, 2.833], [1.153, .94, 2.843], 0xb19a71);
    if (i % 2 === 1) {
      box([-.17, .777, 2.12], [.17, .797, 2.39], 0x443d37);
      box([-.034, .796, 2.26], [.034, 1.007, 2.32], 0x5b5550);
      box([-.226, .883, 2.206], [.226, 1.167, 2.262], 0x282829);
      box([-.205, .91, 2.204], [.205, 1.15, 2.207], 0x608797);
    }
    b.transform(start, new Matrix4().makeRotationY(i * Math.PI / 4));
  }
  const g = b.build();
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .95, .5);
  for (const [mark, cover] of covers) {
    // Box +Z face, before the tilt and the turn into the bay.
    const left = (cover * 112 + 2) / 512, right = left + 108 / 512;
    uv.setXY(mark, left, .01);
    uv.setXY(mark + 1, right, .01);
    uv.setXY(mark + 2, right, .99);
    uv.setXY(mark + 3, left, .99);
  }
  g.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return g;
}
