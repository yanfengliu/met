/**
 * The papyrus that stands in the reflecting pool (interior-images.md #37): one clump, a tight foot in the water and some forty stems leaning out of it, each with a brush
 * of fine rays, upright on most and hanging on the old ones. Its place, 5.7 m from the photograph's eye, its height of 1.6 m over the water and its spread of two metres are read from
 * that picture by the lines of the coping and the walkway. Every ray is a closed sliver of four or six faces, so the whole clump is one solid mesh. The water (./dendur-pool.ts)
 * mirrors the clump by the same list of stems.
 */
import { BufferGeometry, Float32BufferAttribute, Matrix4, MeshStandardMaterial, Uint32BufferAttribute, Vector3, Vector4 } from 'three';

import type { Kit } from '../../build/types.js';
import { seeded } from '../site/random.js';
import { POOL_FLOOR_Y, POOL_WATER_Y } from './plan.js';
import { memo } from './shapes.js';

const PLACE = { x: 141.3, z: -45.5 } as const;
const STEMS = 42;
/** The rays of a brush, young and old: real ones are finer and twice as many. */
const RAYS = 64;
const HANGING = 34;
const RAY_WIDTH = 0.006;
/** How far out the outermost stem has its foot, how a stem bends outward as it rises (its lean goes with this power of the height), and how thick it is at foot and end. */
const FOOT = 0.24;
const BEND = 1.3;
/** Half the opening of a brush, young and old, in radians. */
const YOUNG = 0.82;
const OLD = 1.8;
const THICK = { foot: 0.019, end: 0.01 } as const;

const leaf = new MeshStandardMaterial({ name: 'rn-dendurPapyrus', color: '#ffffff', vertexColors: true, roughness: 0.62 });
leaf.userData['solid'] = false;
leaf.customProgramCacheKey = () => 'met-dendur-papyrus';
leaf.onBeforeCompile = (shader) => {
  // Read inside the ray even where it covers a corner of a pixel alone: past its edge the colour would run to less than none, and black dots stand round the brushes.
  const inside = 'centroid varying vec4 vColor;';
  shader.vertexShader = shader.vertexShader.replace('#include <color_pars_vertex>', inside);
  shader.fragmentShader = shader.fragmentShader.replace('#include <color_pars_fragment>', inside);
};

/** A stem: the way it leans, how far from the clump's middle its foot stands, how far out and how high it goes, its brush's size and half its opening, and how green it is. */
interface Reed {
  readonly out: Vector3;
  readonly foot: number;
  readonly lean: number;
  readonly high: number;
  readonly size: number;
  readonly spread: number;
  readonly green: number;
}

function reeds(): readonly Reed[] {
  return memo('dendur-reeds', () => {
    const rand = seeded(1984);
    return Array.from({ length: STEMS }, (_, s) => {
      const turn = 2.39996 * s + 0.5 * rand();
      const share = Math.sqrt((s + 0.5) / STEMS);
      const lean = 0.05 + 0.72 * share + 0.16 * rand();
      const high = 1.52 - 0.5 * share ** 2 + 0.2 * (rand() - 0.5) - (rand() < 0.2 ? 0.35 * rand() : 0);
      return { out: new Vector3(Math.cos(turn), 0, Math.sin(turn)), foot: FOOT * share, lean, high, size: 0.27 + 0.1 * rand(), spread: rand() < 0.17 ? OLD : YOUNG, green: 0.8 + 0.45 * rand() };
    });
  });
}

function clump(): BufferGeometry {
  return memo('dendur-papyrus', () => {
    const rand = seeded(1985);
    const position: number[] = [];
    const normal: number[] = [];
    const colour: number[] = [];
    const index: number[] = [];
    const point = (p: Vector3, n: Vector3, tint: readonly [number, number, number]): number => {
      position.push(p.x, p.y, p.z);
      normal.push(n.x, n.y, n.z);
      colour.push(...tint);
      return position.length / 3 - 1;
    };
    /** Three points round `p`, square to `way`, `r` out. */
    const ring = (p: Vector3, way: Vector3, r: number, tint: readonly [number, number, number]): number => {
      const across = new Vector3(0, 0, 1).cross(way);
      if (across.lengthSq() < 1e-4) across.set(1, 0, 0);
      across.normalize();
      const third = new Vector3().crossVectors(way, across).normalize();
      let first = 0;
      for (let k = 0; k < 3; k++) {
        const out = across.clone().multiplyScalar(Math.cos(2.0944 * k)).addScaledVector(third, Math.sin(2.0944 * k));
        const at = point(p.clone().addScaledVector(out, r), out, tint);
        if (k === 0) first = at;
      }
      return first;
    };
    const tube = (a: number, b: number): void => {
      for (let k = 0; k < 3; k++) {
        const n = (k + 1) % 3;
        index.push(a + k, a + n, b + k, a + n, b + n, b + k);
      }
    };
    const down = POOL_FLOOR_Y - POOL_WATER_Y;
    for (const { out, foot: far, lean, high, size, spread, green } of reeds()) {
      const foot = out.clone().multiplyScalar(far).setY(down);
      const stem = [0.052 * green, 0.095 * green, 0.026 * green] as const;
      const at = (t: number): Vector3 => foot.clone().addScaledVector(out, lean * t ** BEND).setY(down + (high - down) * t);
      const way = (t: number): Vector3 => at(Math.min(1, t + 0.05)).sub(at(Math.max(0, t - 0.05))).normalize();
      const rows = [0, 0.2, 0.45, 0.72, 1].map((t) => ring(at(t), way(t), (THICK.foot + (THICK.end - THICK.foot) * t) / 2, stem));
      rows.slice(1).forEach((row, k) => { tube(rows[k] ?? 0, row); });
      const [first, last] = [rows[0] ?? 0, rows[rows.length - 1] ?? 0];
      index.push(first, first + 2, first + 1, last, last + 1, last + 2);
      // The brush: straight rays in a cone about the stem's end; in an old one they stand out all round, arch over and hang (#37).
      const tip = at(1);
      const axis = way(1);
      const side = new Vector3(axis.y, -axis.x, 0).normalize();
      const third = new Vector3().crossVectors(axis, side);
      const old = spread === OLD;
      const rays = old ? HANGING : RAYS;
      for (let r = 0; r < rays; r++) {
        const round = 2.39996 * r + rand();
        const open = spread * Math.sqrt((r + 0.5) / rays) + 0.12 * (rand() - 0.5);
        const heading = axis.clone().multiplyScalar(Math.cos(open)).addScaledVector(side, Math.sin(open) * Math.cos(round)).addScaledVector(third, Math.sin(open) * Math.sin(round));
        const long = size * (0.72 + 0.38 * rand());
        const middle = tip.clone().addScaledVector(heading, 0.5 * long);
        const end = tip.clone().addScaledVector(heading, (old ? 0.92 : 1) * long);
        const fresh = (0.75 + 0.5 * rand()) * (rand() < 0.1 ? 1.5 : 1);
        const inner = [0.042 * fresh, 0.092 * fresh, 0.036 * fresh] as const;
        const outer = [0.105 * fresh, 0.2 * fresh, 0.078 * fresh] as const;
        if (old) {
          end.y -= long * (0.12 + 0.3 * Math.sin(Math.min(Math.abs(open), 1.6)));
          middle.y -= long * 0.03;
          const root = point(tip, heading, inner);
          const waist = ring(middle, end.clone().sub(tip).normalize(), RAY_WIDTH * 0.58, inner);
          const ending = point(end, heading, outer);
          for (let k = 0; k < 3; k++) {
            const n = (k + 1) % 3;
            index.push(root, waist + n, waist + k, waist + k, waist + n, ending);
          }
          continue;
        }
        // Four faces: the foot and the end, and two points beside the middle, a ray's thickness over the line between those.
        const over = new Vector3(0, 1, 0).addScaledVector(heading, -heading.y);
        if (over.lengthSq() < 0.01) over.copy(side).addScaledVector(heading, -side.dot(heading));
        over.normalize();
        const flat = new Vector3().crossVectors(heading, over);
        middle.addScaledVector(over, 0.8 * RAY_WIDTH);
        const root = point(tip, over, inner);
        const [left, right] = [-1, 1].map((k) => point(middle.clone().addScaledVector(flat, k * RAY_WIDTH / 2), over.clone().addScaledVector(flat, 0.6 * k).normalize(), outer)) as [number, number];
        const ending = point(end, over, outer);
        index.push(root, right, left, ending, left, right, root, left, ending, root, ending, right);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colour, 3));
    geometry.setIndex(new Uint32BufferAttribute(index, 1));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  });
}

/** The stems for the water's shader: where each ends, from the clump's middle at the water, and its brush's size, less than none for an old one. */
export const reedTips = (): Vector4[] => reeds().map(({ out, foot, lean, high, size, spread }) => new Vector4(out.x * (foot + lean), high, out.z * (foot + lean), spread === OLD ? -size : size));

/**
 * What the water shows of the clump (#37): how much of the ray that goes up from `p` along `d` it stops, `pitch` being a pixel's width a metre from the eye and `eye` how far
 * off `p` lies. A stem is three straight lengths here, and a brush a fan of rays, as wide as its cone looks from there.
 */
export const reedsMirrored = /* glsl */ `
  uniform vec4 reedTips[${String(STEMS)}];
  uniform int reedCount;
  const vec3 REED_FOOT = vec3(${PLACE.x.toFixed(3)}, ${POOL_WATER_Y.toFixed(3)}, ${PLACE.z.toFixed(3)});
  float reedLine(float off, float wide, float pitch) {
    return clamp((min(.5 * wide, off + .5 * pitch) - max(-.5 * wide, off - .5 * pitch)) / pitch, 0., 1.);
  }
  float reedsBefore(vec3 p, vec3 d, float pitch, float eye) {
    vec3 o = p - REED_FOOT;
    float run = length(d.xz), reach = 1.35 / run;
    float nearest = -dot(o.xz, d.xz) / (run * run);
    vec2 off = o.xz + d.xz * nearest;
    if (nearest < -reach || dot(off, off) > 1.8 || d.y * (nearest - reach) > 1.95) return 0.;
    vec3 side = normalize(cross(d, vec3(0., 1., 0.))), up = cross(side, d);
    float open = 1.;
    for (int k = 0; k < reedCount; k++) {
      vec4 tip = reedTips[k];
      vec3 foot = vec3(normalize(tip.xz) * ${FOOT.toFixed(3)} * sqrt((float(k) + .5) / float(reedCount)), ${(POOL_FLOOR_Y - POOL_WATER_Y).toFixed(3)}).xzy;
      vec3 from = foot - o, a = cross(from, d);
      for (int j = 1; j < 4; j++) {
        float t = float(j) / 3., bent = pow(t, ${BEND.toFixed(2)});
        vec3 to = mix(foot, tip.xyz, vec3(bent, t, bent)) - o, b = cross(to, d), e = b - a;
        float u = clamp(-dot(a, e) / max(dot(e, e), 1e-9), 0., 1.);
        float far = dot(mix(from, to, u), d);
        if (far > 0.) open *= 1. - reedLine(length(a + e * u), mix(${THICK.foot.toFixed(4)}, ${THICK.end.toFixed(4)}, t), pitch * (eye + far));
        from = to;
        a = b;
      }
      float far = dot(from, d);
      vec2 q = vec2(dot(from, side), dot(from, up));
      float r = length(q), size = abs(tip.w);
      if (far > 0. && r < 1.1 * size) {
        vec3 axis = normalize(vec3(tip.xz - foot.xz, 0.).xzy * ${BEND.toFixed(2)} + vec3(0., tip.y - foot.y, 0.));
        // The least a ray that shows in this direction must lean toward the eye or from it, to lie in the cone.
        float across = -dot(q / max(r, 1e-4), vec2(dot(axis, side), dot(axis, up))), deep = abs(dot(axis, d)), most = length(vec2(across, deep));
        float least = tip.w < 0. ? -1. : ${Math.cos(YOUNG).toFixed(3)};
        if (most > least) {
          float bow = max(0., atan(deep, across) - acos(clamp(least / most, -1., 1.)));
          // Rays every six degrees, of uneven length, each as wide as the two or three that lie over one another.
          float turn = atan(q.x, q.y) * 60. / 6.2832 + .37 * float(k), ray = floor(turn);
          float tall = size * cos(min(bow, 1.5)) * (.72 + .38 * fract(sin(mod(ray, 60.) * 12.9898 + float(k) * 78.233) * 43758.5453));
          if (r < tall) open *= 1. - reedLine(abs(turn - ray - .5) * r * 6.2832 / 60., .012, pitch * (eye + far));
        }
      }
    }
    return 1. - open;
  }
`;

export function addPapyrus(kit: Kit): void {
  kit.add(clump(), leaf, new Matrix4().makeTranslation(PLACE.x, POOL_WATER_Y, PLACE.z));
}
