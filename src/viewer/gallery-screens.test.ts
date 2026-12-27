/** A covered work in the next room must not take the last slot from a work in sight. At an opening err on the side of drawing it. */
import { expect, it } from 'vitest';
import { NEAR, nearSet } from './detail-near.js';
import type { NearObject } from './detail-near.js';
import { screensOf } from './gallery-screens.js';

const wall = { min: { x: -3, y: 0, z: 0 }, max: { x: 3, y: 4, z: 0 } };
const work: NearObject = {
  exhibit: true, triangles: 1000, reach: 12,
  box: { min: { x: -1, y: 1, z: -5 }, max: { x: 1, y: 2, z: -3 } },
};
const eye = { x: 0, y: 1.5, z: 4 };
const screened = screensOf([{ bounds: wall, axis: 'z', positive: true }]);

it('covers the whole box from the front, keeping the exposed edge at a jamb or a section', () => {
  expect(screened(work.box, eye)).toBe(true);
  expect(screened(work.box, { ...eye, x: 5 })).toBe(false); // Centre covered, one corner seen.
  expect(screened(work.box, { ...eye, z: -1 })).toBe(false);
  expect(screensOf([{ bounds: wall, axis: 'z', positive: false }])(work.box, eye)).toBe(false);
  const covered = nearSet([work], eye, new Map(), null, NEAR, undefined, screened);
  expect([covered.wanted, covered.ahead]).toEqual([[], []]);
  expect(nearSet([work], eye, new Map(), 3, NEAR, undefined, screened).wanted).toEqual([0]);
});

it('checks the full span and height of a wall perpendicular to X, looking along either side', () => {
  const bounds = { min: { x: 1, y: 0, z: -4 }, max: { x: 1, y: 4, z: 5 } };
  const box = { min: { x: -4, y: 1, z: 2 }, max: { x: -2, y: 2, z: 3 } };
  const front = screensOf([{ bounds, axis: 'x', positive: true }]);
  const back = screensOf([{ bounds, axis: 'x', positive: false }]);
  const eye = { x: 5, y: 1.5, z: 0 };
  expect(front(box, eye)).toBe(true);
  expect(front(box, { ...eye, z: -9 })).toBe(false); // The centre projects onto the wall but one corner misses the jamb.
  expect(front(box, { ...eye, y: 9 })).toBe(false);
  expect(front({ ...box, max: { ...box.max, x: 1 } }, eye)).toBe(false);
  expect(back(box, eye)).toBe(false);
  expect(back({ min: { ...box.min, x: 2 }, max: { ...box.max, x: 4 } }, { ...eye, x: -5 })).toBe(true);
});

it('checks the front of an opaque floor from above and a ceiling from below', () => {
  const bounds = { min: { x: -4, y: 3, z: -6 }, max: { x: 4, y: 3, z: 5 } };
  const floor = screensOf([{ bounds, axis: 'y', positive: true }]);
  const ceiling = screensOf([{ bounds, axis: 'y', positive: false }]);
  expect(floor(work.box, { ...eye, y: 6 })).toBe(true);
  expect(ceiling(work.box, { ...eye, y: 6 })).toBe(false);
  expect(ceiling({ min: { ...eye, y: 5 }, max: { ...eye, y: 6 } }, eye)).toBe(true);
});

it('gives the permanent work its place and draws the other room only with a clear view and room in the budget', () => {
  const sculpture = { ...work, reach: 8, exhibit: false };
  const objects = [work, sculpture];
  expect(nearSet(objects, eye, new Map(), null).wanted).toEqual([1, 0]);
  expect(nearSet(objects, eye, new Map(), null, NEAR, undefined, screened).wanted).toEqual([1]);
  expect(nearSet(objects, eye, new Map(), null, { ...NEAR, calls: 1 }).wanted).toEqual([1]);
});
