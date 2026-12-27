/** The page's helpers (./helpers.ts): who answers what, in which order, and what happens when one is late, fails or is let go. */
import { describe, expect, it } from 'vitest';

import type { FormRecord } from '../build/types.js';
import { helpersOn } from './head-start.js';
import { help } from './help.js';
import type { Answer, Question } from './help.js';
import { Helpers, turn } from './helpers.js';
import type { FromHelper, Helper, ToHelper } from './helpers.js';

/** A helper the test speaks for. */
class Hand implements Helper {
  onmessage: ((event: { readonly data: FromHelper }) => void) | null = null;
  onerror: ((event: { readonly message?: string }) => void) | null = null;
  readonly told: string[] = [];
  ended = false;
  postMessage(message: ToHelper): void { this.told.push(message === 'hello' ? message : nameOf(message)); }
  terminate(): void { this.ended = true; }
  say(data: FromHelper): void { this.onmessage?.({ data }); }
}
const nameOf = (question: Question): string => String((question.of as { name?: string }).name);
const record = (name: string): FormRecord => ({ kind: 'test', name });
const answer = (name: string): Answer => new TextEncoder().encode(name);
const words = (a: Answer): string => new TextDecoder().decode(a as Uint8Array);

function team(count: number) {
  const hands: Hand[] = [];
  const page: string[] = [];
  const helpers = new Helpers(count, () => { const h = new Hand(); hands.push(h); return h; }, (question) => {
    page.push(nameOf(question));
    return nameOf(question) === 'bad' ? Promise.reject(new Error('nobody can')) : Promise.resolve(answer(nameOf(question)));
  });
  const got = new Map<string, string>();
  const ask = (name: string): void => { helpers.ask('carve', record(name)).then((a) => got.set(name, words(a)), (e: unknown) => got.set(name, String(e))); };
  const hand = (i: number): Hand => { const h = hands[i]; if (h === undefined) throw new Error(`No helper ${String(i)}.`); return h; };
  return { helpers, hands, hand, page, got, ask };
}

describe('the helpers', () => {
  it('are none where the page would want for a thread, four on most machines and never over eight', () => {
    expect([1, 2, 4, 6, 8, 16, 20, 24, 32, 128].map(helpersOn)).toEqual([0, 0, 0, 4, 4, 4, 5, 6, 8, 8]);
  });

  it('answer a late download even with no helpers, before the page can ask about the remaining textures', async () => {
    for (const count of [0, 1]) {
      const { helpers, page, hand, ask, got } = team(count);
      if (count > 0) hand(0).say('here');
      const first = helpers.duringBuild('carve', record('early'));
      if (count > 0) hand(0).say({ answer: answer('early') });
      await helpers.finish();
      expect(words(await first)).toBe('early');
      expect(page).toEqual(count > 0 ? [] : ['early']);
      ask('texture');
      const late = helpers.duringBuild('carve', record('late'));
      await turn();
      expect(page.at(-1)).toBe('late');
      expect(words(await late)).toBe('late');
      expect(got.size).toBe(0);
      if (count > 0) hand(0).say({ answer: answer('texture') });
      await helpers.finish();
      expect(got.get('texture')).toBe('texture');
      helpers.dismiss();
    }
  });

  it('give each one that is there one question at a time, in the order asked, and none to one that has not come', async () => {
    const { helpers, hand, page, got, ask } = team(2);
    for (const name of ['a', 'b', 'c']) ask(name);
    expect([hand(0).told, hand(1).told]).toEqual([['hello'], ['hello']]);
    hand(1).say('here');
    expect([hand(0).told, hand(1).told]).toEqual([['hello'], ['hello', 'a']]);
    hand(1).say({ answer: answer('a') });
    expect(hand(1).told).toEqual(['hello', 'a', 'b']);
    // The page has time: it takes the last one asked, then waits for the one in hand.
    const done = helpers.finish();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(page).toEqual(['c']);
    hand(1).say({ answer: answer('b') });
    await done;
    expect([...got]).toEqual([['a', 'a'], ['c', 'c'], ['b', 'b']]);
  });

  it('take back the question of one that fails or is let go', async () => {
    const { helpers, hand, hands, page, got, ask } = team(3);
    for (const h of hands) h.say('here');
    for (const name of ['a', 'b', 'c']) ask(name);
    const done = helpers.finish();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(page).toEqual([]);
    const [a] = hands.filter((h) => h.told.includes('a')), [b] = hands.filter((h) => h.told.includes('b'));
    a?.onerror?.({ message: 'no memory' });
    b?.say({ failed: 'no such form' });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect([...page].sort()).toEqual(['a', 'b']);
    expect([a?.ended, b?.ended]).toEqual([true, true]);
    helpers.dismiss();
    await done;
    expect([...page].sort()).toEqual(['a', 'b', 'c']);
    expect([...got.values()].sort()).toEqual(['a', 'b', 'c']);
    expect([hand(0).ended, hand(1).ended, hand(2).ended]).toEqual([true, true, true]);
  });

  it('are not needed, and pass on why nobody can answer', async () => {
    const page: string[] = [];
    const helpers = new Helpers(4, () => { throw new Error('forbidden'); }, (question) => { page.push(question.ask); return help(question); });
    const failure = helpers.ask('carve', record('unknown')).then(() => 'answered', (e: unknown) => String(e));
    await helpers.finish();
    expect(page).toEqual(['carve']);
    expect(await failure).toMatch(/Error/);
    const { helpers: others, got, ask } = team(0);
    ask('bad');
    ask('good');
    await others.finish();
    expect([...got]).toEqual([['good', 'good'], ['bad', 'Error: nobody can']]);
  });
});
