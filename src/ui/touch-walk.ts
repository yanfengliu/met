/** Touch walking shares the walker's input with the keyboard. Only presses on the buttons belong to this control, so the canvas can still capture a second finger to look. */
import { el, setAttr, setText } from './dom.js';
import type { DoorPrompt } from '../viewer/doors.js';

const DIRECTIONS = [
  ['forward', 'ArrowUp', 0],
  ['left', 'ArrowLeft', -90],
  ['back', 'ArrowDown', 180],
  ['right', 'ArrowRight', 90],
] as const;

/** At walking speed an isolated tap advances about 18 cm, even if it began and ended between frames. */
const TAP_MS = 90;

/** Touch browsers can suppress clicks for every finger after the first. Act on press, keeping non-pointer activation for keyboards and assistive technology. */
function control(id: string, label: string, press: (event: PointerEvent | null) => void): HTMLButtonElement {
  const key = el('button', {
    className: 'met-touch-key', testid: `touch-${id}`, text: label,
    attrs: { type: 'button', 'aria-label': label },
  });
  key.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || document.pointerLockElement != null) return;
    event.preventDefault();
    press(event);
  });
  key.addEventListener('click', (event) => {
    if (event.detail === 0) press(null);
  });
  key.addEventListener('contextmenu', (event) => { event.preventDefault(); });
  return key;
}

export class TouchWalk {
  readonly element = el('div', { className: 'met-touch', testid: 'touch-walk', attrs: { role: 'group', 'aria-label': 'Walk controls' } });
  private readonly held = new Set<string>();
  private readonly releases: (() => void)[] = [];
  private readonly door: HTMLButtonElement;

  constructor(jump: () => void, act: () => void) {
    const pad = el('div', { className: 'met-arrows' });
    for (const [direction, code, angle] of DIRECTIONS) {
      const key = this.arrow(direction, code);
      key.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path transform="rotate(${String(angle)} 12 12)" d="M5 15.5 12 8.5 19 15.5"/></svg>`;
      pad.append(key);
    }
    const run = control('run', 'Run', () => { this.press(run, 'ShiftLeft', !this.held.has('ShiftLeft')); });
    this.releases.push(() => { this.press(run, 'ShiftLeft', false); });
    const actions = el('div', { className: 'met-actions' }, [run, control('jump', 'Jump', jump)]);
    this.door = control('door', 'Open', act);
    this.door.classList.add('met-door-prompt');
    this.door.hidden = true;
    this.element.append(pad, actions, this.door);
    this.element.hidden = true;
    this.reset();
    window.addEventListener('blur', this.reset);
    window.addEventListener('pagehide', this.reset);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.reset(); });
  }

  /** The keyboard owns its own set, so releasing a finger never releases a physical key. */
  withKeys(keys: ReadonlySet<string>): ReadonlySet<string> {
    if (this.held.size === 0) return keys;
    return keys.size === 0 ? this.held : new Set([...keys, ...this.held]);
  }

  sync(visible: boolean, prompt: DoorPrompt | null): void {
    if (this.element.hidden === visible) {
      this.element.hidden = !visible;
      if (!visible) this.reset();
    }
    const showDoor = visible && prompt !== null && prompt !== 'Locked';
    if (this.door.hidden === showDoor) this.door.hidden = !showDoor;
    if (showDoor) {
      const label = prompt === 'E Open' ? 'Open' : 'Close';
      setText(this.door, label);
      setAttr(this.door, 'aria-label', `${label} door`);
    }
  }

  private readonly reset = (): void => {
    for (const release of this.releases) release();
  };

  private press(key: HTMLButtonElement, code: string, down: boolean): void {
    if (down) this.held.add(code);
    else this.held.delete(code);
    setAttr(key, 'aria-pressed', String(down));
  }

  private arrow(direction: string, code: string): HTMLButtonElement {
    const fingers = new Set<number>();
    let timer: number | undefined;
    let start = 0;
    const key = control(direction, `Move ${direction}`, (event) => {
      window.clearTimeout(timer);
      this.press(key, code, true);
      if (event === null) {
        if (fingers.size === 0) timer = window.setTimeout(release, TAP_MS);
        return;
      }
      key.setPointerCapture(event.pointerId);
      fingers.add(event.pointerId);
      start = performance.now();
    });
    const release = (): void => {
      fingers.clear();
      window.clearTimeout(timer);
      this.press(key, code, false);
    };
    const lift = (event: PointerEvent): void => {
      if (!fingers.delete(event.pointerId) || fingers.size > 0) return;
      // A quick tap can start and end between frames. Give it a short step, but cancel interrupted presses immediately.
      const remaining = TAP_MS - (performance.now() - start);
      if (event.type === 'pointerup' && remaining > 0) timer = window.setTimeout(release, remaining);
      else release();
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) key.addEventListener(type, lift);
    this.releases.push(release);
    return key;
  }
}
