/**
 * Perneb (Met 543937, gallery 100). DP108489 shows two stepped cheeks of limestone around a recessed
 * entrance and a much narrower opening behind the lintel. An abbreviated facade within the available
 * floor plate. The record supplies the height alone. The plan and course divisions are inferred.
 */
import { MeshBuilder } from '../lib/index.js';

export const PERNEB = 543937;
export const facade = (() => {
  const b = new MeshBuilder();
  const courses = 15;
  for (let i = 0; i < courses; i++) {
    const bottom = i / courses;
    const top = (i + 1) / courses;
    const inset = 0.12 + Math.max(0, i - 3) * 0.021;
    const outside = 0.5 - i * 0.003;
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? inset : -outside;
      const x1 = s > 0 ? outside : -inset;
      const joint = x0 + (x1 - x0) * (i % 2 ? 0.4 : 0.64);
      const z = 0.5 - i * 0.0025;
      b.box([x0, bottom, -0.16], [joint - 0.0008, top, z]);
      b.box([joint + 0.0008, bottom, -0.16], [x1, top, z - 0.003]);
      const inner = i < 8 ? 0.099 : 0.001;
      b.box([s > 0 ? inner : -outside, bottom, -0.48], [s > 0 ? outside : -inner, top, -0.16 - (i % 2) * 0.003]);
    }
  }
  // The recess and surround stop at the back of this display. There is no underground chamber.
  b.box([-0.1, 0, -0.5], [0.1, 0.54, -0.48]);
  b.box([-0.165, 0.535, -0.16], [0.165, 0.612, -0.128]);
  for (const x of [-0.122, 0.122]) b.box([x - 0.023, 0, -0.16], [x + 0.023, 0.535, -0.135]);
  return b.build();
})();
