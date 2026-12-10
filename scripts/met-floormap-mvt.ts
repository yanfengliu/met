/**
 * A Mapbox Vector Tile decoder (spec 2.1), enough for The Met's floor map (scripts/met-floormap.ts): layers, their keys and values, and each feature's id,
 * tags, type and geometry, decoded into tile-pixel rings. No dependency: the format is protobuf with five wire types, of which a tile uses three (varint,
 * length-delimited, and the 32- and 64-bit numbers of a value). Pure; it reads bytes and returns data.
 * Bound: it decodes what the spec writes and throws on a wire type it does not know; it does not check winding or that a polygon is valid.
 */

export type TileValue = string | number | boolean;

export interface TileFeature {
  readonly id: number | null;
  /** 1 point, 2 line string, 3 polygon (spec 4.3.4). */
  readonly type: number;
  readonly props: Readonly<Record<string, TileValue>>;
  /** Each move-to starts a ring or line; for a polygon each ring is closed implicitly (its first point is not repeated). Tile pixels, y down. */
  readonly rings: readonly (readonly (readonly [number, number])[])[];
}

export interface TileLayer {
  readonly name: string;
  readonly extent: number;
  readonly features: readonly TileFeature[];
}

interface Field {
  readonly field: number;
  readonly wire: number;
  readonly int: number;
  readonly bytes: Uint8Array;
}

function varint(b: Uint8Array, at: number): [number, number] {
  let value = 0;
  let scale = 1;
  let i = at;
  for (;;) {
    const c = b[i];
    if (c === undefined) throw new Error(`MVT: a varint runs past the end at byte ${String(at)}`);
    i += 1;
    value += (c & 0x7f) * scale;
    scale *= 128;
    if (c < 0x80) return [value, i];
  }
}

function* fields(b: Uint8Array): Generator<Field> {
  let i = 0;
  const none = new Uint8Array(0);
  while (i < b.length) {
    const [key, next] = varint(b, i);
    i = next;
    const field = Math.floor(key / 8);
    const wire = key % 8;
    if (wire === 0) {
      const [v, n] = varint(b, i);
      i = n;
      yield { field, wire, int: v, bytes: none };
    } else if (wire === 2) {
      const [len, n] = varint(b, i);
      yield { field, wire, int: len, bytes: b.subarray(n, n + len) };
      i = n + len;
    } else if (wire === 1 || wire === 5) {
      const len = wire === 1 ? 8 : 4;
      yield { field, wire, int: 0, bytes: b.subarray(i, i + len) };
      i += len;
    } else {
      throw new Error(`MVT: wire type ${String(wire)} at byte ${String(i)} is not one the format uses`);
    }
  }
}

function packed(b: Uint8Array): number[] {
  const out: number[] = [];
  let i = 0;
  while (i < b.length) {
    const [v, n] = varint(b, i);
    out.push(v);
    i = n;
  }
  return out;
}

const zigzag = (n: number): number => (n % 2 === 0 ? n / 2 : -(n + 1) / 2);

function value(b: Uint8Array): TileValue {
  for (const f of fields(b)) {
    const view = new DataView(f.bytes.buffer, f.bytes.byteOffset, f.bytes.byteLength);
    switch (f.field) {
      case 1:
        return new TextDecoder().decode(f.bytes);
      case 2:
        return view.getFloat32(0, true);
      case 3:
        return view.getFloat64(0, true);
      case 4:
      case 5:
        return f.int;
      case 6:
        return zigzag(f.int);
      case 7:
        return f.int !== 0;
      default:
        break;
    }
  }
  throw new Error('MVT: a value carries none of the seven kinds');
}

/** The geometry commands (spec 4.3) as rings of tile pixels. */
export function geometry(commands: readonly number[]): (readonly [number, number])[][] {
  const rings: (readonly [number, number])[][] = [];
  let ring: (readonly [number, number])[] = [];
  let x = 0;
  let y = 0;
  let i = 0;
  const arg = (): number => {
    const v = commands[i];
    if (v === undefined) throw new Error('MVT: a geometry command runs out of parameters');
    i += 1;
    return zigzag(v);
  };
  while (i < commands.length) {
    const c = commands[i] ?? 0;
    i += 1;
    const op = c & 7;
    const count = c >> 3;
    if (op === 1) {
      for (let k = 0; k < count; k++) {
        x += arg();
        y += arg();
        if (ring.length > 0) rings.push(ring);
        ring = [[x, y]];
      }
    } else if (op === 2) {
      for (let k = 0; k < count; k++) {
        x += arg();
        y += arg();
        ring.push([x, y]);
      }
    } else if (op !== 7) {
      throw new Error(`MVT: geometry command ${String(op)} is not move-to, line-to or close-path`);
    }
  }
  if (ring.length > 0) rings.push(ring);
  return rings;
}

/** Every layer of a tile (gzip already removed). */
export function decodeTile(bytes: Uint8Array): TileLayer[] {
  const layers: TileLayer[] = [];
  for (const f of fields(bytes)) {
    if (f.field !== 3) continue;
    let name = '';
    let extent = 4096;
    const keys: string[] = [];
    const values: TileValue[] = [];
    const raw: Uint8Array[] = [];
    for (const l of fields(f.bytes)) {
      if (l.field === 1) name = new TextDecoder().decode(l.bytes);
      else if (l.field === 2) raw.push(l.bytes);
      else if (l.field === 3) keys.push(new TextDecoder().decode(l.bytes));
      else if (l.field === 4) values.push(value(l.bytes));
      else if (l.field === 5) extent = l.int;
    }
    const features = raw.map((fb): TileFeature => {
      let id: number | null = null;
      let type = 0;
      let tags: number[] = [];
      let commands: number[] = [];
      for (const g of fields(fb)) {
        if (g.field === 1) id = g.int;
        else if (g.field === 2) tags = packed(g.bytes);
        else if (g.field === 3) type = g.int;
        else if (g.field === 4) commands = packed(g.bytes);
      }
      const props: Record<string, TileValue> = {};
      for (let t = 0; t + 1 < tags.length; t += 2) {
        const k = keys[tags[t] ?? -1];
        const v = values[tags[t + 1] ?? -1];
        if (k === undefined || v === undefined) throw new Error(`MVT: layer ${name} has a tag past its keys or values`);
        props[k] = v;
      }
      return { id, type, props, rings: geometry(commands) };
    });
    layers.push({ name, extent, features });
  }
  return layers;
}
