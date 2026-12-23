/** A plant set down in the world: one of its kind's shapes, its size, its turn and its leaves' colour. */
import { Matrix4, Vector3 } from 'three';

/** One plant: where its foot stands, its size against its kind's, its turn, and a colour its leaves are multiplied by. */
export interface Plant {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
  readonly yaw: number;
  readonly tint?: readonly [number, number, number];
}

/** A plant of one of its kind's shapes. */
export interface PlantedShape extends Plant {
  readonly shape: number;
}

/** A plant's frame: its foot, its turn and its size. */
export const plantMatrix = (p: Plant): Matrix4 => new Matrix4().makeRotationY(p.yaw).scale(new Vector3(p.scale, p.scale, p.scale)).setPosition(p.x, p.y, p.z);
