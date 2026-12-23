/**
 * The visitors' skeleton: the joints of the motion clips (./../motions), a man's and a woman's proportions, and the pose the bodies and clothes are built in.
 * Local joint frames are the world's axes when the figure stands with its arms held out (the clips' rest pose): +X to its left, +Y up, +Z ahead.
 * Lengths are metres. Proportions are ordinary adult anthropometry (heights 1.76 m and 1.64 m, about 7.6 heads), an estimate and not a measurement of anyone.
 * The build pose has the arms hanging, 16 degrees off the body and a little bent, because that is how visitors carry them: a shoulder built that way keeps its shape.
 */
export type V3 = readonly [number, number, number];
/** x, y, z, w. */
export type Quat = readonly [number, number, number, number];

export const JOINT_NAMES = [
  'Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
  'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase',
] as const;
export const JOINTS = JOINT_NAMES.length;

/** Joint numbers. A right joint is its left one plus `RIGHT_ARM` or `RIGHT_LEG`. */
export const B = {
  hips: 0, spine: 1, spine1: 2, spine2: 3, neck: 4, head: 5,
  shoulder: 6, arm: 7, forearm: 8, hand: 9,
  thigh: 14, shin: 15, foot: 16, toe: 17,
  /**
   * Helpers, posed from the joints (./skin.ts). Half bends keep a joint's volume: hip, knee, elbow, shoulder, and half the forearm's twist.
   * The four skirt bones follow whichever leg pushes the cloth. The last three carry a bag, long hair and something held.
   */
  hipHalf: 22, kneeHalf: 24, elbowHalf: 26, armHalf: 28, twist: 30,
  skirtFront: 32, skirtBack: 34, bag: 36, hair: 37, prop: 38, belly: 39,
} as const;
export const RIGHT_ARM = 4;
export const RIGHT_LEG = 4;
/** Every bone a vertex can hang on. */
export const BONES = 40;

export const PARENT: readonly number[] = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];

export interface Figure {
  readonly name: 'man' | 'woman';
  /** Barefoot height. */
  readonly height: number;
  /** Each joint from its parent, in the parent's frame. */
  readonly offsets: readonly V3[];
  /** Each joint's local rotation in the build pose. */
  readonly bind: readonly Quat[];
}

interface Lengths {
  readonly height: number;
  readonly root: number;
  readonly hipX: number;
  readonly hipDrop: number;
  readonly thigh: number;
  readonly shin: number;
  readonly ankle: number;
  readonly spine: readonly [number, number, number, number, number];
  readonly clavicle: V3;
  readonly shoulder: V3;
  readonly upperArm: number;
  readonly forearm: number;
}

const about = (axis: V3, degrees: number): Quat => {
  const h = (degrees * Math.PI) / 360, s = Math.sin(h);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(h)];
};
const IDENTITY: Quat = [0, 0, 0, 1];

export const qmul = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export function qrot(q: Quat, v: V3): V3 {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
}
export const qinv = (q: Quat): Quat => [-q[0], -q[1], -q[2], q[3]];

/** Degrees the build pose's arm hangs off the body, the elbow bends and the leg opens. */
export const BIND = { abduction: 16, elbow: 16, leg: 2 } as const;

function figure(name: Figure['name'], l: Lengths): Figure {
  const [s0, s1, s2, neck, head] = l.spine;
  const offsets: V3[] = [[0, l.root, 0], [0, s0, -0.012], [0, s1, -0.006], [0, s2, -0.012], [0, neck, 0.004], [0, head, 0.022]];
  const bind: Quat[] = [IDENTITY, IDENTITY, IDENTITY, IDENTITY, IDENTITY, IDENTITY];
  for (const s of [1, -1]) {
    offsets.push([s * l.clavicle[0], l.clavicle[1], l.clavicle[2]], [s * l.shoulder[0], l.shoulder[1], l.shoulder[2]], [s * l.upperArm, 0, 0], [s * l.forearm, 0, 0]);
    bind.push(IDENTITY, about([0, 0, 1], -s * (90 - BIND.abduction)), about([0, 1, 0], -s * BIND.elbow), IDENTITY);
  }
  for (const s of [1, -1]) {
    offsets.push([s * l.hipX, -l.hipDrop, 0], [0, -l.thigh, 0], [0, -l.shin, 0], [0, -(l.ankle - 0.02), 0.135 * (l.height / 1.76)]);
    bind.push(about([0, 0, 1], s * BIND.leg), IDENTITY, about([0, 0, 1], -s * BIND.leg), IDENTITY);
  }
  return { name, height: l.height, offsets, bind };
}

export const MAN = figure('man', {
  height: 1.76, root: 0.957, hipX: 0.088, hipDrop: 0.04, thigh: 0.418, shin: 0.414, ankle: 0.085,
  spine: [0.075, 0.12, 0.13, 0.193, 0.1], clavicle: [0.03, 0.152, 0.03], shoulder: [0.148, -0.043, -0.03], upperArm: 0.3, forearm: 0.262,
});
export const WOMAN = figure('woman', {
  height: 1.64, root: 0.893, hipX: 0.086, hipDrop: 0.04, thigh: 0.39, shin: 0.385, ankle: 0.078,
  spine: [0.07, 0.112, 0.12, 0.18, 0.093], clavicle: [0.028, 0.14, 0.028], shoulder: [0.129, -0.038, -0.028], upperArm: 0.277, forearm: 0.242,
});

export interface Placed {
  readonly q: readonly Quat[];
  readonly p: readonly V3[];
}

/** Where every joint stands and how it is turned, given each one's offset and local rotation. */
export function place(offsets: readonly V3[], local: readonly Quat[]): Placed {
  const q: Quat[] = [], p: V3[] = [];
  for (let j = 0; j < JOINTS; j++) {
    const o = offsets[j] ?? [0, 0, 0], r = local[j] ?? IDENTITY, up = PARENT[j] ?? -1;
    const pq = q[up], pp = p[up];
    if (pq === undefined || pp === undefined) {
      q.push(r);
      p.push(o);
      continue;
    }
    const d = qrot(pq, o);
    q.push(qmul(pq, r));
    p.push([pp[0] + d[0], pp[1] + d[1], pp[2] + d[2]]);
  }
  return { q, p };
}

/** The figure's joints in the build pose, which every body and garment of it is built round. */
export const bound = (f: Figure): Placed => place(f.offsets, f.bind);
