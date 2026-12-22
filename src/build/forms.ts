/**
 * Detailed forms as data (docs/design/spec.md, Page: Detail layer): what a form's builder returns and what the page draws. It imports no three.js, so
 * the form worker (src/viewer/detail-worker.ts) loads nothing else, and a Node test builds the very bytes a worker builds.
 * - A form is a pure function of its record (./types.ts `FormRecord`): the registry (./form-kinds.ts) names each kind's builder, and `buildForm` runs
 *   it and checks what it returns. Equal records build the same bytes on the page's thread, in a worker and under Node (`digest`).
 * - A builder returns one geometry in metres, in the frame of its object's cheap piece at full size (where the piece's geometry has its origin and
 *   axes), which the layer places by the turn and move of the piece's matrix (./detail.ts `placeOf`) and never stretches: positions, unit normals, a
 *   colour on each vertex (the square roots of its linear values, in bytes, which the layer's material squares, so dark colours keep fine steps), a
 *   finish on each vertex (roughness and metalness, in bytes) and its triangles by an index.
 * - `buildForm` adds a third finish byte, the form's reach toward the sun (its box's diagonal over SUNWARD_SPAN metres, at most 1): the layer's material
 *   looks the sun's shadow up that far sunward of the surface, past the object's own cheap form, which stays the shadow caster.
 * - A record's key (`formKey`) is its JSON with every object's keys in order: equal records have one key, so one form is built and kept for them.
 * - The worker's whole work is `formJob`: one record in, the form or its builder's failure out, the form's buffers handed back without a copy; and
 *   once, as the page starts, `tileJob`: the patterned kinds' tile drawn (./form-kinds.ts `PATTERN_TILE`), its bytes handed back so.
 * - A patterned kind (its builder's `patterned`) also returns a pattern, four floats a vertex, which the layer's patterned material draws: etched
 *   bands with their ornament, gilt, mail and flutes (src/viewer/detail-pattern.ts). Every other kind returns none, so the page knows from the
 *   registry alone, when it loads, whether it needs that material and its tile.
 */
import type { FormRecord, FormValue } from './types.js';

/** Optional fine carving on the front of a relief. RGBA bytes in the work's
 * local frame, including the light lost in a cut, the lowest row first. */
export interface ReliefField {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
}

/** A builder's output, before `buildForm` checks it (see the header). */
export interface FormShape {
  readonly relief?: ReliefField;
  readonly position: Float32Array;
  readonly normal: Float32Array;
  /** Three bytes a vertex: the square roots of its linear red, green and blue, times 255. */
  readonly colour: Uint8Array;
  /** Two bytes a vertex: roughness and metalness, times 255. */
  readonly finish: Uint8Array;
  readonly index: Uint16Array | Uint32Array;
  /**
   * A patterned kind's only, four floats a vertex: where it lies along its band (in band widths), across it (0 to 1, plus twice the ornament's block of
   * the tile), how far it is etched (0 to 1) and its tone (0 etched steel, 1 gilt, 2 mail, 3 gilt figures strewn between the bands, 4 or more fluted:
   * 4 plus the flute coordinate).
   */
  readonly pattern?: Float32Array;
}

/** A form's builder; `patterned` when every form it builds has a pattern (see the header). */
export type FormBuilder = ((record: FormRecord) => FormShape) & { readonly patterned?: true };
export type FormRegistry = Readonly<Record<string, FormBuilder>>;

/** A built form as the layer draws it: its builder's arrays, checked, the finish's third byte added, and its triangles and bounds. */
export interface FormData {
  readonly relief?: ReliefField;
  readonly position: Float32Array;
  readonly normal: Float32Array;
  readonly colour: Uint8Array;
  /** Three bytes a vertex: roughness, metalness and the form's reach toward the sun. */
  readonly finish: Uint8Array;
  readonly index: Uint16Array | Uint32Array;
  /** A patterned kind's pattern, as its builder returned it. */
  readonly pattern?: Float32Array;
  readonly triangles: number;
  /** Its box in its own frame, metres. */
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
}

/** The most characters a record's key holds: a record names a form's parameters, never data the form could be read from. */
export const RECORD_LIMIT = 4096;
/** Metres of a form's box diagonal that the full sunward byte (255) stands for. */
export const SUNWARD_SPAN = 8;
/** How far a normal's length may be from 1. */
const UNIT = 0.01;
/** How deep a record may nest. */
const DEPTH = 8;

const isList = (value: unknown): value is readonly unknown[] => Array.isArray(value);
const isPlain = (value: object): boolean => {
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/** What is wrong with `value` as a part of a record, at `path`, or null. */
function valueProblem(value: unknown, path: string, depth: number): string | null {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? null : `${path} is ${String(value)}, not a finite number`;
  if (depth >= DEPTH) return `${path} nests deeper than ${String(DEPTH)}`;
  if (isList(value)) {
    for (const [i, item] of value.entries()) {
      const problem = valueProblem(item, `${path}[${String(i)}]`, depth + 1);
      if (problem !== null) return problem;
    }
    return null;
  }
  if (typeof value === 'object' && isPlain(value)) {
    for (const [key, item] of Object.entries(value)) {
      const problem = valueProblem(item, `${path}.${key}`, depth + 1);
      if (problem !== null) return problem;
    }
    return null;
  }
  return `${path} is ${typeof value === 'object' ? 'an object that is not plain data' : `of type ${typeof value}`}`;
}

/** `value` as JSON with every object's keys in order. */
function canonical(value: FormValue): string {
  if (isList(value)) return `[${value.map((item) => canonical(item)).join(',')}]`;
  if (typeof value === 'object' && value !== null) {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key] ?? null)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** A record's key: its JSON with every object's keys in order, so equal records have one key (see the header). */
export function formKey(record: FormRecord): string {
  return canonical(record);
}

/** What keeps `record` from being a form's record, worded to follow "piece n", or null when it is one. */
export function recordProblem(record: unknown): string | null {
  if (typeof record !== 'object' || record === null || isList(record)) return 'has no record for its detailed form; give { kind, ...parameters }';
  const kind = (record as { kind?: unknown }).kind;
  if (typeof kind !== 'string' || kind.length === 0) return 'has a record with no kind; name its builder in src/build/form-kinds.ts';
  const problem = valueProblem(record, 'the record', 0);
  if (problem !== null) return `has a record that is not plain data: ${problem}`;
  const length = formKey(record as FormRecord).length;
  if (length > RECORD_LIMIT) return `has a record of ${String(length)} characters, over ${String(RECORD_LIMIT)}: a record names a form's parameters, not its data`;
  return null;
}

/** `array`, or a copy of it when it does not own its whole buffer or shares one with an array before it, so every buffer can be handed over once. */
function owned<T extends Float32Array | Uint8Array | Uint16Array | Uint32Array>(array: T, seen: Set<ArrayBufferLike>): T {
  const whole = array.byteOffset === 0 && array.byteLength === array.buffer.byteLength && array.buffer instanceof ArrayBuffer;
  const own = whole && !seen.has(array.buffer) ? array : (array.slice() as T);
  seen.add(own.buffer);
  return own;
}

/** How many items `value` holds, for a message, when it is a typed array: a builder's output is read before its types are trusted. */
const lengthOf = (value: unknown): string => (ArrayBuffer.isView(value) && !(value instanceof DataView) ? String((value as unknown as ArrayLike<number>).length) : 'no');

/** The builder's `shape` of kind `kind` checked and made a form, or a throw naming the kind and what is wrong; `patterned` as its builder declares. */
function checkedForm(kind: string, shape: FormShape, patterned: boolean): FormData {
  function fail(what: string): never {
    throw new Error(`The builder of detailed forms "${kind}" ${what} (src/build/forms.ts, FormShape).`);
  }
  const { position, normal, colour, finish, index } = shape;
  if (!(position instanceof Float32Array) || position.length === 0 || position.length % 3 !== 0) fail('returned no positions, three floats a vertex');
  const count = position.length / 3;
  if (!(normal instanceof Float32Array) || normal.length !== position.length) fail(`returned ${lengthOf(normal)} normal floats for ${String(count)} vertices, three a vertex`);
  if (!(colour instanceof Uint8Array) || colour.length !== count * 3) fail(`returned ${lengthOf(colour)} colour bytes for ${String(count)} vertices, three a vertex`);
  if (!(finish instanceof Uint8Array) || finish.length !== count * 2) fail(`returned ${lengthOf(finish)} finish bytes for ${String(count)} vertices, two a vertex`);
  if (!(index instanceof Uint16Array || index instanceof Uint32Array) || index.length === 0 || index.length % 3 !== 0) fail('returned no triangles, three indices each');
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let v = 0; v < count; v += 1) {
    const length = Math.hypot(normal[v * 3] ?? NaN, normal[v * 3 + 1] ?? NaN, normal[v * 3 + 2] ?? NaN);
    if (!(Math.abs(length - 1) <= UNIT)) fail(`gave vertex ${String(v)} a normal of length ${String(length)}, not a unit one`);
    for (let k = 0; k < 3; k += 1) {
      const p = position[v * 3 + k] ?? NaN;
      if (!Number.isFinite(p)) fail(`gave vertex ${String(v)} a position that is not finite`);
      min[k] = Math.min(min[k] ?? p, p);
      max[k] = Math.max(max[k] ?? p, p);
    }
  }
  const far = index.findIndex((i) => i >= count);
  if (far !== -1) fail(`indexed vertex ${String(index[far])} of ${String(count)}`);
  const pattern: unknown = shape.pattern;
  if (patterned && pattern === undefined) fail('is declared patterned but returned no pattern');
  if (!patterned && pattern !== undefined) fail('returned a pattern, but its builder is not declared patterned (FormBuilder.patterned)');
  if (pattern !== undefined) {
    if (!(pattern instanceof Float32Array) || pattern.length !== count * 4) fail(`returned ${lengthOf(pattern)} pattern floats for ${String(count)} vertices, four a vertex`);
    const bad = pattern.findIndex((value) => !Number.isFinite(value));
    if (bad !== -1) fail(`gave vertex ${String(Math.floor(bad / 4))} a pattern value that is not finite`);
  }
  const sunward = Math.round(Math.min(1, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / SUNWARD_SPAN) * 255);
  const three = new Uint8Array(count * 3);
  for (let v = 0; v < count; v += 1) {
    three[v * 3] = finish[v * 2] ?? 0;
    three[v * 3 + 1] = finish[v * 2 + 1] ?? 0;
    three[v * 3 + 2] = sunward;
  }
  const seen = new Set<ArrayBufferLike>([three.buffer]);
  const relief = shape.relief;
  if (relief) {
    const { width, height, rgba } = relief;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 ||
        !(rgba instanceof Uint8Array) || rgba.length !== 4 * width * height || patterned) fail('returned an invalid relief field');
  }
  return {
    position: owned(position, seen),
    normal: owned(normal, seen),
    colour: owned(colour, seen),
    finish: three,
    index: owned(index, seen),
    ...(shape.pattern === undefined ? {} : { pattern: owned(shape.pattern, seen) }),
    ...(relief ? { relief: { ...relief, rgba: owned(relief.rgba, seen) } } : {}),
    triangles: index.length / 3,
    min,
    max,
  };
}

/** The form `record` builds, by its kind's builder in `registry`, checked; a kind the registry does not hold, or a builder's bad output, throws. */
export function buildForm(record: FormRecord, registry: FormRegistry): FormData {
  const builder = Object.hasOwn(registry, record.kind) ? registry[record.kind] : undefined;
  if (builder === undefined) throw new Error(`No builder of detailed forms is registered for kind "${record.kind}" (src/build/form-kinds.ts).`);
  return checkedForm(record.kind, builder(record), builder.patterned === true);
}

/** The arrays `digest` reads, in order. The optional surface field follows the shape. */
const arraysOf = (form: FormData): readonly ArrayBufferView[] => [
  form.position, form.normal, form.colour, form.finish, form.index,
  ...(form.pattern === undefined ? [] : [form.pattern]), ...(form.relief ? [form.relief.rgba] : []),
];

/** A 32-bit FNV-1a digest over every byte of the form, its arrays in a fixed order: equal for equal forms, whatever thread built them. */
export function digest(form: FormData): string {
  let h = 0x811c9dc5;
  for (const view of arraysOf(form)) {
    const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    for (const byte of bytes) h = Math.imul(h ^ byte, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** The bytes the form holds, all its arrays together. */
export function formBytes(form: FormData): number {
  return arraysOf(form).reduce((sum, view) => sum + view.byteLength, 0);
}

/** A record for the worker to build, numbered by the page. */
export interface FormJob {
  readonly job: number;
  readonly record: FormRecord;
}

/** The worker's answer: the form and the milliseconds its build took there, or why its builder failed. */
export type FormReply = { readonly job: number; readonly form: FormData; readonly ms: number } | { readonly job: number; readonly error: string };

/** The worker's work for one job (src/viewer/detail-worker.ts), and a test's: the form `job`'s record builds by `registry`, or the failure. */
export function formJob(job: FormJob, registry: FormRegistry): FormReply {
  const start = performance.now();
  try {
    const form = buildForm(job.record, registry);
    return { job: job.job, form, ms: performance.now() - start };
  } catch (error) {
    return { job: job.job, error: error instanceof Error ? error.message : String(error) };
  }
}

/** The patterned kinds' tile for the worker to draw (./form-kinds.ts `PATTERN_TILE`), numbered by the page as a form's job is. */
export interface TileJob {
  readonly job: number;
  readonly tile: true;
}

/** The worker's answer to the tile's job: the tile's bytes and the milliseconds their drawing took there, or why it failed. */
export type TileReply = { readonly job: number; readonly tile: Uint8Array; readonly ms: number } | { readonly job: number; readonly error: string };

/** The worker's work for the tile's job (src/viewer/detail-worker.ts), and a test's: the bytes `draw` gives, or its failure. */
export function tileJob(job: TileJob, draw: () => Uint8Array): TileReply {
  const start = performance.now();
  try {
    const tile = draw();
    return { job: job.job, tile, ms: performance.now() - start };
  } catch (error) {
    return { job: job.job, error: error instanceof Error ? error.message : String(error) };
  }
}

/** The buffers of a reply, handed to the other thread without a copy: its form's, or its tile's; none for a failure. */
export function transferables(reply: FormReply | TileReply): ArrayBuffer[] {
  if ('form' in reply) return arraysOf(reply.form).map((view) => view.buffer as ArrayBuffer);
  return 'tile' in reply ? [reply.tile.buffer as ArrayBuffer] : [];
}
