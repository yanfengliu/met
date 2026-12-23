import { describe, expect, it } from 'vitest';

import { flatFromFirstCorner } from './flat-corner.js';

describe('which corner a flat value is taken from', () => {
  it('is the first where the browser lets the page choose, and nothing is asked where it does not', () => {
    const asked: number[] = [];
    const convention = { FIRST_VERTEX_CONVENTION_WEBGL: 7, LAST_VERTEX_CONVENTION_WEBGL: 9, provokingVertexWEBGL: (mode: number) => { asked.push(mode); } };
    flatFromFirstCorner({ getExtension: (name) => (name === 'WEBGL_provoking_vertex' ? convention : null) });
    expect(asked).toEqual([7]);
    flatFromFirstCorner({ getExtension: () => null });
    expect(asked).toEqual([7]);
  });
});
