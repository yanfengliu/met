/** The stones of gallery 131 as geometry and its two pictures as textures, from the bytes of the plain code that lays and draws them (./dendur-stones.ts, ./dendur-work.ts). */
import { Box3, BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, RGBAFormat, Sphere, Vector3 } from 'three';
import type { PixelFormat } from 'three';

import { texelsOf } from '../prepared.js';
import { SIDE } from './dendur-atlas.js';
import { GRAIN_SIDE } from './dendur-grain.js';
import { ARRAYS, HEAD, packedStones, type Stones } from './dendur-stones.js';
import { doDendurWork, type DendurStones, type DendurWork } from './dendur-work.js';
import { memo } from './shapes.js';

function unpacked({ buffer, byteOffset }: Uint8Array): BufferGeometry {
  const [points = 0, corners = 0, x0, y0, z0, x1, y1, z1, far] = new Float64Array(buffer, byteOffset, HEAD);
  const geometry = new BufferGeometry();
  let at = byteOffset + 8 * HEAD;
  for (const [name, size] of ARRAYS) {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(buffer, at, size * points), size));
    at += 4 * size * points;
  }
  geometry.setIndex(new BufferAttribute(new Uint32Array(buffer, at, corners), 1));
  const box = new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1));
  geometry.boundingBox = box;
  geometry.boundingSphere = new Sphere(box.getCenter(new Vector3()), far);
  return geometry;
}

/** The stones that `lay` lays: one geometry for each `key`. */
export const laid = (key: string, lay: (b: Stones) => void): BufferGeometry => memo(key, () => unpacked(packedStones(lay)));

/** A helper's bytes if it has done the work, else our own. */
const done = (work: DendurWork): Uint8Array => texelsOf(work, () => doDendurWork(work));

/** The stones that take long to lay. */
export const stonesOf = (work: DendurStones): BufferGeometry => memo(work, () => unpacked(done(work)));

function picture(texels: Uint8Array, side: number, format: PixelFormat): DataTexture {
  const texture = new DataTexture(texels, side, side, format);
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** The grain of worn stone (./dendur-grain.ts), a tile without seams. */
export const stoneTile = (): DataTexture => memo('dendur-grain-tile', () => {
  const tile = picture(done('dendur-grain'), GRAIN_SIDE, RGBAFormat);
  tile.wrapT = RepeatWrapping;
  return tile;
});

/** The relief's drawing (./dendur-scenes.ts), its first row the top. Made on first use in the renderer: Node's builds and the walk's collision never need a canvas. */
export const reliefDrawing = (): DataTexture => memo('dendur-relief-drawing', () => picture(done('dendur-relief'), SIDE, RedFormat));
