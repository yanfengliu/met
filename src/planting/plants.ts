/** A plant set down in the world: one of its kind's shapes, its size, its turn and its leaves' colour. */
import { Matrix4, Vector3 } from 'three';

/** One plant: where its foot stands, its height against its kind's, its turn, and a colour its leaves are multiplied by. */
export interface Plant {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
  /** How broad it is for its height, against its kind: 1 where nothing is said. */
  readonly wide?: number;
  readonly yaw: number;
  readonly tint?: readonly [number, number, number];
}

/** A plant of one of its kind's shapes. */
export interface PlantedShape extends Plant {
  readonly shape: number;
}

/** A plant's frame: its foot, its turn and its size. */
export function plantMatrix({ x, y, z, yaw, scale, wide = 1 }: Plant): Matrix4 {
  return new Matrix4().makeRotationY(yaw).scale(new Vector3(scale * wide, scale, scale * wide)).setPosition(x, y, z);
}
