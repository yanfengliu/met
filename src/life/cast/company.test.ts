/** Who the visitors are: nobody has a double near them, and the crowd is as mixed as a museum's. */
import { describe, expect, it } from 'vitest';
import { PARTS } from '../draw/material.js';
import { company } from './company.js';
import type { Member } from './company.js';
import { FACES } from './faces.js';
import { heightOf } from './guise.js';
import { jobsFor } from './factory.js';

const { members, parties } = company(), OUTSIDE = ['sit', 'plaza', 'climb', 'pass'];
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

  it('is as mixed as a museum is', () => {
    const count = (of: (m: Member) => unknown): number => new Set(members.map(of)).size, faces = members.map((m) => m.wearing.head[0]);
    expect(members).toHaveLength(82);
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

  it('can be drawn: nobody has more parts than there is room for, and each part is made once', () => {
    for (const m of members) expect(new Set(m.guise.parts).size === m.guise.parts.length && m.guise.parts.filter((n) => !n.startsWith('hair')).length <= PARTS, m.guise.parts.join(' ')).toBe(true);
    const names = [...new Set(members.flatMap((m) => m.guise.parts))], { jobs } = jobsFor(names);
    expect(jobs.flatMap((j) => j.names).sort()).toEqual(names.sort());
  });

  it('is the same every day', () => {
    expect(company()).toEqual({ members, parties });
  });
});
