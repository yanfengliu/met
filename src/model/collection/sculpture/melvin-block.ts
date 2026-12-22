import { bell, type Marble, type Row } from './melvin-marble.js';
import { mix, type V3 } from './vec.js';

/** A coved lip, a narrow dressed edge and the much wider tooth-chiselled
 * ground. The hollows change depth behind the extended arm and the face. */
export function block(b: Marble): void {
  const w = b.far ? 10 : 55, h = b.far ? 24 : 117;
  const pit = (x: number, y: number): number =>
    118 * bell((x - 1390) / 410) * bell((y - 883) / 517)
    + 59 * bell((x - 862) / 254) * bell((y - 847) / 271)
    + 35 * bell((x - 1320) / 327) * bell((y - 1760) / 759);
  const field = (u: number, v: number, back: boolean): V3 => {
    const offset = v * h;
    const y = offset < 5 ? mix(193, 303, offset / 5) : mix(303, 3500, (offset - 5) / (h - 5));
    const lip = 34 * Math.max(0, 1 - offset / 5) ** 2.6;
    const x = mix(501 - lip, 2046 + lip, u);
    if (back) return [mix(501, 2046, u), y, 0];
    const tool = b.far ? 0 : (.58 * Math.cos(Math.PI * offset) + .3 * Math.sin(offset * 1.69 + x * .015)) *
      (.7 + .3 * Math.sin(y * .015 - x * .023));
    const rough = tool + 1.6 * Math.sin(.011 * x + .018 * y) + 1.2 * Math.cos(.018 * x - .012 * y);
    return [x, y, 400 + lip - pit(x, y) + rough];
  };
  b.slab(w, h, (u, v) => field(u, v, false), (u, v) => field(u, v, true), (u, v) => {
    const [x, y] = field(u, v, true);
    return .969 - .00091 * pit(x, y) + .009 * Math.sin(x * .012 + y * .036);
  }, true);
  const ledge = (u: number, v: number, z: number): V3 => [mix(466.5, 2083.5, u), mix(157, 196, v), z];
  b.slab(w, 2, (u, v) => ledge(u, v, 438 - 4 * bell((u - .12) / .025) * (1 - v)),
    (u, v) => ledge(u, v, 2), .986, true);
}

/** Only the last two flight feathers clear the flag. The outer one turns
 * forward at the rounded tip and has a shallow, double-cut quill. */
export function feathers(b: Marble): void {
  const feather = (rows: readonly Row[], lead: boolean): void => {
    b.body(rows, 8, lead ? 36 : 18, {
      steps: 3, front: true,
      carve: ([x, y, z], a, t) => {
        const s = Math.sin(a);
        const u = s - .24 + .22 * t;
        const ridge = 7 * bell(u / .071) - 3.4 * bell((u - .12) / .053) - 2.3 * bell((u + .083) / .039);
        const vane = .65 * Math.sin(.097 * y - 4 * Math.abs(u)) * Math.sin(t * Math.PI);
        return [x, y, z + Math.max(0, Math.cos(a)) * Math.min(1, (1 - t) * 6) * (ridge + vane)];
      },
      shade: (a, t) => .956 - .12 * bell((Math.sin(a) - .34 + .22 * t) / .06),
    });
  };
  feather([[1795, 1850, 375, 28, 41], [1813, 2180, 376, 54, 50], [1841, 2373, 389, 64, 39],
    [1876, 2460, 398, 63, 45], [1917, 2535, 405, 64, 48], [1952, 2564, 409, 46, 38],
    [1968, 2572, 406, 11, 17]], false);
  feather([[1801, 1352, 347, 44, 58], [1813, 1594, 378, 79, 60], [1847, 1840, 386, 70, 65],
    [1843, 2071, 394, 54, 62], [1869, 2196, 403, 55, 61], [1910, 2333, 416, 64, 60],
    [1941, 2437, 421, 71, 62], [1968, 2510, 427, 67, 53], [1984, 2534, 426, 56, 46],
    [1984, 2555, 418, 40, 31], [1978, 2564, 412, 10, 11]], true);
}
