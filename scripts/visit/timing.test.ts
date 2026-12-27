/** scripts/visit/timing.ts. Chrome may take several frames to acknowledge a drag.
 * Delay every reply by four ticks. Key presses, all positions and both releases must still reach it. */
import { expect, it, vi } from 'vitest';
import * as route from './route.js';
import { playVisit } from './timing.js';

it.each([0, 135])('keeps the walk on the clock across %i ms mouse replies', async (lag) => {
  vi.useFakeTimers({ now: 0 });
  try {
    const keys: [number, string, string][] = [];
    const moves: [number, number][] = [];
    const edges: [string, number, number][] = [];
    let held = false;
    const key = (action: string) => (name: string): Promise<void> => {
      keys.push([Date.now(), action, name]);
      return Promise.resolve();
    };
    const delay = (ms: number): Promise<void> => ms <= 0 ? Promise.resolve() : new Promise((resolve) => { setTimeout(resolve, ms); });
    const drive = playVisit({
      keyboard: { down: key('down'), up: key('up'), press: key('press') },
      mouse: {
        move: (x, y) => {
          moves.push([x, y]);
          return delay(lag);
        },
        down: () => {
          expect(held).toBe(false);
          held = true;
          edges.push(['down', moves.length, Date.now()]);
          return Promise.resolve();
        },
        up: () => {
          expect(held).toBe(true);
          held = false;
          edges.push(['up', moves.length, Date.now()]);
          return Promise.resolve();
        },
      },
    }, route, (t) => delay(Math.max(0, Math.round(1000 * t) - Date.now())));
    await vi.runAllTimersAsync();
    await drive;
    expect(keys).toEqual(route.KEYS.map(([t, action, name]) => [Math.round(t * 1000), action, name]));
    const expected: [number, number][] = [];
    const stops: typeof edges = [];
    for (let i = 0; i <= 30 * route.SECONDS; i += 1) {
      const drag = route.dragAt(i / 30, 1 / 30);
      if (!drag) continue;
      expected.push([drag.x, drag.y]);
      if (drag.starts || drag.ends) stops.push([drag.starts ? 'down' : 'up', expected.length, Math.round(i * 1000 / 30) + lag]);
    }
    expect(moves).toEqual(expected);
    expect(edges).toEqual(stops);
    expect(held).toBe(false);
  } finally {
    vi.useRealTimers();
  }
});
