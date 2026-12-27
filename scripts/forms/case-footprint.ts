/** Shadows for the lined decks, from below each finished work. The contact and the diffuse shade are stored at different scales. */
import { CONTACT, DIFFUSE, PITCH, RECORD } from '../../src/model/galleries/footprint.js';
import { seen } from './outline.js';
import type { Set as SettledWork } from './run.js';

type Work = Pick<SettledWork, 'id' | 'size' | 'near'>;

/** A bit for each square touching the deck, plus two bits per coarser sample of the surrounding shade. */
function write(work: Work, bytes: Uint8Array, start: number): void {
  const { id, size: { w, h, d } } = work;
  const side = CONTACT * 3, { deep } = seen(work.near, work.size, { across: [0, 1], up: [2, 1], near: [1, -1] }, side);
  const dx = w / CONTACT, dz = d / CONTACT, close = Math.max(.0005, Math.min(h * .18, .05 * Math.min(w, d)));
  const light = new Float32Array(DIFFUSE * DIFFUSE), blur = .12 * Math.sqrt(w * d);
  // Three bytes of object number, followed by width and depth in tenths of a millimetre.
  if (id > 0xffffff || Math.max(w, d) * 10000 > 0xffff) throw new Error('Case print out of range for work ' + String(id));
  const word = (i: number, n: number): void => { bytes[start + i] = n; bytes[start + i + 1] = n >> 8; };
  word(0, id);
  bytes[start + 2] = id >> 16;
  word(3, Math.round(w * 10000));
  word(5, Math.round(d * 10000));
  const mark = (i: number, n: number): void => {
    const j = start + 7 + (i >> 3);
    bytes[j] = (bytes[j] ?? 0) | (n << (i & 7));
  };
  let touches = false;
  for (let z = 0; z < CONTACT; z++) for (let x = 0; x < CONTACT; x++) {
    let low = 0, covered = 0, height = 0;
    for (let k = 0; k < 9; k++) {
      const q = deep[(3 * z + Math.floor(k / 3)) * side + 3 * x + k % 3] ?? -1;
      if (q < 0) continue;
      const y = h * (1 - q);
      covered++;
      height += y;
      if (y < close) low += y < .0001 ? 2 : 1;
    }
    if (low >= 2) { mark(z * CONTACT + x, 1); touches = true; }
    if (!covered) continue;
    // A patch darkens the floor in proportion to its projected solid angle. The minimum blur keeps this part soft under the foot itself.
    const a = (height / covered) ** 2 + blur * blur, weight = dx * dz * (covered / 9) * a / Math.PI;
    for (let j = 0; j < DIFFUSE; j++) for (let i = 0; i < DIFFUSE; i++) {
      const u = (x + .5 - CONTACT / 2 - (i + .5 - DIFFUSE / 2) * PITCH / DIFFUSE) * dx;
      const v = (z + .5 - CONTACT / 2 - (j + .5 - DIFFUSE / 2) * PITCH / DIFFUSE) * dz;
      const p = j * DIFFUSE + i;
      light[p] = (light[p] ?? 0) + weight / (a + u * u + v * v) ** 2;
    }
  }
  // A point or pin may lie between samples. Give each actual bearing at least one cell.
  if (!touches) {
    const p = work.near.position;
    const cell = (v: number): number => Math.max(0, Math.min(CONTACT - 1, Math.floor((v + .5) * CONTACT)));
    for (let i = 0; i < p.length; i += 3) if ((p[i + 1] ?? 1) < .0001) mark(cell((p[i + 2] ?? 0) / d) * CONTACT + cell((p[i] ?? 0) / w), 1);
  }
  light.forEach((value, i) => { mark(CONTACT * CONTACT + 2 * i, Math.min(3, Math.round(3 * Math.sqrt(value)))); });
}

/** Key the short records by object number so that a change of case labels never borrows another work's shadow. */
export function casePrints(works: readonly Work[], cases: ReadonlySet<number>): string {
  const selected = works.filter((w) => cases.has(w.id)), bytes = new Uint8Array(RECORD * selected.length);
  selected.forEach((work, i) => { write(work, bytes, i * RECORD); });
  return Buffer.from(bytes).toString('base64');
}
