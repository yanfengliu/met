/** Short sheets kicked up by the energetic drops. Each starts at
 * parcelAt(flight). Use the scale of the impacting bead and the speed
 * normal to the water, with a fraction of that head going into the lip. */
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh } from 'three';
import type { Material, Vector3 } from 'three';
import { GRAVITY } from '../model/roche-north/fountain-flow.js';

const around = 36, capacity = 100;
// Radius relative to the rim, height fraction, radial and vertical normal.
const section = [
  [.44, -.3, -.82, .55], [.74, .51, -.94, .36], [1, 1, -.23, .97],
  [1.09, .57, .96, .26], [1.33, .12, .44, .9], [1.72, -.3, .08, 1],
] as const;
const perCrown = section.length * around;
const indices = (section.length - 1) * around * 6;
const buffer = (): BufferAttribute =>
  new BufferAttribute(new Float32Array(perCrown * 3 * capacity), 3).setUsage(DynamicDrawUsage);

export class PoolCrowns {
  readonly mesh: Mesh;
  private readonly points = buffer();
  private readonly normals = buffer();
  private readonly transparency = new BufferAttribute(new Float32Array(perCrown * capacity), 1).setUsage(DynamicDrawUsage);
  count = 0;

  constructor(material: Material) {
    const surface = new BufferGeometry();
    const triangles: number[] = [];
    for (let k = 0; k < capacity; k++) {
      for (let j = 1; j < section.length; j++) {
        const row = k * perCrown + j * around;
        for (let i = 0; i < around; i++) {
          const a = row + i, b = row + (i + 1) % around;
          triangles.push(a - around, b - around, b, b, a, a - around);
        }
      }
    }
    surface.setIndex(triangles);
    surface.setAttribute('position', this.points);
    surface.setAttribute('normal', this.normals);
    surface.setAttribute('crest', this.transparency);
    this.mesh = new Mesh(surface, material);
    this.mesh.name = 'engelhard-crowns';
    this.mesh.frustumCulled = false;
  }

  add(hit: Vector3, radius: number, phase: number, speed: number, time: number): void {
    if (radius < .0036) return;
    const life = .029 + 3.2 * radius;
    if (time >= life) return;
    if (this.count === capacity) throw new Error('Too many splash crowns');
    const start = this.count++ * perCrown;
    const age = time / life;
    const rise = Math.min(3.3 * radius, .028 * speed * speed / (2 * GRAVITY));
    const height = rise * (1 - age) ** 2 * Math.min(1.75, 8 * age);
    const size = radius * (1 + Math.sqrt(age) * 4);
    for (let i = 0; i < around; i++) {
      const u = i * (2 * Math.PI / around) + phase;
      const x = Math.cos(u), z = Math.sin(u);
      const crest = .68 + .31 * Math.cos(7 * u + phase * 17) + .26 * Math.sin(3 * u - phase);
      const span = size * (1 + .085 * Math.sin(5 * u + phase * 2) + .13 * Math.sin(3 * u));
      const tip = height * crest;
      let v = start + i;
      for (const [r, h, side, ny] of section) {
        this.points.setXYZ(v, hit.x + span * r * x, hit.y + h * tip, hit.z + span * r * z);
        this.normals.setXYZ(v, x * side, ny * (1.22 - .57 * crest), z * side);
        this.transparency.setX(v, Math.max(0, Math.min(1, tip / .014)) * Math.max(0., h + .21));
        v += around;
      }
    }
  }

  upload(): void {
    this.mesh.geometry.setDrawRange(0, this.count * indices);
    if (!this.count) return;
    for (const attribute of [this.points, this.normals, this.transparency]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, this.count * perCrown * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }
}
