/**
 * Small DOM helpers for the page chrome.
 */

export interface ElementOptions {
  readonly className?: string;
  readonly testid?: string;
  readonly text?: string;
  readonly html?: string;
  readonly attrs?: Readonly<Record<string, string>>;
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, options: ElementOptions = {}, children: readonly Node[] = []): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (options.className !== undefined) element.className = options.className;
  if (options.testid !== undefined) element.dataset['testid'] = options.testid;
  if (options.text !== undefined) element.textContent = options.text;
  if (options.html !== undefined) element.innerHTML = options.html;
  for (const [name, value] of Object.entries(options.attrs ?? {})) element.setAttribute(name, value);
  for (const child of children) element.appendChild(child);
  return element;
}

/**
 * A button with an accessible name. A pointer click leaves focus on the page, so Space keeps meaning jump while walking; keyboard activation keeps focus.
 * While the pointer is locked a pointer's click does nothing, so the buttons answer only the keyboard (docs/design/spec.md, Walk mode: Looking: a locked
 * pointer reaches no control). The page holds that itself: Chrome dropped a finger's tap under the mouse's lock only as its frame timing allowed, and on
 * a fast machine the tap clicked the Walk toggle (tests/e2e/mouse-look.spec.ts, work unit 34). A keyboard's activation has `detail` 0 and always acts.
 */
export function button(label: string, testid: string, onActivate: () => void, options: { readonly icon?: string; readonly text?: string; readonly className?: string } = {}): HTMLButtonElement {
  const element = el('button', {
    className: options.className ?? (options.icon !== undefined ? 'met-button met-icon' : 'met-button'),
    testid,
    attrs: { type: 'button', 'aria-label': label, title: label },
  });
  if (options.icon !== undefined) element.innerHTML = options.icon;
  if (options.text !== undefined) element.append(options.text);
  element.addEventListener('click', (event) => {
    // Touch browsers without the pointer lock API have no pointerLockElement property.
    if (event.detail > 0 && document.pointerLockElement != null) return;
    onActivate();
    if (event.detail > 0) element.blur();
  });
  return element;
}

/** Sets an attribute only when it changes, so per-frame syncing does not touch the DOM needlessly. */
export function setAttr(element: Element, name: string, value: string): void {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}

export function setText(element: Element, value: string): void {
  if (element.textContent !== value) element.textContent = value;
}
