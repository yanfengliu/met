/** The unbroken water and the free drops in front of the bronzes. One
 * strip mesh and one instanced draw. Both sample the same trajectories
 * and clock as the impact calculation in pool-waves.ts. */
import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, Quaternion,
  ShaderMaterial, SphereGeometry, Vector3,
} from 'three';

import { packet, parcelAt, pointAt, radiusAt, rebound, velocityAt } from '../model/roche-north/fountain-flow.js';
import type { Jet } from '../model/roche-north/fountain-flow.js';
import { COURT_WATER } from '../model/roche-north/plan.js';

const shader = new ShaderMaterial({
  name: 'engelhard-spray', transparent: true, depthWrite: false,
  vertexShader: /* glsl */ `
    varying vec3 waterPoint;
    varying vec3 waterNormal;
    void main() {
      vec3 n = normal;
      vec4 p = vec4(position, 1.);
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        mat3 m = mat3(instanceMatrix);
        n = m * (n / vec3(dot(m[0],m[0]), dot(m[1],m[1]), dot(m[2],m[2])));
      #endif
      waterNormal = normalize(n);
      waterPoint = p.xyz;
      gl_Position = projectionMatrix * viewMatrix * p;
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 waterPoint;
    varying vec3 waterNormal;
    // A compressed angular description of the banks of roof lights
    // and the west curtain wall, integrated over a subpixel highlight.
    float roof(vec3 r) {
      vec2 q = r.xz / max(.08, r.y);
      float bars = .57 + .43 * smoothstep(-.85, -.45, cos(q.x * 23.));
      float high = smoothstep(.38, .82, r.y) * bars;
      float west = smoothstep(.75, .97, -r.z) * smoothstep(-.27, .14, r.y);
      return 2.6 * high + 1.15 * west;
    }
    void main() {
      vec3 n = normalize(waterNormal), eye = normalize(cameraPosition - waterPoint);
      vec3 r = reflect(-eye, n);
      float edge = pow(1. - clamp(dot(n, eye), 0., 1.), 5.);
      vec3 bent = refract(-eye, n, .75019);
      float light = roof(r), beam = roof(-bent - .55 * n);
      float film = .16 + .6 * edge;
      vec3 colour = vec3(.12, .16, .17) * (.6 + .52 * n.y) +
         vec3(.87, .945, 1.) * ((.47 + edge * .53) * light + .8 * beam);
      float coverage = clamp(film + .49 * light + .38 * beam, .25, .95);
      gl_FragColor = vec4(colour, coverage);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
});

const SIDES = 9, SEGMENTS = 46;
const RINGS = SEGMENTS + 1;
const MAX_DROPS = 600;
const up = new Vector3(0, 1, 0);

export class PoolSpray {
  readonly root = new Group();
  readonly drops = new InstancedMesh(new SphereGeometry(1, 8, 6), shader, MAX_DROPS);
  private readonly position: BufferAttribute;
  private readonly normals: BufferAttribute;
  private readonly at = new Vector3();
  private readonly axis = new Vector3();
  private readonly across = new Vector3();
  private readonly front = new Vector3();
  private readonly scale = new Vector3();
  private readonly tilt = new Quaternion();
  private readonly matrix = new Matrix4();

  constructor(private readonly jets: readonly Jet[]) {
    const core = new BufferGeometry();
    const buffer = (): BufferAttribute => new BufferAttribute(new Float32Array(jets.length * SIDES * RINGS * 3), 3).setUsage(DynamicDrawUsage);
    core.setAttribute('position', this.position = buffer());
    core.setAttribute('normal', this.normals = buffer());
    const indices: number[] = [];
    for (let k = 0; k < jets.length; k++) {
      for (let j = 0; j < SEGMENTS; j++) {
        const first = (k * RINGS + j) * SIDES;
        for (let i = 0; i < SIDES; i++) {
          const a = first + i, b = first + (i + 1) % SIDES;
          indices.push(a, b, b + SIDES, a, b + SIDES, a + SIDES);
        }
      }
    }
    core.setIndex(indices);
    const streams = new Mesh(core, shader);
    streams.name = 'engelhard-threads';
    this.drops.name = 'engelhard-drops';
    this.drops.instanceMatrix.setUsage(DynamicDrawUsage);
    // The whole pool is tested against the camera once by the layer.
    streams.frustumCulled = false;
    this.drops.frustumCulled = false;
    this.root.add(streams, this.drops);
  }

  private thread(jet: Jet, k: number, time: number): void {
    const { axis, across, front, at } = this;
    across.set(-jet.velocity.z, 0, jet.velocity.x).normalize();
    for (let j = 0; j < RINGS; j++) {
      const t = j / SEGMENTS, age = t * (jet.breakup + jet.period * .36);
      pointAt(jet, age, at);
      velocityAt(jet, age, axis).normalize();
      front.crossVectors(axis, across);
      // Capillary undulations travel with the water. Their relative
      // amplitude grows towards breakup as the speed decreases.
      const phase = (time - age) * (2 * Math.PI / jet.period) + jet.seed;
      const wave = Math.sin(phase) + .42 * Math.sin(phase * .677 + jet.seed);
      const r = radiusAt(jet, age) * (1 + .28 * t * t * wave) * Math.min(1, 14 * (1.01 - t));
      const slope = t * t * .54 * Math.cos(phase);
      for (let i = 0; i < SIDES; i++) {
        const angle = i * (2 * Math.PI / SIDES);
        const c = Math.cos(angle), s = Math.sin(angle);
        const x = c * across.x + s * front.x, y = s * front.y, z = c * across.z + s * front.z;
        const v = (k * RINGS + j) * SIDES + i;
        this.position.setXYZ(v, at.x + r * x, at.y + r * y, at.z + r * z);
        this.normals.setXYZ(v, x + axis.x * slope, y + axis.y * slope, z + axis.z * slope);
      }
    }
  }

  private emit(radius: number, stretch: number): void {
    const width = radius / Math.sqrt(stretch);
    this.scale.set(width, radius * stretch, width);
    this.tilt.setFromUnitVectors(up, this.axis.normalize());
    this.matrix.compose(this.at, this.tilt, this.scale);
    this.drops.setMatrixAt(this.drops.count++, this.matrix);
  }

  update(time: number): void {
    this.drops.count = 0;
    for (const [k, jet] of this.jets.entries()) {
      this.thread(jet, k, time);
      const first = Math.floor((time - jet.flight - .29) / jet.period) - 1;
      const last = Math.ceil((time - jet.breakup) / jet.period) + 1;
      for (let i = first; i <= last; i++) {
        const parcel = packet(jet, i);
        const age = time - parcel.time;
        if (age < jet.breakup - jet.period * .52) continue;
        if (age <= jet.flight) {
          parcelAt(jet, parcel, age, this.at);
          const speed = velocityAt(jet, age, this.axis).length();
          const stretch = 1.1 + .23 * speed + .19 * Math.sin(122 * age + parcel.phase);
          this.emit(parcel.radius, stretch);
        } else {
          const t = age - jet.flight;
          rebound(jet, parcel, t, this.at);
          if (this.at.y <= COURT_WATER) continue;
          rebound(jet, parcel, t + .001, this.axis).sub(this.at);
          this.emit(.39 * parcel.radius, 1.23);
        }
      }
    }
    if (this.drops.count > MAX_DROPS) throw new Error('Too many airborne drops');
    this.drops.instanceMatrix.needsUpdate = true;
    this.position.needsUpdate = true;
    this.normals.needsUpdate = true;
  }
}
