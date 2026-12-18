/**
 * The catalogue's measurement rules (docs/research/collection.md, Measurements), split from scripts/met-catalogue-rules.ts, which re-exports them: which
 * element of a record measures the object, its dimensions text, the estimates by kind, and the size without a height (work unit 34). No run-time import,
 * so Node loads it as it is.
 */
import type { ArtKind, Pick, Size, SizeSource } from '../src/model/collection/types.js';

/** A frame's depth when the record gives none: canvas or panel on its stretcher (metres). */
export const FRAME_DEPTH = 0.05;

/** The fields of an object record the script reads. */
export interface MetRecord {
  readonly objectID: number;
  readonly accessionNumber: string;
  readonly title: string;
  readonly artistDisplayName: string;
  readonly culture: string;
  readonly objectDate: string;
  readonly medium: string;
  readonly objectName: string;
  readonly classification: string;
  readonly department: string;
  readonly GalleryNumber: string;
  readonly creditLine: string;
  readonly objectURL: string;
  readonly isPublicDomain: boolean;
  readonly primaryImageSmall: string;
  readonly dimensions: string;
  readonly measurements: readonly MetMeasurement[] | null;
  readonly metadataDate: string;
}

export interface MetMeasurement {
  readonly elementName: string;
  readonly elementDescription: string | null;
  readonly elementMeasurements: Readonly<Record<string, number>>;
}

// --- Measurements -----------------------------------------------------------------------------------------------------------------------

type Axis = 'h' | 'w' | 'd';
type Partial3 = Partial<Record<Axis, number>>;

/** An element that measures the object without its frame, base or mount ("without base", "Overall (without frame)"). */
const PROPER = /\bwithout (?:a |its )?(?:frame|base|pedestal|mount|stand|plinth)\b/i;
/** An element that measures something other than the object itself: a frame, pedestal, base, mount, stand, case, foot or display. */
const NOT_THE_OBJECT = /\b(?:frame|framed|pedestal|base|mount|stand|case|foot|plinth|display)\b/i;
/** An element the record marks as replaced ("historic dimensions, superceded"): never used, for the object or for any axis. */
const SUPERSEDED = /\bsupersed|\bsuperced|\bhistoric dimensions?\b/i;
/** An element whose measurement the record marks as checked ("Overall (confirmed)"): preferred to one that is not. */
const CONFIRMED = /\bconfirmed\b/i;
const SPATIAL = ['Height', 'Width', 'Depth', 'Length', 'Diameter'] as const;

const cmToM = (cm: number): number => Math.round(cm * 10) / 1000;
const label = (e: MetMeasurement): string => `${e.elementName}${e.elementDescription === null ? '' : ` (${e.elementDescription})`}`;
const spatial = (e: MetMeasurement): boolean => SPATIAL.some((k) => Number.isFinite(e.elementMeasurements[k]));

/** Height, width and depth of one element: Width else Diameter across, Depth else Length else Diameter front to back. */
function axesOf(e: MetMeasurement): Partial3 {
  const m = e.elementMeasurements;
  const out: Partial3 = {};
  const put = (axis: Axis, cm: number | undefined): void => {
    if (cm !== undefined && Number.isFinite(cm) && out[axis] === undefined) out[axis] = cmToM(cm);
  };
  for (const [axis, key] of [['h', 'Height'], ['w', 'Width'], ['w', 'Diameter'], ['d', 'Depth'], ['d', 'Length'], ['d', 'Diameter']] as const) put(axis, m[key]);
  return out;
}

/**
 * The element that measures the object (docs/research/collection.md, Measurements). Of the elements with a spatial measurement, those the record marks
 * as superseded are left out, and so are those that name a frame, pedestal, base, mount, stand, case, foot or display, unless they measure the object
 * without one ("without base"). Of those left, the first that holds of: 'Overall' with no description; one marked confirmed; one without its frame
 * or base; 'Overall' with a description; one whose description says overall; the first. Axes it lacks are taken from the others left, in order
 * (records that give height and width as separate 'Other' elements), so a superseded element never fills one.
 */
export function objectElement(measurements: readonly MetMeasurement[] | null): { readonly element: string; readonly axes: Partial3 } | null {
  const candidates = (measurements ?? []).filter((e) => spatial(e) && !SUPERSEDED.test(label(e)) && (PROPER.test(label(e)) || !NOT_THE_OBJECT.test(label(e))));
  const chosen =
    candidates.find((e) => e.elementName === 'Overall' && e.elementDescription === null) ??
    candidates.find((e) => CONFIRMED.test(e.elementDescription ?? '')) ??
    candidates.find((e) => PROPER.test(label(e))) ??
    candidates.find((e) => e.elementName === 'Overall') ??
    candidates.find((e) => /overall/i.test(e.elementDescription ?? '')) ??
    candidates[0];
  if (chosen === undefined) return null;
  const axes = axesOf(chosen);
  for (const other of candidates) {
    if (other === chosen) continue;
    const more = axesOf(other);
    for (const axis of ['h', 'w', 'd'] as const) if (axes[axis] === undefined && more[axis] !== undefined) axes[axis] = more[axis];
  }
  return { element: label(chosen), axes };
}

/** An element whose name matches `pattern` and gives all three axes (a pedestal), or height and width (a frame). */
function namedElement(measurements: readonly MetMeasurement[] | null, pattern: RegExp): Partial3 | null {
  const e = (measurements ?? []).find((m) => pattern.test(label(m)) && !PROPER.test(label(m)) && !SUPERSEDED.test(label(m)) && spatial(m));
  return e === undefined ? null : axesOf(e);
}

const DIMENSION_LABEL = /^\s*(?:as mounted,?\s*)?(H|W|D|L|Diam)\.\s*(?:as mounted\s*)?[^;()]*?\((\d+(?:\.\d+)?)\s*cm\)/i;
const WEIGHT_LABEL = /^\s*(?:as mounted,?\s*)?Wt\./i;

/**
 * Height, width and depth from a record's dimensions text, for records whose measurements give no height: the leading run of segments (split on ';')
 * that each start with H., W., D., L., Diam. or Wt., each value read from its '(… cm)'; it stops at the first other segment, where a record goes on
 * to measure its parts ('helmet (a); H. …').
 */
export function dimensionsFromText(text: string): Partial3 {
  const out: Partial3 = {};
  for (const segment of text.split(';')) {
    if (WEIGHT_LABEL.test(segment)) continue;
    const match = DIMENSION_LABEL.exec(segment);
    if (match === null) break;
    const cm = Number(match[2]);
    const key = (match[1] ?? '').toLowerCase();
    const axes: readonly Axis[] = key === 'h' ? ['h'] : key === 'w' ? ['w'] : key === 'diam' ? ['w', 'd'] : ['d'];
    for (const axis of axes) if (out[axis] === undefined) out[axis] = cmToM(cm);
  }
  return out;
}

/**
 * The size of an object its record measures without a height, where no rule above finds one (work unit 34): a coffin, sarcophagus or mummy measured
 * length, width and depth lies along its length, so its length is shown across, its width front to back and its depth is its height; a round object
 * measured by its diameter alone (a shield, a plate, a medallion) stands on edge, its diameter its height and width, its depth the record's or 5% of
 * it. From the measurements first, then the dimensions text ("L. 197.3 × W. 63 × D. 57 cm", "Diam. 24 5/8 in. (62.53 cm)"). Null when neither fits.
 */
export function noHeightAxes(record: MetRecord): { readonly axes: Required<Partial3>; readonly from: SizeSource; readonly element: string } | null {
  const elements = (record.measurements ?? []).filter((e) => spatial(e) && !SUPERSEDED.test(label(e)) && (PROPER.test(label(e)) || !NOT_THE_OBJECT.test(label(e))));
  for (const e of elements) {
    const m = e.elementMeasurements;
    const [l, w, d, diam] = [m['Length'], m['Width'], m['Depth'], m['Diameter']];
    if (Number.isFinite(m['Height'])) return null;
    if (l !== undefined && w !== undefined && d !== undefined) return { axes: { h: cmToM(d), w: cmToM(l), d: cmToM(w) }, from: 'measurements', element: `${label(e)}, lying: its depth as its height` };
    if (diam !== undefined && l === undefined && w === undefined) return { axes: { h: cmToM(diam), w: cmToM(diam), d: cmToM(d ?? diam * 0.05) }, from: 'measurements', element: `${label(e)}, on edge: its diameter as its height` };
  }
  const text = record.dimensions;
  const lying = /\bL\.\s*(\d+(?:\.\d+)?)\s*(?:cm\s*)?×\s*W\.\s*(\d+(?:\.\d+)?)\s*(?:cm\s*)?×\s*D\.\s*(\d+(?:\.\d+)?)\s*cm\b/.exec(text);
  if (lying) return { axes: { h: cmToM(Number(lying[3])), w: cmToM(Number(lying[1])), d: cmToM(Number(lying[2])) }, from: 'dimensions', element: 'dimensions text, lying: its depth as its height' };
  const round = /^\s*Diam\.[^;()]*?\((\d+(?:\.\d+)?)\s*cm\)/.exec(text);
  if (round && !/\b[HWL]\.\s/.test(text)) {
    const depth = /\bD\.[^;()]*?\((\d+(?:\.\d+)?)\s*cm\)/.exec(text);
    const diam = Number(round[1]);
    return { axes: { h: cmToM(diam), w: cmToM(diam), d: cmToM(depth ? Number(depth[1]) : diam * 0.05) }, from: 'dimensions', element: 'dimensions text, on edge: its diameter as its height' };
  }
  return null;
}

/** Width and depth of a kind where the record gives only its height (and perhaps one of them): an estimate, marked so. */
function estimate(kind: ArtKind, axis: 'w' | 'd', h: number, w: number | undefined, d: number | undefined): number {
  const r = (x: number): number => Math.round(x * 1000) / 1000;
  if (axis === 'w') {
    if (kind === 'figure' && d !== undefined && d > h) return r(0.3 * d);
    const ratio: Record<ArtKind, number> = { figure: 0.38, bust: 0.75, vessel: 0.62, slab: 0.8, frame: 0.8, plinth: 0.7 };
    return r(ratio[kind] * h);
  }
  if (kind === 'frame') return FRAME_DEPTH;
  if (kind === 'vessel' && w !== undefined) return w;
  if (kind === 'slab') return r(0.12 * h);
  const ratio: Record<ArtKind, number> = { figure: 0.3, bust: 0.55, vessel: 0.62, slab: 0.12, frame: 0, plinth: 0.7 };
  return r(ratio[kind] * h);
}

export interface SizeResult {
  readonly size: Size;
  readonly sizeFrom: { readonly h: SizeSource; readonly w: SizeSource; readonly d: SizeSource };
  readonly element: string;
  readonly pedestal?: Size;
  readonly framed?: { readonly h: number; readonly w: number };
}

/** Smallest and largest dimension a placeholder may take, in metres. */
const MIN_M = 0.005;
const MAX_M = 25;

/**
 * The object's size by the rules of docs/research/collection.md (Measurements); throws, naming the object, when no height can be found or a value is
 * implausible. A fit-out piece has no kind (`null`) and takes no estimate by one: an axis its record does not measure must come from its pick.
 */
export function sizeOf(record: MetRecord, kind: ArtKind | null, pick: Pick): SizeResult {
  const from = objectElement(record.measurements);
  const axes: Partial3 = { ...(from?.axes ?? {}) };
  const sources: Partial<Record<Axis, SizeSource>> = {};
  for (const axis of ['h', 'w', 'd'] as const) if (axes[axis] !== undefined) sources[axis] = 'measurements';
  let element = from?.element ?? 'none';
  if (axes.h === undefined) {
    // The text fills only the axes the measurements lack, and each axis keeps the mark of where it came from.
    const text = dimensionsFromText(record.dimensions);
    if (text.h !== undefined) {
      for (const axis of ['h', 'w', 'd'] as const) {
        const value = text[axis];
        if (axes[axis] !== undefined || value === undefined) continue;
        axes[axis] = value;
        sources[axis] = 'dimensions';
      }
      element = from === null ? 'dimensions text' : `${from.element}, dimensions text`;
    }
  }
  for (const axis of ['h', 'w', 'd'] as const) {
    const value = pick.size?.[axis];
    if (value !== undefined) {
      axes[axis] = value;
      sources[axis] = 'pick';
    }
  }
  // An element none of whose axes the size keeps is not where the size came from: a record of parts measured apart, every axis its pick's, names none.
  if (!(['h', 'w', 'd'] as const).some((axis) => sources[axis] === 'measurements' || sources[axis] === 'dimensions')) element = 'none';
  if (axes.h === undefined) {
    const flat = noHeightAxes(record);
    if (flat !== null) {
      for (const axis of ['h', 'w', 'd'] as const) {
        if (pick.size?.[axis] !== undefined) continue;
        axes[axis] = flat.axes[axis];
        sources[axis] = flat.from;
      }
      element = flat.element;
    }
  }
  const h = axes.h;
  if (h === undefined) {
    throw new Error(`Object ${String(record.objectID)} ("${record.title}"): no height in its measurements or its dimensions text ("${record.dimensions.slice(0, 80)}"); give one in its pick (size.h, with the reason).`);
  }
  let w: number;
  let d: number;
  if (kind === null) {
    if (axes.w === undefined || axes.d === undefined) {
      const lacking = (['w', 'd'] as const).filter((axis) => axes[axis] === undefined);
      const names = lacking.map((axis) => (axis === 'w' ? 'width' : 'depth')).join(' and no ');
      throw new Error(`Object ${String(record.objectID)} ("${record.title}"): its record measures no ${names}, and a fit-out piece takes no estimate by kind; give ${lacking.length === 1 ? 'it' : 'them'} in its pick (${lacking.map((axis) => `size.${axis}`).join(', ')}, with the reason).`);
    }
    w = axes.w;
    d = axes.d;
  } else {
    w = axes.w ?? estimate(kind, 'w', h, undefined, axes.d);
    d = axes.d ?? estimate(kind, 'd', h, w, undefined);
  }
  const size = { h, w, d };
  for (const [axis, value] of Object.entries(size)) {
    if (!(Number.isFinite(value) && value >= MIN_M && value <= MAX_M)) {
      throw new Error(`Object ${String(record.objectID)} ("${record.title}"): its ${axis} of ${String(value)} m is outside ${String(MIN_M)}..${String(MAX_M)} m; check the record's measurements and correct it in the pick.`);
    }
  }
  const pedestalAxes = namedElement(record.measurements, /\bpedestal\b/i);
  const framedAxes = namedElement(record.measurements, /\bframed?\b/i);
  return {
    size,
    sizeFrom: { h: sources.h ?? 'estimate', w: sources.w ?? 'estimate', d: sources.d ?? 'estimate' },
    element,
    ...(pedestalAxes?.h !== undefined && pedestalAxes.w !== undefined && pedestalAxes.d !== undefined ? { pedestal: { h: pedestalAxes.h, w: pedestalAxes.w, d: pedestalAxes.d } } : {}),
    ...(kind === 'frame' && framedAxes?.h !== undefined && framedAxes.w !== undefined ? { framed: { h: framedAxes.h, w: framedAxes.w } } : {}),
  };
}
