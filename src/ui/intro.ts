/**
 * The title block and the page's name (docs/design/spec.md, First load: Title block). On a load that names no place, the block at the top left says
 * what the page is, that it is unofficial, and what to do, in words true for a mouse and a finger; it leaves at the user's first move or choice
 * (`leave`, wired in src/ui/ui.ts and src/main.ts), and the page's name stays small in its corner, which no control uses at either size or in either
 * mode. Neither takes pointer input, so a drag that starts on the block turns the view (src/ui/styles.ts); `still` draws the block without its fade.
 */
import { el } from './dom.js';

/** The page's name, the block's heading and the small name after it. */
export const PAGE_NAME = 'The Met Fifth Avenue';

export class Intro {
  /** The block: the name, what the page is, and what to do. */
  readonly block: HTMLElement;
  /** The page's name, small, shown whenever the block is not. */
  readonly name: HTMLElement;

  constructor(show: boolean, still: boolean) {
    const heading = el('h1', { className: 'met-intro-title', text: PAGE_NAME, attrs: { id: 'met-intro-title' } });
    this.block = el('section', { className: 'met-intro', testid: 'intro', attrs: { 'aria-labelledby': 'met-intro-title' } }, [
      heading,
      el('p', { className: 'met-intro-line', text: 'An unofficial procedural 3D model of The Metropolitan Museum of Art’s Fifth Avenue building, made independently of the museum.' }),
      el('p', { className: 'met-intro-line met-intro-hint', text: 'Drag to look around, open View for places to visit, or press Walk to go in on foot.' }),
    ]);
    if (still) this.block.dataset['still'] = '';
    this.name = el('p', { className: 'met-page-name', testid: 'page-name', text: PAGE_NAME });
    this.block.hidden = !show;
    this.name.hidden = show;
  }

  /** Whether the block is up. */
  get shown(): boolean {
    return !this.block.hidden;
  }

  /** The block leaves for good, and the small name shows; later calls do nothing. */
  leave(): void {
    if (this.block.hidden) return;
    this.block.hidden = true;
    this.name.hidden = false;
  }
}
