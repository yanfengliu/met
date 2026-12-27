/** Last bits observed in Node and Chrome. They used to flip a few almost planar
 * diagonals before thinning, leaving two more triangles in the browser. */
import { expect, it, vi } from 'vitest';

async function column(sine: number, cosine: number, torus: number) {
  // Each module keeps its finished column, so load it anew for each reading.
  vi.resetModules();
  const { sin, cos } = Math;
  const s = vi.spyOn(Math, 'sin').mockImplementation(a => a === 4 * Math.PI / 3 ? sine : sin(a));
  const c = vi.spyOn(Math, 'cos').mockImplementation(a =>
    a === 2 * Math.PI / 21 ? cosine : a === Math.PI * 59.2 / 180 ? torus : cos(a));
  try {
    return (await import('./sardis.js')).sardis();
  } finally {
    c.mockRestore();
    s.mockRestore();
    vi.resetModules();
  }
}

it('keeps the Sardis mesh when sine and cosine round to adjacent doubles', async () => {
  const a = await column(-.8660254037844385, .9555728057861408, .5120428648705717);
  const b = await column(-.8660254037844384, .9555728057861407, .5120428648705716);
  const bytes = (v: ArrayBufferView) => Buffer.from(v.buffer, v.byteOffset, v.byteLength);
  const i = a.getIndex(), j = b.getIndex();
  if (!i || !j) throw Error('Expected an indexed Sardis column');
  expect(i.count).toBe(j.count);
  expect(bytes(i.array).equals(bytes(j.array)), 'triangle indices').toBe(true);
  for (const name of ['position', 'normal', 'uv']) {
    expect(bytes(a.getAttribute(name).array).equals(bytes(b.getAttribute(name).array)), name).toBe(true);
  }
});
