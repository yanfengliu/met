/**
 * The loading line (docs/design/spec.md, First load): `index.html` holds it, so that it is there before any of the page's code, in the place the title block takes
 * with the first picture. The bar tells how much of the page's own work is done, the model's steps and then the driver's programs, and never runs ahead of it.
 */

/** The bar's share for the model; the rest is the driver's. */
const MODEL = 0.8;

export class Loading {
  private readonly line = document.getElementById('met-loading');
  private readonly bar = this.line?.querySelector<HTMLElement>('i') ?? null;

  /** This share of the model's steps is there. */
  built(share: number): void {
    this.fill(MODEL * share);
  }

  /** The model is there, and this share of what the driver makes for the first picture. */
  linked(share: number): void {
    this.fill(MODEL + (1 - MODEL) * share);
  }

  /** The first picture is drawn, or there will be none. */
  done(): void {
    this.line?.remove();
  }

  private fill(share: number): void {
    this.bar?.style.setProperty('transform', `scaleX(${share.toFixed(3)})`);
  }
}
