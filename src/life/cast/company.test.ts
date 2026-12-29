/** Who the visitors are: nobody has a double near them, and the crowd is as mixed as a museum's. */
import { describe, expect, it } from 'vitest';
import { PARTS } from '../draw/material.js';
import { company } from './company.js';
import type { Member } from './company.js';
import { FACES } from './faces.js';
import { heightOf, light } from './guise.js';
import { jobsFor } from './factory.js';

const { members, parties } = company(), OUTSIDE = ['sit', 'plaza', 'climb', 'visit', 'pass'];
const outside = members.filter((m) => OUTSIDE.includes(m.habit)), hall = members.filter((m) => !OUTSIDE.includes(m.habit));
/** What one sees first: build and face, hair, and each piece of clothing with its colour. */
const looks = ({ wearing: w }: Member): readonly string[] => [w.head[0], `${w.head[2]} ${w.head[3]}`, ...[w.over ?? w.top, w.low].filter((v) => v !== undefined).map((v) => v.join(' '))];

describe('the company', () => {
  it('has no two on one floor who share face, hair or clothes to the full', () => {
    for (const floor of [outside, hall])
      for (const [i, a] of floor.entries())
        for (const b of floor.slice(i + 1)) {
          const la = looks(a), lb = looks(b), same = la.filter((v, k) => v === lb[k]).length;
          expect(same, `${la.join(', ')} and ${lb.join(', ')}`).toBeLessThan(3);
          // The staff wear one shirt.
          if (a.habit !== 'staff' || b.habit !== 'staff') expect(la.slice(2).join() === lb.slice(2).join(), `both in ${la.slice(2).join(', ')}`).toBe(false);
        }
  });

  it('distinguishes adult companions by face and by hair in a close view', () => {
    let at = 0, groups = 0;
    for (const { members: own } of parties) {
      const adults = members.slice(at, (at += own.length)).filter((m) => m.guise.face !== 'child');
      if (adults.length < 2) continue;
      groups++;
      const heads = adults.map((m) => m.wearing.head), label = heads.map((h) => h.join(' ')).join(', ');
      expect.soft(new Set(heads.map(([face]) => face)).size, label).toBe(heads.length);
      expect.soft(new Set(heads.map(([, , cut]) => cut)).size, label).toBe(heads.length);
    }
    expect(groups).toBeGreaterThan(0);
  });

  it('breaks up matching silver profiles on the steps and benches', () => {
    let at = 0, pairs = 0;
    for (const { members: own, habit } of parties) {
      const party = members.slice(at, (at += own.length));
      if (habit !== 'sit' && habit !== 'bench') continue;
      const older = party.filter((m) => FACES[m.guise.face].face.age > 0.5);
      if (older.length < 2) continue;
      pairs++;
      expect.soft(older.some((m) => m.wearing.glasses !== undefined)).toBe(true);
    }
    expect(pairs).toBeGreaterThan(0);
  });

  it('varies the silhouette over the same raised arm and pale tote in the desk queue', () => {
    const line = members.filter((m) => m.habit === 'desk' && m.wearing.bag?.[0] === 'tote');
    expect(line.length).toBeGreaterThan(1);
    expect(line.some((m) => ['pixie', 'bun'].includes(m.wearing.head[2]))).toBe(true);
    expect(line.some((m) => ['bob', 'long', 'wavy'].includes(m.wearing.head[2]))).toBe(true);
  });

  it('has nobody in the same top as someone they came with, and few on one floor in the same', () => {
    const top = ({ wearing: w }: Member): string => (w.over ?? w.top).join(' ');
    let at = 0;
    for (const { habit, members: own } of parties) {
      const party = members.slice(at, (at += own.length));
      if (habit !== 'staff') expect(new Set(party.map(top)).size, party.map(top).join(', ')).toBe(party.length);
    }
    for (const floor of [outside, hall]) for (const m of floor) if (m.habit !== 'staff') expect(floor.filter((o) => top(o) === top(m)).length, top(m)).toBeLessThanOrEqual(3);
  });

  it('is dressed as the crowds in the photographs are: mostly dark, a third of it pale, a few in a clear colour', () => {
    // In P1 (docs/research/interior-images.md) most tops are dark, with a few bright coats near the desk and along the sides.
    const tops = members.map((m) => light((m.guise.dyes.outer ?? m.guise.dyes.top)?.[0] ?? '#000000')), bright = tops.map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b);
    const share = (from: number, to: number): number => bright.filter((v) => v >= from && v < to).length / bright.length;
    expect(share(0, 0.1)).toBeGreaterThan(0.45);
    expect(share(0, 0.1)).toBeLessThan(0.75);
    expect(share(0.3, 1)).toBeLessThan(0.25);
    const clear = tops.filter(([r, g, b]) => Math.max(r, g, b) > 0.05 && Math.max(r, g, b) > 3 * Math.min(r, g, b)).length / tops.length;
    expect(clear).toBeGreaterThan(0.02);
    expect(clear).toBeLessThan(0.2);
  });

  it('is as mixed as a museum is', () => {
    const count = (of: (m: Member) => unknown): number => new Set(members.map(of)).size, faces = members.map((m) => m.wearing.head[0]);
    expect(outside).toHaveLength(99);
    expect(hall).toHaveLength(66);
    expect(parties.flatMap((p) => p.members)).toHaveLength(members.length);
    expect(count((m) => m.wearing.build ?? 'medium')).toBeGreaterThanOrEqual(3);
    expect(count((m) => m.wearing.head[1])).toBeGreaterThanOrEqual(8);
    expect(count((m) => m.wearing.head[2])).toBeGreaterThanOrEqual(8);
    const men = members.filter((m) => FACES[m.wearing.head[0]].figure === 'man' && m.wearing.head[0] !== 'child').length, women = members.filter((m) => FACES[m.wearing.head[0]].figure === 'woman').length;
    expect(Math.abs(men - women)).toBeLessThan(members.length / 5);
    expect(faces.filter((f) => f === 'child').length).toBeGreaterThanOrEqual(2);
    expect(faces.filter((f) => ['elder', 'dame', 'senior'].includes(f)).length).toBeGreaterThanOrEqual(6);
    for (const m of members) {
      const tall = heightOf(m.guise);
      expect(tall).toBeCloseTo(m.wearing.tall, 2);
      if (m.wearing.head[0] === 'child') expect(tall).toBeLessThan(1.5);
      else expect(tall >= 1.5 && tall <= 1.95, `${tall.toFixed(2)} m`).toBe(true);
    }
  });

  it('seats nobody in a skirt, a dress or a long coat: cloth that is cut to hang does not lie down on a lap', () => {
    const skirted = ({ wearing: w }: Member): boolean => [w.over?.[0], w.top[0], w.low?.[0]].some((piece) => /^(skirt|pleated|dress|trench)/.test(piece ?? ''));
    expect(members.filter(skirted).length).toBeGreaterThan(9);
    // Only these two habits ever sit (../crowd.ts).
    expect(members.filter((m) => ['sit', 'bench'].includes(m.habit) && skirted(m)).map(looks)).toEqual([]);
  });

  it('lets nobody wear one coat and carry another', () => {
    const carriers = members.filter((m) => m.wearing.held === 'coat');
    expect(carriers.length).toBeGreaterThan(5);
    expect(carriers.filter((m) => m.wearing.over !== undefined).map(looks)).toEqual([]);
  });

  it('keeps raised ponytails and buns out of closed hat brims', () => {
    const tied = ({ wearing }: Member): boolean => wearing.head[2] === 'ponytail' || wearing.head[2] === 'bun';
    const brims = members.filter(({ wearing }) => wearing.hat?.[0] === 'bucket' || wearing.hat?.[0] === 'sun');
    // A high tie used to poke up through a bucket hat. Keep both styles in the crowd.
    expect(brims.some(({ wearing }) => wearing.hat?.[0] === 'bucket')).toBe(true);
    expect(members.some(({ wearing }) => wearing.head[2] === 'ponytail')).toBe(true);
    expect(brims.filter(tied).map(looks)).toEqual([]);
  });

  it('keeps long hair out of the backpack straps', () => {
    const packs = members.filter(({ wearing }) => wearing.bag?.[0] === 'backpack');
    const pastShoulder = ({ wearing }: Member): boolean => ['wavy', 'long', 'ponytail'].includes(wearing.head[2]);
    expect(packs.some(({ wearing }) => FACES[wearing.head[0]].figure === 'woman')).toBe(true);
    expect(members.some(pastShoulder)).toBe(true);
    expect(packs.filter(pastShoulder).map(looks)).toEqual([]);
  });

  it('can be drawn: nobody has more parts than there is room for, and each part is made once', () => {
    for (const m of members) expect(new Set(m.guise.parts).size === m.guise.parts.length && m.guise.parts.filter((n) => !n.startsWith('hair')).length <= PARTS, m.guise.parts.join(' ')).toBe(true);
    const names = [...new Set(members.flatMap((m) => m.guise.parts))], { jobs } = jobsFor(names);
    expect(jobs.flatMap((j) => j.names).sort()).toEqual(names.sort());
  });

  it('is the same every day', () => {
    expect(company()).toEqual({ members, parties });
  });
});
