/**
 * Page chrome styles, injected once at boot. Plain CSS; the layout is checked at 1280x720 and 390x844 by tests/e2e/layout.spec.ts.
 */
const CSS = /* css */ `
:root {
  --met-panel: rgba(20, 21, 24, 0.9);
  --met-panel-solid: #16171a;
  --met-line: rgba(255, 255, 255, 0.14);
  --met-text: #f2efe8;
  --met-dim: #b9b4aa;
  --met-accent: #e0b25c;
  --met-accent-ink: #1b1508;
  --met-strip-h: 54px;
  color-scheme: dark;
}
.met-app { position: fixed; inset: 0; overflow: hidden; font: 14px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: var(--met-text); }
.met-viewport { position: absolute; inset: 0; }
.met-viewport canvas { display: block; width: 100%; height: 100%; touch-action: none; outline: none; }
.met-noui .met-ui { display: none; }
.met-ui button { font: inherit; color: inherit; }
.met-button {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  min-width: 40px; height: 40px; padding: 0 10px; border-radius: 8px;
  border: 1px solid var(--met-line); background: rgba(255, 255, 255, 0.06); cursor: pointer;
}
.met-button:hover { background: rgba(255, 255, 255, 0.13); }
.met-button:focus-visible, .met-gallery:focus-visible, .met-ui input:focus-visible { outline: 2px solid var(--met-accent); outline-offset: 2px; }
.met-button[aria-pressed="true"] { background: var(--met-accent); color: var(--met-accent-ink); border-color: var(--met-accent); }
.met-button svg { width: 20px; height: 20px; fill: currentColor; flex: none; }
.met-icon { padding: 0; width: 40px; }

.met-menus { position: absolute; top: 12px; right: 12px; display: flex; gap: 8px; z-index: 3; }
/* Panels anchor to the whole group's right edge (its containing block), so a panel opened from the left button still fits a narrow screen. */
.met-menu { position: static; }
.met-menu > .met-button { background: var(--met-panel); backdrop-filter: blur(8px); }
.met-panel {
  position: absolute; top: 48px; right: 0; width: min(330px, calc(100vw - 24px));
  max-height: calc(100vh - var(--met-strip-h) - 84px); overflow-y: auto; box-sizing: border-box;
  padding: 8px; border-radius: 10px; border: 1px solid var(--met-line);
  background: var(--met-panel-solid); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
}
.met-panel[hidden] { display: none; }
.met-panel h2, .met-panel .met-heading { margin: 10px 8px 4px; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--met-dim); }
.met-panel > h2:first-child { margin-top: 4px; }
.met-gallery {
  display: block; width: calc(100% - 12px); padding: 8px; margin: 6px; border-radius: 6px; border: 1px solid var(--met-line);
  color: inherit; background: rgba(255,255,255,0.07); font: inherit; cursor: pointer; color-scheme: dark;
}
.met-item {
  display: flex; width: 100%; align-items: baseline; justify-content: space-between; gap: 12px; text-align: left;
  padding: 9px 10px; border: 0; border-radius: 7px; background: transparent; cursor: pointer;
}
.met-item:hover, .met-item:focus-visible { background: rgba(255, 255, 255, 0.1); outline: none; }
.met-item:disabled { color: var(--met-dim); opacity: 0.6; cursor: default; background: transparent; }
.met-item[aria-pressed="true"] { color: var(--met-accent); }
.met-row { display: flex; align-items: center; gap: 10px; padding: 6px 8px; flex-wrap: wrap; }
.met-row input[type="range"] { flex: 1 1 140px; min-width: 120px; accent-color: var(--met-accent); }
.met-row output { min-width: 52px; text-align: right; font-variant-numeric: tabular-nums; color: var(--met-dim); }

/* The walk strip at the bottom right, holding the Walk toggle (src/ui/walk-strip.ts). */
.met-strip {
  position: absolute; right: 12px; bottom: 12px; z-index: 2; box-sizing: border-box; display: flex; gap: 8px; padding: 6px;
  background: var(--met-panel); backdrop-filter: blur(10px); border: 1px solid var(--met-line); border-radius: 10px;
}
.met-walk { padding: 0 12px 0 8px; }
.met-walk-status {
  position: absolute; top: 12px; left: 12px; z-index: 3; box-sizing: border-box; max-width: min(460px, calc(100vw - 210px));
  padding: 8px 12px; border-radius: 8px; background: var(--met-panel); backdrop-filter: blur(8px); border: 1px solid var(--met-line);
  font-size: 13px; line-height: 1.35; color: var(--met-text); pointer-events: none;
}
.met-walk-status[hidden], .met-time-note[hidden] { display: none; }
/* Says that the museum's time is held, over the strip's line at the bottom. */
.met-time-note {
  position: absolute; left: 50%; bottom: calc(var(--met-strip-h) + 24px); transform: translateX(-50%); z-index: 1; box-sizing: border-box;
  width: max-content; max-width: calc(100vw - 24px); padding: 7px 12px; border-radius: 8px; background: var(--met-panel); backdrop-filter: blur(8px);
  border: 1px solid var(--met-line); font-size: 13px; line-height: 1.35; color: var(--met-text); pointer-events: none; text-wrap: balance;
}
/* The crosshair marks the eye's ray at the centre of the walking view; gold while a door or an artwork is within reach of it. */
.met-crosshair { position: absolute; left: 50%; top: 50%; width: 16px; height: 16px; margin: -8px 0 0 -8px; z-index: 1; pointer-events: none; }
.met-crosshair[hidden] { display: none; }
.met-crosshair::before, .met-crosshair::after {
  content: ''; position: absolute; border-radius: 1px; background: rgba(255, 255, 255, 0.92); box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.55);
}
.met-crosshair::before { left: 7px; top: 0; width: 2px; height: 16px; }
.met-crosshair::after { left: 0; top: 7px; width: 16px; height: 2px; }
.met-crosshair[data-target]::before, .met-crosshair[data-target]::after { background: var(--met-accent); }
/* The door prompt, centred 16 px under the crosshair: inside the band x = centre ± 160 px, y = centre - 8 px to + 80 px, which the label card keeps out of. */
.met-door-prompt {
  position: absolute; left: 50%; top: calc(50% + 16px); transform: translateX(-50%); z-index: 1; box-sizing: border-box; max-width: 300px;
  padding: 4px 10px; border-radius: 6px; background: var(--met-panel); border: 1px solid var(--met-line);
  font-size: 13px; font-weight: 600; line-height: 1.35; white-space: nowrap; color: var(--met-text); pointer-events: none;
}
.met-door-prompt[hidden] { display: none; }
/* The floor picker: a column at the left, centred on the canvas; open menu panels (z-index 3) cover it on a narrow screen. */
.met-floors {
  position: absolute; left: 12px; top: 50%; transform: translateY(-50%); z-index: 2;
  display: flex; flex-direction: column; gap: 4px; padding: 4px; border-radius: 10px;
  background: var(--met-panel); backdrop-filter: blur(8px); border: 1px solid var(--met-line);
}
.met-floors[hidden] { display: none; }
.met-floor { min-width: 66px; height: 34px; padding: 0 8px; }

.met-error {
  position: absolute; left: 16px; right: 16px; top: 16px; z-index: 5; margin: 0; padding: 14px 16px; border-radius: 10px;
  background: #3a1514; color: #ffd9d4; border: 1px solid #a3433b; white-space: pre-wrap; font: 13px/1.4 ui-monospace, Consolas, monospace;
}

@media (max-width: 640px) {
  .met-icon { width: 40px; }
  .met-walk-status { font-size: 12px; padding: 6px 9px; }
  .met-strip { right: 8px; bottom: 8px; padding: 5px; }
  .met-floors { left: 8px; gap: 3px; padding: 3px; }
  .met-floor { min-width: 58px; height: 32px; padding: 0 6px; font-size: 13px; }
}

/*
 * The artwork's card (src/ui/art-card.ts): at the bottom left above the walk strip (which stands 12 px off the bottom), and in the orbit view clear of
 * the floor picker (--met-floors-w, src/ui/ui.ts). Walking, where it could reach the middle of the view, it keeps under the crosshair (16 px) and under
 * the door prompt's place: the band from the crosshair down to 80 px under the centre.
 */
.met-art-card {
  position: absolute; left: 12px; bottom: calc(var(--met-strip-h) + 24px); z-index: 2; box-sizing: border-box;
  width: min(360px, calc(100vw - 24px)); max-height: calc(100% - var(--met-strip-h) - 76px); overflow-y: auto;
  padding: 10px 12px; border-radius: 10px; border: 1px solid var(--met-line);
  background: var(--met-panel); backdrop-filter: blur(8px); font-size: 13px; line-height: 1.35;
}
.met-art-card[hidden] { display: none; }
.met-floors:not([hidden]) ~ .met-art-card { left: calc(var(--met-floors-w) + 24px); width: min(360px, calc(100vw - var(--met-floors-w) - 36px)); }
.met-art-title { margin: 0 0 3px; font-size: 15px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.met-art-line { margin: 0; overflow-wrap: anywhere; }
.met-art-dim { color: var(--met-dim); }
.met-art-foot { margin: 6px 0 0; display: flex; flex-wrap: wrap; gap: 2px 12px; align-items: baseline; font-size: 12px; }
.met-art-link { color: var(--met-accent); text-underline-offset: 2px; }
.met-art-link:focus-visible { outline: 2px solid var(--met-accent); outline-offset: 2px; border-radius: 2px; }
.met-art-credit { color: var(--met-dim); }
.met-art-hint { margin: 6px 0 0; font-size: 12px; }
@media (max-width: 1000px) {
  .met-crosshair:not([hidden]) ~ .met-art-card { max-height: calc(50% - 88px - var(--met-strip-h) - 24px); }
}
@media (max-width: 640px) {
  .met-art-card { left: 8px; width: calc(100vw - 16px); bottom: calc(var(--met-strip-h) + 16px); padding: 8px 10px; font-size: 12px; }
  .met-floors:not([hidden]) ~ .met-art-card { left: calc(var(--met-floors-w) + 16px); width: calc(100vw - var(--met-floors-w) - 24px); }
  .met-crosshair:not([hidden]) ~ .met-art-card { max-height: calc(50% - 88px - var(--met-strip-h) - 16px); }
  .met-art-title { font-size: 14px; }
}

/* Keep the space between buttons open for a second finger to look around. */
.met-touch {
  position: absolute; inset: 0; pointer-events: none;
  --key: clamp(48px, 14vw, 58px);
  --gap: 8px;
  --edge: max(16px, env(safe-area-inset-bottom));
}
.met-arrows, .met-actions {
  position: absolute; z-index: 2; display: grid; gap: var(--gap); pointer-events: none;
}
.met-arrows { left: max(14px, env(safe-area-inset-left)); bottom: var(--edge); grid-template-columns: repeat(3, var(--key)); }
.met-arrows > :first-child { grid-column: 2; }
.met-arrows > :nth-child(2) { grid-column: 1; }
.met-actions {
  right: max(14px, env(safe-area-inset-right)); bottom: calc(var(--edge) + var(--key) + var(--gap)); grid-auto-flow: column;
}
.met-ui .met-touch-key {
  display: grid; place-items: center; box-sizing: border-box; width: var(--key); height: var(--key); padding: 0;
  color: white; font-size: 13px; font-weight: 600; border-radius: 50%;
  background: rgba(16, 18, 22, 0.44); border: 1px solid rgba(255, 255, 255, 0.6);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18), inset 0 0 0 1px rgba(0, 0, 0, 0.08);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7); pointer-events: auto; cursor: pointer;
  touch-action: none; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none;
}
.met-touch-key svg { width: 52%; fill: none; stroke: currentColor; stroke-width: 2.8; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
.met-ui .met-touch-key.met-door-prompt {
  width: auto; height: 46px; padding: 0 22px; border-radius: 24px; background: rgba(16, 18, 22, 0.72); border-color: var(--met-accent);
}
.met-ui .met-touch-key[hidden] { display: none; }
.met-ui .met-touch-key:active, .met-ui .met-touch-key[aria-pressed="true"] {
  background: rgba(240, 192, 99, 0.85); color: var(--met-accent-ink); border-color: #ffe2a6; text-shadow: none;
}
.met-touch-key:focus-visible { outline: 2px solid var(--met-accent); outline-offset: 2px; }
.met-touch:not([hidden]) ~ .met-strip {
  right: max(14px, env(safe-area-inset-right)); bottom: max(16px, env(safe-area-inset-bottom));
}
.met-touch-key, .met-walk { -webkit-tap-highlight-color: transparent; }
.met-touch:not([hidden]) ~ .met-walk-status { z-index: 2; max-width: min(390px, calc(100vw - 100px)); text-wrap: balance; }
.met-touch:not([hidden]) ~ .met-art-card { top: 68px; bottom: auto; max-height: calc(50% - 86px); }
/* Short landscape screens have more room beside the crosshair than above it. */
@media (orientation: landscape) and (max-height: 500px) {
  .met-touch:not([hidden]) ~ .met-art-card {
    top: 12px; width: min(360px, calc(50% - 32px)); max-height: calc(100% - 148px - max(16px, env(safe-area-inset-bottom)));
  }
  .met-touch:not([hidden]) ~ .met-walk-status:has(~ .met-art-card:not([hidden])) { left: 50%; max-width: calc(50% - 90px); }
  .met-touch:not([hidden]) ~ .met-art-card:not([hidden]) ~ .met-page-name { visibility: hidden; }
}

/*
 * The title block and the page's name (src/ui/intro.ts), at the top left, where the opening view has sky; neither takes pointer input, so a drag that
 * starts on either turns the view. The block steps aside while a View panel is open, and stands clear of the floor picker beside it on a short screen.
 * The name yields its corner to the walk status line, and on a short touch screen to the artwork's card.
 */
.met-intro {
  position: absolute; top: 12px; left: 12px; z-index: 1; box-sizing: border-box; width: min(420px, calc(100vw - 96px));
  padding: 12px 16px 13px; border-radius: 10px; border: 1px solid var(--met-line); background: var(--met-panel); backdrop-filter: blur(8px);
  pointer-events: none; animation: met-intro-in 0.6s ease-out 0.2s both;
}
.met-intro[hidden], .met-page-name[hidden] { display: none; }
.met-intro[data-still] { animation: none; }
.met-menus:has(.met-panel:not([hidden])) ~ .met-intro { visibility: hidden; }
.met-intro-title { margin: 0 0 4px; font-size: 22px; font-weight: 600; line-height: 1.2; letter-spacing: 0.01em; }
.met-intro-line { margin: 0; font-size: 14px; line-height: 1.4; }
.met-intro-hint { margin-top: 8px; font-size: 13px; color: var(--met-dim); }
.met-page-name {
  position: absolute; top: 12px; left: 12px; z-index: 1; margin: 0; padding: 4px 9px; border-radius: 7px;
  background: rgba(20, 21, 24, 0.62); font-size: 13px; font-weight: 600; line-height: 1.35; letter-spacing: 0.02em; pointer-events: none;
}
.met-walk-status:not([hidden]) ~ .met-page-name { visibility: hidden; }
@keyframes met-intro-in { from { opacity: 0; transform: translateY(-6px); } }
@media (prefers-reduced-motion: reduce) {
  .met-intro { animation: none; }
}
@media (max-height: 540px) {
  .met-intro { left: calc(var(--met-floors-w) + 24px); width: min(420px, calc(100vw - var(--met-floors-w) - 100px)); }
}
@media (max-width: 640px) {
  .met-intro { padding: 10px 12px 11px; }
  .met-intro-title { font-size: 20px; }
  .met-intro-line { font-size: 13px; }
  .met-intro-hint { font-size: 12px; }
}
`;

/** Installs the page styles once; later calls do nothing. Call before measuring any element. */
export function installStyles(): void {
  if (document.head.querySelector('style[data-met="ui"]') !== null) return;
  const style = document.createElement('style');
  style.dataset['met'] = 'ui';
  style.textContent = CSS;
  document.head.appendChild(style);
}
