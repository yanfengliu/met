/**
 * A slow driver keeps some rooms off screen (./arrivals.ts). Only the last intended view may appear once they are ready.
 * Bound: these checks drive the actions alone. tests/e2e/opening.spec.ts holds real late programs and uses the View menu.
 */
import { describe, expect, it } from 'vitest';

import { FirstChoice } from './first-choice.js';

function visit() {
  const rooms = { left: 3 };
  const choice = new FirstChoice(rooms);
  const drawn: string[] = [];
  let walking = false;
  const view = choice.actions({
    applyPreset: (id) => { drawn.push(id); },
    chooseFloor: (id) => { drawn.push(id); },
    setCut: (on, h) => { drawn.push(on ? String(h) : 'off'); },
    walkFrom: (spawn) => { drawn.push(spawn); walking = true; },
    toggleWalk: () => { walking = !walking; drawn.push(walking ? 'in' : 'out'); },
    jump: () => undefined, act: () => undefined,
    holdTime: () => undefined, restartTime: () => undefined, stepTime: () => undefined,
  }, () => 'all', () => walking);
  const finish = (): void => {
    rooms.left = 0;
    choice.frame();
    choice.frame();
  };
  return { choice, view, drawn, finish };
}

describe('an early change of view', () => {
  it('keeps the current picture, then goes straight to the last choice and only once', () => {
    const { choice, view, drawn, finish } = visit();
    view.applyPreset('int-dendur-se');
    choice.frame();
    view.applyPreset('gallery-601');
    expect(choice.selection).toEqual({ preparingView: true, preset: 'gallery-601' });
    expect(drawn).toEqual([]);
    finish();
    expect(choice.selection).toEqual({ preparingView: false });
    expect(drawn).toEqual(['gallery-601']);
    view.applyPreset('gallery-602');
    expect(drawn.at(-1)).toBe('gallery-602');
  });

  it('steps from a pending floor, and cancels on a new move or a toggle back', () => {
    const { choice, view, drawn, finish } = visit();
    view.setCut(true, 6);
    expect(choice.selection.cutHeight).toBe(6);
    view.setCut(false, 6);
    view.chooseFloor('main');
    choice.cancel();
    view.floorDown();
    view.floorDown();
    expect(choice.selection.floor).toBe('second');
    expect(drawn).toEqual(['off']);
    finish();
    expect(drawn).toEqual(['off', 'second']);
  });

  it('enters walk mode in the user gesture and discards a pending choice on exit or re-entry', () => {
    const { view, drawn, finish } = visit();
    view.applyPreset('gallery-602');
    view.walkFrom('great-hall');
    view.chooseFloor('main');
    expect(drawn).toEqual(['great-hall']);
    view.applyPreset('gallery-601');
    expect(drawn).toEqual(['great-hall', 'out']);
    view.toggleWalk();
    finish();
    expect(drawn).toEqual(['great-hall', 'out', 'in']);
  });
});
