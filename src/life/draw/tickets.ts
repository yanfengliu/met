/** The hand that reaches a ticket machine changes what its screen shows. */
import { kioskAt } from '../../model/hunt/hall-dims.js';
import { atScreen } from '../../model/hunt/hall-print.js';
import { fromScreen, kioskReach } from '../rig/pose.js';
import type { Person } from '../sim/person.js';
import { blank, doing } from './doing.js';

const pose = blank();

/** Use the same two steps as the arm. A visitor brings up the controls on approach, then lights the button in the last few millimetres. */
export function showReaches(people: readonly Person[], share: number, screens: Float32Array = atScreen): void {
  screens.fill(0);
  for (const p of people) {
    if (p.stanceA !== 'touch' && p.stanceB !== 'touch') continue;
    const d = doing(p, share, pose), hold = kioskReach(d);
    if (hold <= 0) continue;
    const i = 2 * kioskAt(d.x);
    screens[i] = Math.max(screens[i] ?? 0, Math.min(1, (hold - .35) / .45));
    screens[i + 1] = Math.max(screens[i + 1] ?? 0, 1 - fromScreen(d.clip, hold) / .006);
  }
}
