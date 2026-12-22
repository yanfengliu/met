/** Distant summer crowns and plane-tree trunks against the Fifth Avenue row. See
 * exterior-images.md #34. Trunk locations and branch patterns are artistic estimates.
 * The positions either side of the 82nd Street opening leave the carriageway clear. */
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, SRGBColorSpace } from 'three';
import { seededRandom } from '../model/lib/organic.js';
import { EAST_LINE_Z, walkEastY } from '../model/site/ground.js';

function foliage(): CanvasTexture {
  const image = document.createElement('canvas');
  image.width = 1024;
  image.height = 512;
  const ctx = image.getContext('2d');
  if (!ctx) throw new Error('No canvas for the avenue trees');
  const random = seededRandom(82);
  for (const centre of [256, 768]) {
    const clusters: [number, number][] = [];
    ctx.strokeStyle = '#423b2f';
    ctx.lineCap = 'round';
    const branch = (x: number, y: number, angle: number, length: number, width: number): void => {
      const u = x + length * Math.sin(angle), v = y - length * Math.cos(angle);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.stroke();
      if (width < 1.65) {
        clusters.push([u, v]);
        return;
      }
      for (let i = -1; i <= 1; i++) {
        branch(u, v, .84 * angle + i * (.42 + .44 * random()), length * (.46 + .31 * random()), width * .61);
      }
    };
    branch(centre, 512, .11 * random() - .05, 156, 14);
    for (const [x, y] of clusters.sort((a, b) => a[1] - b[1])) {
      const tint = random() * 22;
      const r = 14 + 22 * random();
      for (let j = 0; j < 67; j++) {
        const a = random() * 2 * Math.PI;
        const d = r * Math.sqrt(random());
        const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
        if (Math.abs(x + dx - centre) > 245 || y + dy < 8) continue;
        const bright = Math.round(tint + random() * 23 - .71 * dy);
        ctx.fillStyle = 'rgb(' + String(35 + bright) + ',' + String(55 + bright) + ',' + String(26 + Math.round(bright * .55)) + ')';
        ctx.fillRect(x + dx, y + dy, 3 + random() * 6, 2 + random() * 5);
      }
    }
  }
  const texture = new CanvasTexture(image);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The grates and the trunks stand on the same surveyed sidewalk. */
export function plantedTrees(): [number, number][] {
  const random = seededRandom(1009);
  const places: [number, number][] = [];
  for (const x of [-193, -181, -147, -135, -124, -104, -97, -68, -55, -43, -24, -16, 13, 19, 33, 46, 57, 66, 96, 112, 131, 144, 184, 201]) {
    places.push([x, EAST_LINE_Z + .68]);
  }
  for (const x of [-6.7, 6.7]) for (let z = 57; z < 235; z += 10 + 6 * random()) {
    places.push([x + .83 * (random() - .5), z]);
  }
  return places;
}

export function streetTrees(): Mesh<BufferGeometry, MeshBasicMaterial> {
  const positions: number[] = [], uv: number[] = [], ids: number[] = [];
  const random = seededRandom(82);
  function tree(x: number, z: number, height: number, angle: number): void {
    const y = walkEastY(x, EAST_LINE_Z);
    const first = positions.length / 3;
    const left = .5 * Math.floor(random() * 2), flip = random() > .5;
    const w = height * (.33 + .14 * random());
    for (const top of [0, 1]) for (const sign of [-1, 1]) {
      positions.push(x + sign * w * Math.cos(angle), y + height * top, z + sign * w * Math.sin(angle));
      uv.push(left + (flip === (sign < 0) ? .498 : .002), top);
    }
    ids.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
  }
  for (const [x, z] of plantedTrees()) {
    if (z < 51) tree(x, z, 7 + 5 * random(), .13 * (random() - .5));
    else tree(x, z, 9 + 9 * random(), (random() * .45 + .33) * -Math.sign(x));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(ids);
  return new Mesh(g, new MeshBasicMaterial({ side: DoubleSide, map: foliage(), alphaTest: .46 }));
}
