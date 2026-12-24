/**
 * What comes after the first picture (./arrivals.ts; docs/design/spec.md, First load: Starting up), on a small model from the real timeline and a driver that links
 * when it is told to: what waits is drawn by no eye and throws its shadow already, the driver is given so many programs at a time and the nearest first, each rests
 * before its first draw, one comes in a frame, and in the end every mesh is as the timeline built it.
 * Bound: that a program three.js says is ready no longer holds the page is the driver's word; tests/e2e/opening.spec.ts watches the real page.
 */
import { AmbientLight, Camera, Group, Layers, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { firstDifference, snapshot } from '../build/testing.js';
import { Timeline } from '../build/timeline.js';
import { Arrivals, atOnce, kindOf, REST, WAITING_LAYER, WAITING_MASK, withoutWaiting } from './arrivals.js';
import type { Links } from './arrivals.js';
import { box, step } from './sight-testing.js';

const [stone, gilt, oak, glass, lead] = ['stone', 'gilt', 'oak', 'glass', 'lead'].map((name) => new MeshStandardMaterial({ name })) as [MeshStandardMaterial, MeshStandardMaterial, MeshStandardMaterial, MeshStandardMaterial, MeshStandardMaterial];

/** A row of rooms to the north of an eye at the origin: the front at 0 m, then gilt at 10 and 50 m, oak at 20, glass at 30 and lead at 40. Only the front does not wait. */
function row() {
  const timeline = new Timeline([
    step('front', [{ geometry: box('front'), material: stone, at: [0, 0, 0] }]),
    step('lead', [{ geometry: box('lead'), material: lead, at: [40, 0, 0] }, { geometry: box('far gilt'), material: gilt, at: [50, 0, 0] }]),
    step('rooms', [{ geometry: box('glass'), material: glass, at: [30, 0, 0] }, { geometry: box('oak'), material: oak, at: [20, 0, 0] }, { geometry: box('near gilt'), material: gilt, at: [10, 0, 0] }]),
  ]);
  const names = new Map([stone, gilt, oak, glass, lead].map((material) => [kindOf(material, false), material.name]));
  const asked: string[] = [];
  const linked = new Set<string>();
  const links: Links = {
    waits: (kind) => names.get(kind) !== 'stone' && !asked.includes(names.get(kind) ?? ''),
    ask: (kind) => { asked.push(names.get(kind) ?? '?'); },
    has: (kind) => linked.has(names.get(kind) ?? '?'),
  };
  const meshes = timeline.steps.flatMap((s) => s.meshes);
  const waiting = (): string[] => meshes.filter((mesh) => mesh.layers.mask === WAITING_MASK).map((mesh) => mesh.geometry.name).sort();
  return { timeline, links, asked, linked, meshes, waiting };
}
const here = new Vector3();

describe('what comes after the first picture', () => {
  it('stands where no eye looks and the sun does, and only what waits', () => {
    const { timeline, links, meshes, waiting } = row();
    const arrivals = new Arrivals(timeline.steps, links, 2);
    expect(waiting()).toEqual(['far gilt', 'glass', 'lead', 'near gilt', 'oak']);
    expect(arrivals.left).toBe(4);
    const eye = new Camera(), sun = new Layers();
    sun.enable(WAITING_LAYER);
    for (const { layers, geometry } of meshes) {
      expect(layers.test(eye.layers), `${geometry.name} to an eye`).toBe(geometry.name === 'front');
      expect(layers.test(sun), `${geometry.name} to the sun`).toBe(true);
    }
  });

  it('asks for the nearest to the eye first, wherever it has gone, and for so many at a time', () => {
    const { timeline, links, asked, linked } = row();
    const arrivals = new Arrivals(timeline.steps, links, 2);
    for (let now = 0; now < 100; now += 16) arrivals.frame(here, now);
    expect(asked, 'the driver is at work on two').toEqual(['gilt', 'oak']);
    linked.add('oak');
    arrivals.frame(new Vector3(41, 0, 0), 116);
    expect(asked, 'one is linked, and the eye stands by the lead').toEqual(['gilt', 'oak', 'lead']);
    linked.add('gilt').add('lead');
    arrivals.frame(here, 132);
    expect(asked).toEqual(['gilt', 'oak', 'lead', 'glass']);
  });

  it('lets a linked program rest before its first draw, and one kind in a frame, with all its batches', () => {
    const { timeline, links, linked, waiting } = row();
    const arrivals = new Arrivals(timeline.steps, links, 8);
    let now = 0;
    const frame = (): boolean => arrivals.frame(here, now += 16);
    for (let i = 0; i < 4; i++) expect(frame()).toBe(false);
    linked.add('gilt').add('oak');
    expect(frame(), 'just linked').toBe(false);
    const from = now;
    while (now + 16 < from + REST) expect(frame()).toBe(false);
    expect(waiting()).toHaveLength(5);
    expect(frame()).toBe(true);
    expect(waiting(), 'both of gilt').toEqual(['glass', 'lead', 'oak']);
    expect(frame()).toBe(true);
    expect(waiting()).toEqual(['glass', 'lead']);
    expect(frame()).toBe(false);
    expect(arrivals.left).toBe(2);
  });

  it('leaves everything as the timeline built it', () => {
    const { timeline, links, linked } = row();
    const built = snapshot(timeline);
    const arrivals = new Arrivals(timeline.steps, links, 3);
    for (const name of ['gilt', 'oak', 'glass', 'lead']) linked.add(name);
    let frames = 0;
    while (arrivals.left > 0 && frames < 1000) arrivals.frame(here, 16 * (frames += 1));
    expect(frames).toBeLessThan(REST / 16 + 10);
    expect(firstDifference(built, snapshot(timeline))).toBeNull();
    expect(arrivals.frame(here, 1e6)).toBe(false);
  });

  it('gives the driver less than half of the machine, and never nothing', () => {
    expect([1, 2, 4, 8, 16, 32].map(atOnce)).toEqual([1, 1, 1, 3, 7, 15]);
  });

  it('is left out when the page links what it is about to draw, and so are the lights, which three.js would count twice', () => {
    const scene = new Group();
    const [drawn, waits, light] = [new Mesh(box('drawn'), stone), new Mesh(box('waits'), oak), new AmbientLight()];
    waits.layers.set(WAITING_LAYER);
    const inner = new Group();
    inner.add(drawn, waits, light);
    scene.add(inner);
    const seen: Object3D[] = [];
    withoutWaiting(scene).traverse((object) => { seen.push(object); });
    expect(seen.slice(1)).toEqual([drawn]);
    expect(drawn.parent, 'and nothing has moved').toBe(inner);
  });
});
