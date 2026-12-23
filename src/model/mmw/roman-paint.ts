/**
 * The stone, plaster and painted metal of the Roman court in one material, so that a whole storey of it is one mesh: each part carries its own colour in the
 * vertices, and in `uv` what it is made of (`Work`) with, for a column, the height up its shaft. Colours are linear reflectances of the real surfaces.
 */
import { BufferAttribute, BufferGeometry, Color, Matrix3, Matrix4, MeshStandardMaterial } from 'three';

import { exhibitLamp } from '../collection/exhibit-light.js';
import { surfaced } from '../finishes.js';
import { MeshBuilder } from '../lib/index.js';
import { asksInside, heldInside } from './jaharis-light.js';
import { COLUMN_LINE, LOWER_TOP_Y, grown } from './roman-plan.js';

/** What a part is made of: how rough it is and what grain it has. */
export const WORK = { plaster: 0, limestone: 1, shaft: 2, metal: 3, slate: 4, polished: 5, marble: 6, block: 7, paving: 8 } as const;
export type Work = keyof typeof WORK;

/** The court's colours, as sRGB. The stones and the walls by eye from P6, #25 and #26 beside each other; what they are to one another matters more than each. */
export const TONE = {
  limestone: '#c9bfac',
  upperWall: '#ded3bf',
  upperStone: '#d8cdb8',
  wall: '#ae9d84',
  case: '#c0b298',
  ceiling: '#a79e90',
  shadowGap: '#171513',
  white: '#dcdad4',
  bronze: '#4a3b2c',
  blind: '#b9b3a6',
  roofMetal: '#7f8890',
  slate: '#4b4c4e',
  blackStone: '#25262a',
  blackWood: '#1d1916',
  marble: '#d6cbb8',
  taupe: '#ad9f8b',
  ceilingWhite: '#dcd5c8',
  paving: '#847e75',
  skirting: '#7d766b',
} as const;

/** Heights of the joints between a lower shaft's drums, from the plinth's foot. Measured on the near columns of photograph #113. */
const DRUM = 1.52;

/** A box's faces: the side each looks to, its normal, and its corners counter-clockwise from outside, as places in the box's six ends (low x y z, high x y z). */
const FACES: readonly { readonly side: string; readonly normal: readonly number[]; readonly corners: readonly number[] }[] = [
  { side: '+x', normal: [1, 0, 0], corners: [3, 1, 5, 3, 1, 2, 3, 4, 2, 3, 4, 5] },
  { side: '-x', normal: [-1, 0, 0], corners: [0, 1, 2, 0, 1, 5, 0, 4, 5, 0, 4, 2] },
  { side: '+y', normal: [0, 1, 0], corners: [0, 4, 5, 3, 4, 5, 3, 4, 2, 0, 4, 2] },
  { side: '-y', normal: [0, -1, 0], corners: [0, 1, 2, 3, 1, 2, 3, 1, 5, 0, 1, 5] },
  { side: '+z', normal: [0, 0, 1], corners: [0, 1, 5, 3, 1, 5, 3, 4, 5, 0, 4, 5] },
  { side: '-z', normal: [0, 0, -1], corners: [3, 1, 2, 0, 1, 2, 0, 4, 2, 3, 4, 2] },
];

const linear = new Map<string, Color>();
function colourOf(name: string): Color {
  const known = linear.get(name) ?? new Color(name);
  linear.set(name, known);
  return known;
}

/** A geometry's arrays, filled from the front. */
class Arrays {
  private readonly position: Float32Array;
  private readonly normal: Float32Array;
  private readonly colours: Float32Array;
  private readonly uv: Float32Array;
  private readonly index: Uint16Array | Uint32Array;
  private points = 0;
  private corners = 0;

  constructor(points: number, corners: number) {
    [this.position, this.normal, this.colours] = [new Float32Array(points * 3), new Float32Array(points * 3), new Float32Array(points * 3)];
    this.uv = new Float32Array(points * 2);
    this.index = new (points > 65535 ? Uint32Array : Uint16Array)(corners);
  }

  /** Another geometry's triangles at a place. */
  copy(geometry: BufferGeometry, place: Matrix4): void {
    const [from, normals, index] = [geometry.getAttribute('position').array, geometry.getAttribute('normal').array, geometry.getIndex()];
    if (place === HERE) {
      this.position.set(from, this.points * 3);
      this.normal.set(normals, this.points * 3);
    } else {
      if (place.determinant() < 0) throw new Error('Painted: a mirrored place would turn a part inside out.');
      this.moved(from, place.elements);
      this.turned(normals, new Matrix3().getNormalMatrix(place).elements);
    }
    const [count, first, at, to] = [cornersOf(geometry), this.points, this.corners, this.index];
    const corners = index?.array;
    for (let i = 0; i < count; i += 1) to[at + i] = first + (corners === undefined ? i : corners[i] ?? 0);
    this.points += from.length / 3;
    this.corners += count;
  }

  private moved(from: ArrayLike<number>, m: readonly number[]): void {
    const at = this.points * 3;
    for (let i = 0; i < from.length; i += 3) {
      const x = from[i] ?? 0;
      const y = from[i + 1] ?? 0;
      const z = from[i + 2] ?? 0;
      for (let k = 0; k < 3; k += 1) this.position[at + i + k] = (m[k] ?? 0) * x + (m[k + 4] ?? 0) * y + (m[k + 8] ?? 0) * z + (m[k + 12] ?? 0);
    }
  }

  private turned(from: ArrayLike<number>, m: readonly number[]): void {
    const at = this.points * 3;
    // The place may scale its part, one amount for the whole of it.
    const size = Math.hypot(m[0] ?? 0, m[1] ?? 0, m[2] ?? 0);
    for (let i = 0; i < from.length; i += 3) {
      const x = (from[i] ?? 0) / size;
      const y = (from[i + 1] ?? 0) / size;
      const z = (from[i + 2] ?? 0) / size;
      for (let k = 0; k < 3; k += 1) this.normal[at + i + k] = (m[k] ?? 0) * x + (m[k + 3] ?? 0) * y + (m[k + 6] ?? 0) * z;
    }
  }

  /** One face of a box. */
  face(ends: readonly number[], { normal, corners }: (typeof FACES)[number]): void {
    const at = this.points * 3;
    for (let k = 0; k < 12; k += 1) {
      this.position[at + k] = ends[corners[k] ?? 0] ?? 0;
      this.normal[at + k] = normal[k % 3] ?? 0;
    }
    for (const k of QUAD) this.index[this.corners++] = this.points + k;
    this.points += 4;
  }

  /** Colours what was written since the last call, up to the point `to`. */
  paint(from: number, colour: Color, work: number, to = this.points): number {
    for (let v = from; v < to; v += 1) {
      this.colours[v * 3] = colour.r;
      this.colours[v * 3 + 1] = colour.g;
      this.colours[v * 3 + 2] = colour.b;
      this.uv[v * 2] = work;
      this.uv[v * 2 + 1] = this.position[v * 3 + 1] ?? 0;
    }
    return to;
  }

  geometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.position, 3));
    geometry.setAttribute('normal', new BufferAttribute(this.normal, 3));
    geometry.setAttribute('color', new BufferAttribute(this.colours, 3));
    geometry.setAttribute('uv', new BufferAttribute(this.uv, 2));
    geometry.setIndex(new BufferAttribute(this.index, 1));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

const QUAD = [0, 1, 2, 0, 2, 3] as const;
const HERE = new Matrix4();
const pointsOf = (geometry: BufferGeometry): number => geometry.getAttribute('position').count;
const cornersOf = (geometry: BufferGeometry): number => geometry.getIndex()?.count ?? pointsOf(geometry);

interface Part {
  readonly colour: Color;
  readonly work: number;
}

/**
 * A geometry put together of parts, each with a colour and a kind of work out of `works`, which its material's shader tells apart. Its boxes, some thousands to a
 * storey, and the finished parts that come again and again are kept until the end and written straight into the arrays: a quarter of the time the builder takes.
 */
export class Painted<W extends string = Work> {
  readonly b = new MeshBuilder();
  private readonly runs: (Part & { readonly to: number })[] = [];
  private readonly copies: (Part & { readonly geometry: BufferGeometry; readonly place: Matrix4 })[] = [];
  private readonly boxes: (Part & { readonly ends: readonly number[]; readonly sides: typeof FACES })[] = [];

  constructor(private readonly works: Readonly<Partial<Record<string, number>>> = WORK) {}

  private part(colour: string, work: W): Part {
    return { colour: colourOf(colour), work: this.works[work] ?? 0 };
  }

  /** Colours everything added to the builder since the last call. */
  as(colour: string, work: W): this {
    this.runs.push({ ...this.part(colour, work), to: this.b.vertexCount });
    return this;
  }

  /** A box between two corners, any two; `skip` leaves out hidden faces by the side they look to. */
  box(colour: string, work: W, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, skip: readonly string[] = []): this {
    if (x0 === x1 || y0 === y1 || z0 === z1) return this;
    this.boxes.push({
      ...this.part(colour, work),
      ends: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)],
      sides: skip.length === 0 ? FACES : FACES.filter(({ side }) => !skip.includes(side)),
    });
    return this;
  }

  /** A finished geometry at a place. */
  add(colour: string, work: W, geometry: BufferGeometry, place = HERE): this {
    this.copies.push({ ...this.part(colour, work), geometry, place });
    return this;
  }

  build(): BufferGeometry {
    const faces = this.boxes.reduce((sum, { sides }) => sum + sides.length, 0);
    const [points, corners] = [pointsOf, cornersOf].map((of) => this.copies.reduce((sum, { geometry }) => sum + of(geometry), 0));
    const arrays = new Arrays(this.b.vertexCount + (points ?? 0) + 4 * faces, 3 * this.b.triangleCount + (corners ?? 0) + 6 * faces);
    let painted = 0;
    if (this.b.vertexCount > 0) arrays.copy(this.b.build(), HERE);
    for (const { to, colour, work } of this.runs) painted = arrays.paint(painted, colour, work, to);
    if (painted !== this.b.vertexCount) throw new Error(`Painted: ${String(this.b.vertexCount - painted)} vertices have no colour; call as() after adding a part.`);
    for (const { geometry, place, colour, work } of this.copies) {
      arrays.copy(geometry, place);
      painted = arrays.paint(painted, colour, work);
    }
    for (const { ends, sides, colour, work } of this.boxes) {
      for (const side of sides) arrays.face(ends, side);
      painted = arrays.paint(painted, colour, work);
    }
    return arrays.geometry();
  }
}

/** A finished column in one colour, its shaft marked for the drums' joints. */
export function paintedColumn(column: BufferGeometry, colour: string): BufferGeometry {
  return new Painted().add(colour, 'shaft', column).build();
}

/** Honed slate: a slow drift of tone and fine pale flecks, which show within a few steps (#114, #120). */
const flecked = /* glsl */ `{
      vec4 salt = texture(finishGrain, uv * 3.7 + .21);
      diffuseColor.rgb *= 1. + .16 * cloud + .14 * (salt.r - .5);
      diffuseColor.rgb += .11 * (1. - smoothstep(.0015, .009, pitch)) * smoothstep(.72, .9, salt.b);
    }`;

const painted = /* glsl */ `
  #include <alphamap_fragment>
  {
    int work = int(vWork.x + .5);
    if (work == 1 || work == 2) {
      // Shelly limestone: fine dark pits and a slow drift of tone along the bed.
      vec4 shell = texture(finishGrain, uv * 2.3 + .37);
      float near = 1. - smoothstep(.004, .02, pitch);
      diffuseColor.rgb *= 1. + .09 * cloud + .1 * fleck - near * .3 * smoothstep(.62, .8, shell.b);
      if (work == 2) {
        // A drum's bed joint: a hair line, darker where the arrises meet it.
        float d = abs(fract((vWork.y - .35) / ${DRUM.toFixed(2)} + .5) - .5) * ${DRUM.toFixed(2)};
        float w = max(fwidth(vWork.y), 1e-4);
        diffuseColor.rgb *= 1. - .2 * min(1., .006 / w) * (1. - smoothstep(.002, .002 + w, d));
      }
    } else if (work == 3) polish = -.35;
    else if (work == 4) {
      diffuseColor.rgb *= 1. + .5 * smoothstep(.7, .86, texture(finishGrain, uv * 3.1).b) + .16 * cloud;
      polish = -.42;
    } else if (work == 5) {
      diffuseColor.rgb *= 1. + .5 * cloud;
      polish = -.7;
    } else if (work == 6) {
      diffuseColor.rgb *= 1. + vec3(.16, .2, .26) * cloud + .1 * fleck;
      polish = -.3;
    } else if (work == 7) {
      ${flecked}
      polish = -.42;
    }
    else if (work == 8 && vBuildingNormal.y > .9) {
      // Honed flags in a plain grid, as gallery 153's (../collection/paving.ts).
      vec2 flag = vBuildingPosition.xz / vec2(1.187, 1.235) + vec2(.312, .71);
      vec2 span = fwidth(vBuildingPosition.xz);
      float tint = stoneSeed(floor(flag)) - .5;
      vec4 bed = texture(finishGrain, vBuildingPosition.xz * mat2(.594, .28, -.27, .627) + tint * 2.715);
      diffuseColor.rgb *= (1. + .13 * tint + .14 * (bed.r - .5) + .09 * cloud) * (1. - .6 * joint(flag, vec2(1.187, 1.235), span, .0019));
      polish = -.46;
    }
  }`;

/**
 * The track spotlights that hang round the court light each marble and its block from several sides. The traced field is too coarse for one beam, so, as the
 * catalogued works do (../collection/exhibit-light.ts), marble and blocks take a lamp of their own: high, on whichever side a face looks to.
 */
export const spotlit = /* glsl */ `{
  vec3 side = inverseTransformDirection(geometryNormal, viewMatrix);
  ${exhibitLamp('normalize(mat3(viewMatrix) * vec3(.8 * side.x, .6, .8 * side.z))', 'vec3(1.55, 1.46, 1.32) * (1. - .4 * abs(side.y))')}
}`;

/**
 * Where the upper storey asks for the traced light: a step inside the well. The probes stand 1.5 m apart, and the nearest one to the soffit over a wall column can
 * stand in the dark behind the wall, which left patches of shade there. The beams over the court's end openings reach as high, but stand outside the well.
 */
const inside = grown(COLUMN_LINE, -1).map((v) => v.toFixed(3));
const well = grown(COLUMN_LINE, 1.2).map((v) => v.toFixed(3));
const upperAsks = /* glsl */ `
  vec3 insideGallery(vec3 p) {
    bvec4 past = bvec4(lessThan(p.xz, vec2(${well.slice(0, 2).join(', ')})), greaterThan(p.xz, vec2(${well.slice(2).join(', ')})));
    if (p.y < ${(LOWER_TOP_Y + 0.05).toFixed(3)} || any(past)) return p;
    return vec3(clamp(p.xz, vec2(${inside.slice(0, 2).join(', ')}), vec2(${inside.slice(2).join(', ')})), p.y).xzy;
  }
`;

/** One material for the court's section, by a vertex's colour and `Work`. */
export const romanSurface = ((): MeshStandardMaterial => {
  const material = surfaced(new MeshStandardMaterial({ name: 'romanCourtSurface', color: new Color('#ffffff'), roughness: 0.86, vertexColors: true }), 'plaster');
  const finish = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => 'met-roman-surface';
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.vertexShader = `varying vec2 vWork;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWork = uv;')}`;
    shader.fragmentShader = asksInside(`varying vec2 vWork;\n${shader.fragmentShader.replace('#include <alphamap_fragment>', painted)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nif (vWork.x > 5.5) ${spotlit}`)}`, upperAsks);
    heldInside(shader);
  };
  return material;
})();

/** The blocks the marbles stand on: honed blue-grey slate, each cut from one piece (interior-images.md #P6, #114). */
export const romanSlate = ((): MeshStandardMaterial => {
  const material = surfaced(new MeshStandardMaterial({ name: 'romanCourtSlate', color: new Color(TONE.slate), roughness: 0.46 }), 'plaster');
  const finish = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => 'met-roman-slate';
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>\n${flecked}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${spotlit}`);
  };
  return material;
})();
