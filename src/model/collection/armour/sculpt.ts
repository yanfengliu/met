/**
 * Sculpt: one figure's triangles as they are built, each vertex remembering its role (steel, gilt, cloth and so on) and a shade (the occlusion a
 * plate's own lighting cannot give: under a lame's lip, inside a slit), and each named part (helmet, breastplate, left pauldron) remembering its vertices.
 * `finish` gives the one mesh an armour is drawn from, as arrays: positions, normals, its colour (linear RGB: the role's colour times the shade), its
 * finish (roughness, metalness) and its pattern (the etched bands, mail and flutes the detail layer's patterned material draws), with the parts' bounds
 * and the triangle counts by role and by part as data.
 * Patches carry their own smooth normals across the whole patch, so a patch painted in several roles (an etched band down a plate) shades as one surface.
 */
import { bands, motifShifts } from './band.js';
import { MeshBuilder, tubeInto } from './mesh.js';
import { ETCHED, FAR_BAND, FIELD_PERIOD, FIRST_KINDS, KIND, SCALE_RUN } from './roles.js';
import type { Ornament, Palette } from './roles.js';
import { fieldMetric, gridShading } from './patch-grid.js';
import { storedNormal, storedPattern } from './stored.js';
import { Box, Vector3, linearOfHex } from './vec.js';
import type { Matrix4 } from './vec.js';

export { ETCHED, etched } from './roles.js';
export type { Finish, Ornament, Palette } from './roles.js';

export type { BandWidths, Built, Level, PatchOptions } from './built.js';
import { bandSummary } from './built.js';
import type { Built, Level, PatchOptions } from './built.js';

export class Sculpt {
  private readonly b = new MeshBuilder();
  private readonly roles: string[] = [];
  private readonly roleOf: number[] = [];
  private readonly shades: number[] = [];
  private readonly etch: number[] = [];
  private readonly flute: number[] = [];
  /** An etched vertex's place along its band (in band widths) and across it (0 to 1, or 2 to 3 for the narrow bands' ornament). */
  private readonly along: number[] = [];
  private readonly across: number[] = [];
  /** Every etched corner and its band's width in metres: what the check reads to find a band too wide or too narrow. */
  readonly bandWidths: [number, number][] = [];
  private readonly ranges = new Map<string, [number, number][]>();
  /** The vertices of a plate's smooth surface, its grid refined to show no facet (./loft.ts `plate`): what the turn between faces is held on. */
  private readonly smoothed: boolean[] = [];
  /** A merged finished mesh's own colour and finish, by vertex: r, g, b (linear), roughness, metalness. */
  private readonly fixed: (readonly number[] | undefined)[] = [];
  /** A far vertex's share of its far band's tone, and that band's role (`meanBands`). */
  private readonly cover: number[] = [];
  private readonly coverRole: number[] = [];
  private current = 0;
  /** Which form it builds (`Level`). */
  readonly level: Level;
  /** A coarse form, the mid or the far: coarser plates (./grid.ts), its edges without their rolls, and no rivets nor straps. */
  readonly far: boolean;
  /** How far a plate's chord may bow off its surface in the near form, if not the kit's own (./loft.ts). */
  sag: number | undefined = undefined;
  /** The far form draws a plate's etched bands as their mean tone on its coarse grid, with no lines of their own (./grid.ts `meanBands`). */
  meanBands = false;

  constructor(role = 'steel', level: Level = 'near') {
    this.current = this.roleIndex(role);
    this.level = level;
    this.far = level !== 'near';
  }

  get vertexCount(): number {
    return this.b.vertexCount;
  }

  get triangleCount(): number {
    return this.b.triangleCount;
  }

  /** Marks the vertices added since `from` (a `vertexCount` mark) as a plate's smooth surface. */
  smoothFrom(from: number): void {
    for (let k = from; k < this.b.vertexCount; k++) this.smoothed[k] = true;
  }

  private roleIndex(name: string): number {
    const found = this.roles.indexOf(name);
    if (found >= 0) return found;
    this.roles.push(name);
    return this.roles.length - 1;
  }

  /** Marks every vertex added since `from` with a role and a shade. */
  private fill(from: number, role: number, shade: number): void {
    for (let k = from; k < this.b.vertexCount; k++) {
      this.roleOf[k] = role;
      this.shades[k] = shade;
      this.etch[k] = 0;
    }
  }

  /** Runs `build` with `role` as the current role. */
  as(role: string, build: () => void): this {
    const before = this.current;
    this.current = this.roleIndex(role);
    build();
    this.current = before;
    return this;
  }

  /** Runs `build` and records the vertices it adds as part `name` (a name may be used several times). */
  part(name: string, build: () => void): this {
    const from = this.b.vertexCount;
    build();
    const list = this.ranges.get(name) ?? [];
    list.push([from, this.b.vertexCount]);
    this.ranges.set(name, list);
    return this;
  }

  /** A grid of points `rows[j][i]` as one smooth surface; its front is the side ∂i × ∂j points to. */
  patch(rows: readonly (readonly Vector3[])[], o: PatchOptions = {}): void {
    const nv = rows.length;
    const nu = rows[0]?.length ?? 0;
    if (nv < 2 || nu < 2) return;
    const wrap = o.wrap === true;
    const flip = o.flip === true;
    const cells = wrap ? nu : nu - 1;
    const at = (i: number, j: number): Vector3 => {
      const p = rows[j]?.[((i % nu) + nu) % nu];
      if (p === undefined) throw new Error(`Sculpt.patch: row ${String(j)} has no point ${String(i)}; every row needs ${String(nu)} points.`);
      return p;
    };
    const key = (i: number, j: number): number => j * nu + (((i % nu) + nu) % nu);
    const { diagonal, normal } = gridShading(at, key, nu, nv, cells, flip);
    // Each cell's role (−1 for a hole), and for an etched cell its band's name (as a number, −1 for a plain cell) and ornament.
    const cellRole = new Int32Array((nv - 1) * cells).fill(-1);
    const cellBand = new Int32Array((nv - 1) * cells).fill(-1);
    const cellOrnament: string[] = [];
    const names = new Map<string, number>();
    let anyEtched = false;
    for (let j = 0; j < nv - 1; j++) {
      for (let i = 0; i < cells; i++) {
        const named = o.role?.(i, j);
        if (named === null) continue;
        const worked = named !== undefined && (named === ETCHED || named.startsWith(`${ETCHED}:`));
        cellRole[j * cells + i] = named === undefined || worked ? this.current : this.roleIndex(named);
        if (worked && this.level === 'far') {
          const [, , ornament = 'run'] = named.split(':');
          cellRole[j * cells + i] = this.roleIndex(`${this.roles[this.current] ?? 'steel'}~${ornament}`);
        }
        if (worked && this.level !== 'far') {
          const [, name = ETCHED, ornament = 'run'] = named.split(':');
          let n = names.get(name);
          if (n === undefined) {
            n = names.size;
            names.set(name, n);
          }
          cellBand[j * cells + i] = n;
          cellOrnament[j * cells + i] = ornament;
          anyEtched = true;
        }
      }
    }
    // The etched cells' bands: each corner's place along and across its band. A band's corners are its own vertices, apart from the plain
    // cells' beside it (the same place and normal), so that the band's edge is the cells' edge.
    const banded = anyEtched ? bands(at, cells, nv - 1, wrap, (i, j) => cellBand[j * cells + (((i % cells) + cells) % cells)] ?? -1, (i, j) => cellOrnament[j * cells + i] === 'roundel') : [];
    // A band carrying a motif is centred on it, and stands upright (./band.ts `motifShifts`).
    const motifShift = motifShifts(banded, cellOrnament, (column, row) => at(column, row).y);
    // A closed patch with flutes keeps its closing column apart, so that the flute coordinate can run on round the seam unbroken (the flute
    // function is asked for column `nu` there); its normal is still the shared one.
    const seamed = wrap && o.flute !== undefined && this.level !== 'far';
    const plainIds = new Map<number, number>();
    const bandIds = new Map<string, number>();
    // The field is drawn at a fixed scale on the plate's own surface (./roles.ts FIELD_PERIOD): each grid point's distance along its row from the
    // middle column and up its column from the first row, in metres, divided by the period: the material picks each period's motif by where it lies.
    let metric: Float64Array | undefined;
    const metricOf = (): Float64Array => (metric ??= fieldMetric(at, nu, nv));
    const ownPlaces = (ornament: string, i: number, j: number): (readonly [number, number])[] | undefined => {
      const corners = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ] as const;
      if (ornament === 'field') {
        const m = metricOf();
        const period = o.period ?? FIELD_PERIOD;
        return corners.map(([ci, cj]) => [(m[(cj * (nu + 1) + ci) * 2] ?? 0) / period, (m[(cj * (nu + 1) + ci) * 2 + 1] ?? 0) / period] as const);
      }
      if (o.place === undefined) return undefined;
      const places = corners.map(([ci, cj]) => o.place?.(ci, cj, i, j));
      return places.every((q) => q !== undefined) ? places : undefined;
    };
    // `etched` 0 on plain plate, in a band 1 for the first kinds and 1 + the ornament's kind for the later ones (./roles.ts FIRST_KINDS): the
    // pattern's third value, which the material reads the kind from.
    const make = (role: number, column: number, j: number, etched: number, along: number, across: number): number => {
      const p = at(column, j);
      const k = key(column, j);
      const [nx, ny, nz] = normal(k);
      const id = this.b.vertex(p.x, p.y, p.z, nx, ny, nz);
      const wrapped = ((column % nu) + nu) % nu;
      this.roleOf[id] = role;
      this.shades[id] = o.shade?.(wrapped, j) ?? 1;
      this.etch[id] = etched;
      const cover = role === this.current ? o.cover?.(wrapped, j) : undefined;
      if (cover !== undefined) [this.cover[id], this.coverRole[id]] = [cover[0], this.roleIndex(`${this.roles[role] ?? 'steel'}~${cover[1]}`)];
      if (etched > 0) {
        this.along[id] = along;
        this.across[id] = across;
      }
      const fluted = this.level === 'far' ? undefined : o.flute?.(seamed && column === nu ? nu : wrapped, j);
      if (fluted !== undefined) this.flute[id] = Math.max(0, fluted);
      return id;
    };
    const plainVertex = (role: number, i: number, j: number): number => {
      const seam = seamed && i === nu;
      const id = role * (nu + 1) * nv + j * (nu + 1) + (seam ? nu : ((i % nu) + nu) % nu);
      const known = plainIds.get(id);
      if (known !== undefined) return known;
      const made = make(role, seam ? nu : i, j, 0, 0, 0);
      plainIds.set(id, made);
      return made;
    };
    const same = (p: Vector3, q: Vector3): boolean => p.distanceToSquared(q) < 1e-18;
    for (let j = 0; j < nv - 1; j++) {
      for (let i = 0; i < cells; i++) {
        const role = cellRole[j * cells + i] ?? -1;
        if (role < 0) continue;
        const ps = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        const cell = banded[j * cells + i];
        let ids: number[];
        if (cell !== undefined) {
          // The running ornament of a narrow band (under 11 mm) is the interlace.
          const ornament = cellOrnament[j * cells + i] ?? 'run';
          const k = ornament === 'run' ? (cell.width < 0.011 ? KIND.narrow : KIND.run) : KIND[ornament as Ornament];
          const kind = k < FIRST_KINDS ? 1 : 1 + k;
          const row = k < FIRST_KINDS ? 2 * k : 0;
          const motif = motifShift.get(cell.band);
          const own = ownPlaces(ornament, i, j);
          if (own !== undefined) {
            ids = cell.corners.map((c, n) => {
              const [along, across] = own[n] ?? [0, 0];
              const made = make(role, c.column, c.row, kind, along, row + across);
              this.bandWidths.push([made, cell.width]);
              return made;
            });
          } else ids = cell.corners.map((c) => {
            const name = `${String(role)}:${String(cell.band)}:${String(c.column)}:${String(c.row)}`;
            const known = bandIds.get(name);
            if (known !== undefined) return known;
            // A row of scales runs both ways from its band's middle, a tongue every SCALE_RUN band widths, their round ends toward the
            // middle (or toward the ends, by `scaleSense`).
            const scales = ornament === 'scales' && motif !== undefined;
            const along = scales ? ((o.scaleSense ?? 1) * Math.abs(c.along - motif.middle)) / SCALE_RUN : motif === undefined ? c.along : (motif.flipAlong ? 2 * motif.middle - c.along : c.along) + motif.shift;
            const across = !scales && motif?.flipAcross === true ? 1 - c.across : c.across;
            const made = make(role, c.column, c.row, kind, along, row + across);
            bandIds.set(name, made);
            this.bandWidths.push([made, cell.width]);
            return made;
          });
        } else {
          ids = [plainVertex(role, i, j), plainVertex(role, i + 1, j), plainVertex(role, i + 1, j + 1), plainVertex(role, i, j + 1)];
        }
        const order = diagonal[j * cells + i] === true ? [0, 1, 3, 1, 2, 3] : [0, 1, 2, 0, 2, 3];
        for (let t = 0; t < order.length; t += 3) {
          const [x = 0, y = 0, z = 0] = [order[t], order[t + 1], order[t + 2]];
          const [px, py, pz] = [ps[x], ps[y], ps[z]];
          // A collapsed row (a cap's centre, a dome's top) leaves triangles without area: they are left out.
          if (px === undefined || py === undefined || pz === undefined || same(px, py) || same(py, pz) || same(pz, px)) continue;
          if (flip) this.b.triangle(ids[x] ?? 0, ids[z] ?? 0, ids[y] ?? 0);
          else this.b.triangle(ids[x] ?? 0, ids[y] ?? 0, ids[z] ?? 0);
        }
      }
    }
  }

  /** A small pyramid with smooth sides standing on a surface: a rivet's head of radius `r` at `p`, its axis along `n`. */
  pyramid(p: Vector3, n: Vector3, r: number, height = r * 0.7, sides = 4): void {
    if (this.far) return;
    const axis = n.clone().normalize();
    const u = new Vector3().crossVectors(Math.abs(axis.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0), axis).normalize();
    const v = new Vector3().crossVectors(axis, u);
    const ring = Array.from({ length: sides }, (_, k) => {
      const a = (2 * Math.PI * k) / sides;
      return p.clone().addScaledVector(u, r * Math.cos(a)).addScaledVector(v, r * Math.sin(a));
    });
    const top = p.clone().addScaledVector(axis, height);
    this.patch([ring, ring.map(() => top)], { wrap: true });
  }

  /** A flat convex polygon, counter-clockwise seen from its front. */
  polygon(points: readonly Vector3[], shade = 1): void {
    const from = this.b.vertexCount;
    this.b.polygon(points);
    this.fill(from, this.current, shade);
  }

  /** A fan from `centre` to a closed ring, smooth: a cap over an opening. The front is the side the ring runs counter-clockwise on, unless `flip`. */
  cap(centre: Vector3, ring: readonly Vector3[], flip = false, shade = 1): void {
    const rows = [[...ring], ring.map(() => centre)];
    this.patch(rows, { wrap: true, flip, shade: () => shade });
  }

  /** A strip between two polylines of any lengths, flat faced; its front is the side from which `a` runs left to right above `b`. */
  strip(a: readonly Vector3[], b: readonly Vector3[], shade = 1): void {
    let i = 0;
    let j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      const pa = a[i];
      const pb = b[j];
      if (pa === undefined || pb === undefined) return;
      const stepA = j >= b.length - 1 || (i < a.length - 1 && (i + 1) / (a.length - 1) <= (j + 1) / (b.length - 1));
      if (stepA) {
        const next = a[i + 1];
        if (next !== undefined) this.polygon([pa, pb, next], shade);
        i++;
      } else {
        const next = b[j + 1];
        if (next !== undefined) this.polygon([pa, pb, next], shade);
        j++;
      }
    }
  }

  /** A tapered tube along a polyline, capped flat at both ends. */
  tube(path: readonly Vector3[], radii: readonly number[], sides: number, shade = 1): void {
    const from = this.b.vertexCount;
    tubeInto(this.b, path, radii, sides);
    this.fill(from, this.current, shade);
  }

  /** A small dome standing on a surface: a rivet head or a stud of radius `r` at `p`, its axis along `n`. */
  stud(p: Vector3, n: Vector3, r: number, height = r * 0.6, sides = 5): void {
    const axis = n.clone().normalize();
    const u = new Vector3().crossVectors(Math.abs(axis.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0), axis).normalize();
    const v = new Vector3().crossVectors(axis, u);
    const ring = Array.from({ length: sides }, (_, k) => {
      const a = (2 * Math.PI * k) / sides;
      return p.clone().addScaledVector(u, r * Math.cos(a)).addScaledVector(v, r * Math.sin(a));
    });
    const mid = ring.map((q) => q.clone().lerp(p, 0.4).addScaledVector(axis, height * 0.8));
    const top = p.clone().addScaledVector(axis, height);
    this.patch([ring, mid, ring.map(() => top)], { wrap: true });
  }

  /** Another geometry's triangles, optionally transformed. */
  append(geometry: MeshBuilder, matrix?: Matrix4, shade = 1): void {
    const from = this.b.vertexCount;
    this.b.append(geometry, matrix);
    this.fill(from, this.current, shade);
  }

  /** Transforms the vertices added since `from` (a `vertexCount` mark). */
  transform(from: number, matrix: Matrix4): void {
    this.b.transform(from, matrix);
  }

  /** Moves the vertices from `from` up to `to` (`vertexCount` marks) by `move`, which rewrites each one's position and unit normal in place. */
  deform(from: number, to: number, move: (position: Vector3, normal: Vector3) => void): void {
    this.b.deform(from, to, move);
  }

  /**
   * Adds a finished mesh as it is, its vertices in `role` for the counts but drawn in their own linear `colour` and their `finish` (roughness and
   * metalness), plain (no etching, tone 0); `ranges` names its parts (vertex ranges), each under `prefix`. The horse's body comes in this way.
   */
  mergeFinished(
    body: { readonly mesh: { readonly position: Float32Array; readonly normal: Float32Array; readonly index: ArrayLike<number> }; readonly colour: Float32Array; readonly finish: Float32Array },
    role: string,
    ranges: Readonly<Record<string, readonly (readonly [number, number])[]>>,
    prefix: string,
  ): void {
    const from = this.b.vertexCount;
    const { position, normal, index } = body.mesh;
    const r = this.roleIndex(role);
    for (let k = 0; k < position.length / 3; k++) {
      this.b.vertex(position[k * 3] ?? 0, position[k * 3 + 1] ?? 0, position[k * 3 + 2] ?? 0, normal[k * 3] ?? 0, normal[k * 3 + 1] ?? 1, normal[k * 3 + 2] ?? 0);
      this.roleOf[from + k] = r;
      this.shades[from + k] = 1;
      this.etch[from + k] = 0;
      this.fixed[from + k] = [body.colour[k * 3] ?? 0, body.colour[k * 3 + 1] ?? 0, body.colour[k * 3 + 2] ?? 0, body.finish[k * 2] ?? 1, body.finish[k * 2 + 1] ?? 0];
    }
    for (let t = 0; t + 2 < index.length; t += 3) this.b.triangle(from + (index[t] ?? 0), from + (index[t + 1] ?? 0), from + (index[t + 2] ?? 0));
    for (const [name, list] of Object.entries(ranges)) {
      const mine = this.ranges.get(`${prefix}${name}`) ?? [];
      for (const [a, b] of list) mine.push([a + from, b + from]);
      this.ranges.set(`${prefix}${name}`, mine);
    }
  }

  /** Adds everything `other` holds, optionally transformed: its roles, shades and parts with it. */
  merge(other: Sculpt, matrix?: Matrix4): void {
    const from = this.b.vertexCount;
    this.b.append(other.b, matrix);
    for (let k = 0; k < other.b.vertexCount; k++) {
      this.roleOf[from + k] = this.roleIndex(other.roles[other.roleOf[k] ?? 0] ?? 'steel');
      this.shades[from + k] = other.shades[k] ?? 1;
      this.etch[from + k] = other.etch[k] ?? 0;
      const along = other.along[k];
      if (along !== undefined) {
        this.along[from + k] = along;
        this.across[from + k] = other.across[k] ?? 0;
      }
      const fluted = other.flute[k];
      if (fluted !== undefined) this.flute[from + k] = fluted;
      if (other.smoothed[k] === true) this.smoothed[from + k] = true;
      const own = other.fixed[k];
      if (own !== undefined) this.fixed[from + k] = own;
      const cover = other.cover[k];
      if (cover !== undefined) [this.cover[from + k], this.coverRole[from + k]] = [cover, this.roleIndex(other.roles[other.coverRole[k] ?? 0] ?? 'steel')];
    }
    for (const [id, w] of other.bandWidths) this.bandWidths.push([id + from, w]);
    for (const [name, list] of other.ranges) {
      const mine = this.ranges.get(name) ?? [];
      for (const [a, b] of list) mine.push([a + from, b + from]);
      this.ranges.set(name, mine);
    }
  }

  /** The one mesh of the figure, coloured and finished by `palette`, with its pattern, its parts' bounds and its triangle counts. */
  finish(palette: Palette): Built {
    const mesh = this.b.build();
    for (let i = 0; i < mesh.normal.length; i++) mesh.normal[i] = storedNormal(mesh.normal[i] ?? 0);
    const count = mesh.position.length / 3;
    const colour = new Float32Array(count * 3);
    const finish = new Float32Array(count * 2);
    // The pattern: an etched vertex's place along its band, in band widths, and across it (0 to 1, plus twice its ornament's block); how far it is
    // etched (1 in an etched cell, falling to 0 across the plain cell beside it); and its tone: 0 steel etching, 1 gilt etching, 2 mail, 3 gilt
    // etching with gilt figures strewn between the bands, and from 4 up a fluted plate, 4 + its flute coordinate.
    const pattern = new Float32Array(count * 4);
    const table = this.roles.map((full) => {
      const [name = full, ornament] = full.split('~');
      const f = palette[name];
      if (f === undefined) throw new Error(`Sculpt.finish: the palette has no role "${name}"; it has ${Object.keys(palette).join(', ')}.`);
      const [r, g, b] = linearOfHex(f.colour);
      if (ornament !== undefined) {
        // A far band: the ornament under a pixel, drawn as its mean (./roles.ts FAR_BAND). Gilt is gold on darker gold.
        if (f.etched === 'gilt' || f.etched === 'strewn') return { r: 0.41, g: 0.24, b: 0.049, roughness: 0.4, metalness: 0.9, tone: 0 };
        const mean = FAR_BAND[ornament] ?? FAR_BAND.run;
        return { r: r * mean.tone, g: g * mean.tone, b: b * mean.tone, roughness: Math.min(1, f.roughness + (ornament === 'field' ? 0.45 : 0.3) * mean.ground), metalness: f.metalness, tone: 0 };
      }
      return { r, g, b, roughness: f.roughness, metalness: f.metalness, tone: f.etched === 'gilt' ? 1 : f.etched === 'mail' ? 2 : f.etched === 'coarse mail' ? 2.3 : f.etched === 'strewn' ? 3 : 0 };
    });
    for (let k = 0; k < count; k++) {
      const f = table[this.roleOf[k] ?? 0];
      const shade = this.shades[k] ?? 1;
      if (f === undefined) continue;
      colour[k * 3] = f.r * shade;
      colour[k * 3 + 1] = f.g * shade;
      colour[k * 3 + 2] = f.b * shade;
      finish[k * 2] = f.roughness;
      finish[k * 2 + 1] = f.metalness;
      const fluted = this.flute[k];
      pattern[k * 4] = storedPattern(this.along[k] ?? 0);
      pattern[k * 4 + 1] = storedPattern(this.across[k] ?? 0);
      pattern[k * 4 + 2] = this.etch[k] ?? 0;
      pattern[k * 4 + 3] = fluted === undefined ? f.tone : 4 + fluted;
      const cover = this.cover[k] ?? 0;
      const band = cover > 0 ? table[this.coverRole[k] ?? 0] : undefined;
      if (band !== undefined) {
        const mix = (a: number, b: number): number => a + (b - a) * cover;
        colour.set([mix(f.r, band.r) * shade, mix(f.g, band.g) * shade, mix(f.b, band.b) * shade], k * 3);
        finish.set([mix(f.roughness, band.roughness), mix(f.metalness, band.metalness)], k * 2);
      }
      const own = this.fixed[k];
      if (own !== undefined) {
        colour.set([own[0] ?? 0, own[1] ?? 0, own[2] ?? 0], k * 3);
        finish.set([own[3] ?? 1, own[4] ?? 0], k * 2);
        pattern[k * 4 + 3] = 0;
      }
    }
    const parts: Record<string, { min: [number, number, number]; max: [number, number, number] }> = {};
    const box = new Box();
    const p = new Vector3();
    for (const [name, list] of this.ranges) {
      box.makeEmpty();
      for (const [from, to] of list) for (let k = from; k < to; k++) box.expandByPoint(this.b.positionOf(k, p));
      if (!box.isEmpty()) parts[name] = { min: [box.min.x, box.min.y, box.min.z], max: [box.max.x, box.max.y, box.max.z] };
    }
    const triangles: Record<string, number> = {};
    for (let t = 0; t < this.b.indexCount; t += 3) {
      const name = this.roles[this.roleOf[this.b.indexAt(t)] ?? 0] ?? '?';
      triangles[name] = (triangles[name] ?? 0) + 1;
    }
    const owner = new Int32Array(count).fill(-1);
    // The parts that hold any vertex: a part some armour leaves empty (a tilt's reinforce on an armour for the field) is no part of it.
    const names = [...this.ranges].filter(([, list]) => list.some(([from, to]) => to > from)).map(([name]) => name);
    names.forEach((name, n) => {
      for (const [from, to] of this.ranges.get(name) ?? []) owner.fill(n, from, to);
    });
    const partTriangles: Record<string, number> = {};
    for (let t = 0; t < this.b.indexCount; t += 3) {
      const name = names[owner[this.b.indexAt(t)] ?? -1] ?? 'other';
      partTriangles[name] = (partTriangles[name] ?? 0) + 1;
    }
    const byPart = new Map<string, number[]>();
    for (const [id, w] of this.bandWidths) {
      const name = names[owner[id] ?? -1] ?? 'other';
      const list = byPart.get(name) ?? [];
      list.push(w);
      byPart.set(name, list);
    }
    const bandWidths = { ...bandSummary(this.bandWidths.map(([, w]) => w)), parts: Object.fromEntries([...byPart].map(([name, list]) => [name, bandSummary(list)])) };
    const smooth = Uint8Array.from({ length: count }, (_, k) => (this.smoothed[k] === true ? 1 : 0));
    return { mesh, colour, finish, pattern, parts, triangles, partTriangles, total: mesh.index.length / 3, partOf: owner, partNames: names, smooth, bandWidths };
  }
}
