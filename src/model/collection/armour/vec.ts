/**
 * The vector arithmetic of the armour kit: the part of three.js's Vector3 and Matrix4 the kit uses, with the same names, the same mutable, chained
 * methods and the same formulas, so that the kit builds in the detail layer's form worker, which loads no three.js (src/build/forms.ts), and draws
 * what it drew in the studio where it was judged. `./vec.test.ts` holds each method against three.js's own on seeded random inputs.
 * Matrices keep three.js's order: `elements` column by column, `set` taking them row by row.
 */

export class Vector3 {
  constructor(
    public x = 0,
    public y = 0,
    public z = 0,
  ) {}

  set(x: number, y: number, z: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }

  copy(v: Vector3): this {
    return this.set(v.x, v.y, v.z);
  }

  clone(): Vector3 {
    return new Vector3(this.x, this.y, this.z);
  }

  add(v: Vector3): this {
    return this.set(this.x + v.x, this.y + v.y, this.z + v.z);
  }

  sub(v: Vector3): this {
    return this.set(this.x - v.x, this.y - v.y, this.z - v.z);
  }

  subVectors(a: Vector3, b: Vector3): this {
    return this.set(a.x - b.x, a.y - b.y, a.z - b.z);
  }

  addScaledVector(v: Vector3, s: number): this {
    return this.set(this.x + v.x * s, this.y + v.y * s, this.z + v.z * s);
  }

  multiplyScalar(s: number): this {
    return this.set(this.x * s, this.y * s, this.z * s);
  }

  divideScalar(s: number): this {
    return this.multiplyScalar(1 / s);
  }

  negate(): this {
    return this.set(-this.x, -this.y, -this.z);
  }

  dot(v: Vector3): number {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }

  cross(v: Vector3): this {
    return this.crossVectors(this, v);
  }

  crossVectors(a: Vector3, b: Vector3): this {
    const [ax, ay, az, bx, by, bz] = [a.x, a.y, a.z, b.x, b.y, b.z];
    return this.set(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
  }

  lengthSq(): number {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }

  length(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }

  normalize(): this {
    return this.divideScalar(this.length() || 1);
  }

  distanceToSquared(v: Vector3): number {
    const [dx, dy, dz] = [this.x - v.x, this.y - v.y, this.z - v.z];
    return dx * dx + dy * dy + dz * dz;
  }

  distanceTo(v: Vector3): number {
    return Math.sqrt(this.distanceToSquared(v));
  }

  lerp(v: Vector3, alpha: number): this {
    return this.set(this.x + (v.x - this.x) * alpha, this.y + (v.y - this.y) * alpha, this.z + (v.z - this.z) * alpha);
  }

  /** As a point: turned, moved and divided by w. */
  applyMatrix4(m: Matrix4): this {
    const [x, y, z] = [this.x, this.y, this.z];
    const e = m.elements;
    const w = 1 / ((e[3] ?? 0) * x + (e[7] ?? 0) * y + (e[11] ?? 0) * z + (e[15] ?? 0));
    return this.set(
      ((e[0] ?? 0) * x + (e[4] ?? 0) * y + (e[8] ?? 0) * z + (e[12] ?? 0)) * w,
      ((e[1] ?? 0) * x + (e[5] ?? 0) * y + (e[9] ?? 0) * z + (e[13] ?? 0)) * w,
      ((e[2] ?? 0) * x + (e[6] ?? 0) * y + (e[10] ?? 0) * z + (e[14] ?? 0)) * w,
    );
  }

  /** Turned by `angle` radians about the unit `axis`: three.js's quaternion from the axis and angle, applied as three.js applies it. */
  applyAxisAngle(axis: Vector3, angle: number): this {
    const s = Math.sin(angle / 2);
    const [qx, qy, qz, qw] = [axis.x * s, axis.y * s, axis.z * s, Math.cos(angle / 2)];
    const [vx, vy, vz] = [this.x, this.y, this.z];
    const tx = 2 * (qy * vz - qz * vy);
    const ty = 2 * (qz * vx - qx * vz);
    const tz = 2 * (qx * vy - qy * vx);
    return this.set(vx + qw * tx + qy * tz - qz * ty, vy + qw * ty + qz * tx - qx * tz, vz + qw * tz + qx * ty - qy * tx);
  }

  /** By a 3 × 3 matrix given column by column (a normal matrix). */
  applyMatrix3(e: readonly number[]): this {
    const [x, y, z] = [this.x, this.y, this.z];
    return this.set(
      (e[0] ?? 0) * x + (e[3] ?? 0) * y + (e[6] ?? 0) * z,
      (e[1] ?? 0) * x + (e[4] ?? 0) * y + (e[7] ?? 0) * z,
      (e[2] ?? 0) * x + (e[5] ?? 0) * y + (e[8] ?? 0) * z,
    );
  }

  fromArray(array: ArrayLike<number>, offset = 0): this {
    return this.set(array[offset] ?? 0, array[offset + 1] ?? 0, array[offset + 2] ?? 0);
  }

  toArray(array: number[], offset = 0): number[] {
    array[offset] = this.x;
    array[offset + 1] = this.y;
    array[offset + 2] = this.z;
    return array;
  }
}

export class Matrix4 {
  readonly elements: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

  /** Sets the matrix from its entries given row by row. */
  set(...rows: readonly number[]): this {
    for (let r = 0; r < 4; r += 1) for (let c = 0; c < 4; c += 1) this.elements[c * 4 + r] = rows[r * 4 + c] ?? 0;
    return this;
  }

  identity(): this {
    return this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  }

  copy(m: Matrix4): this {
    for (let k = 0; k < 16; k += 1) this.elements[k] = m.elements[k] ?? 0;
    return this;
  }

  clone(): Matrix4 {
    return new Matrix4().copy(this);
  }

  makeTranslation(x: number | Vector3, y = 0, z = 0): this {
    if (x instanceof Vector3) return this.set(1, 0, 0, x.x, 0, 1, 0, x.y, 0, 0, 1, x.z, 0, 0, 0, 1);
    return this.set(1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1);
  }

  makeScale(x: number, y: number, z: number): this {
    return this.set(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1);
  }

  makeRotationX(theta: number): this {
    const [c, s] = [Math.cos(theta), Math.sin(theta)];
    return this.set(1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1);
  }

  makeRotationY(theta: number): this {
    const [c, s] = [Math.cos(theta), Math.sin(theta)];
    return this.set(c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1);
  }

  makeRotationZ(theta: number): this {
    const [c, s] = [Math.cos(theta), Math.sin(theta)];
    return this.set(c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  }

  makeBasis(x: Vector3, y: Vector3, z: Vector3): this {
    return this.set(x.x, y.x, z.x, 0, x.y, y.y, z.y, 0, x.z, y.z, z.z, 0, 0, 0, 0, 1);
  }

  setPosition(x: number | Vector3, y = 0, z = 0): this {
    const [px, py, pz] = x instanceof Vector3 ? [x.x, x.y, x.z] : [x, y, z];
    this.elements[12] = px;
    this.elements[13] = py;
    this.elements[14] = pz;
    return this;
  }

  multiply(m: Matrix4): this {
    return this.multiplyMatrices(this, m);
  }

  premultiply(m: Matrix4): this {
    return this.multiplyMatrices(m, this);
  }

  multiplyMatrices(a: Matrix4, b: Matrix4): this {
    const ae = [...a.elements];
    const be = [...b.elements];
    const at = (e: readonly number[], row: number, column: number): number => e[column * 4 + row] ?? 0;
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        this.elements[c * 4 + r] = at(ae, r, 0) * at(be, 0, c) + at(ae, r, 1) * at(be, 1, c) + at(ae, r, 2) * at(be, 2, c) + at(ae, r, 3) * at(be, 3, c);
      }
    }
    return this;
  }

  determinant(): number {
    const e = this.elements;
    const [n11, n21, n31, n41, n12, n22, n32, n42, n13, n23, n33, n43, n14, n24, n34, n44] = e as [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number];
    const t11 = n23 * n34 - n24 * n33;
    const t12 = n22 * n34 - n24 * n32;
    const t13 = n22 * n33 - n23 * n32;
    const t21 = n21 * n34 - n24 * n31;
    const t22 = n21 * n33 - n23 * n31;
    const t23 = n21 * n32 - n22 * n31;
    return n11 * (n42 * t11 - n43 * t12 + n44 * t13) - n12 * (n41 * t11 - n43 * t21 + n44 * t22) + n13 * (n41 * t12 - n42 * t21 + n44 * t23) - n14 * (n41 * t13 - n42 * t22 + n43 * t23);
  }

  /** The matrix that turns normals as this one turns surfaces, column by column: its upper 3 × 3 inverted and transposed (three.js's Matrix3 `getNormalMatrix`). */
  normalMatrix(): number[] {
    const e = this.elements;
    const [n11 = 0, n21 = 0, n31 = 0, n12 = 0, n22 = 0, n32 = 0, n13 = 0, n23 = 0, n33 = 0] = [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]];
    const t11 = n33 * n22 - n32 * n23;
    const t12 = n32 * n13 - n33 * n12;
    const t13 = n23 * n12 - n22 * n13;
    const det = n11 * t11 + n21 * t12 + n31 * t13;
    if (det === 0) return [0, 0, 0, 0, 0, 0, 0, 0, 0];
    const k = 1 / det;
    const inverse = [t11 * k, (n31 * n23 - n33 * n21) * k, (n32 * n21 - n31 * n22) * k, t12 * k, (n33 * n11 - n31 * n13) * k, (n31 * n12 - n32 * n11) * k, t13 * k, (n21 * n13 - n23 * n11) * k, (n22 * n11 - n21 * n12) * k];
    const [i0 = 0, i1 = 0, i2 = 0, i3 = 0, i4 = 0, i5 = 0, i6 = 0, i7 = 0, i8 = 0] = inverse;
    return [i0, i3, i6, i1, i4, i7, i2, i5, i8];
  }
}

/** An axis-aligned box that grows to take in points; empty until it has one. */
export class Box {
  readonly min = new Vector3(Infinity, Infinity, Infinity);
  readonly max = new Vector3(-Infinity, -Infinity, -Infinity);

  makeEmpty(): this {
    this.min.set(Infinity, Infinity, Infinity);
    this.max.set(-Infinity, -Infinity, -Infinity);
    return this;
  }

  isEmpty(): boolean {
    return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
  }

  expandByPoint(p: Vector3): this {
    this.min.set(Math.min(this.min.x, p.x), Math.min(this.min.y, p.y), Math.min(this.min.z, p.z));
    this.max.set(Math.max(this.max.x, p.x), Math.max(this.max.y, p.y), Math.max(this.max.z, p.z));
    return this;
  }
}

/** A colour '#rrggbb' in sRGB as its linear red, green and blue, as three.js's Color reads it. */
export function linearOfHex(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  const linear = (byte: number): number => {
    const c = byte / 255;
    return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4);
  };
  return [linear((value >> 16) & 255), linear((value >> 8) & 255), linear(value & 255)];
}
