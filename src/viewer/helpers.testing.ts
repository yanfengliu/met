/** A helper (./helpers.ts) in the same thread, for tests: it answers as the page's worker does, by structured clone with its buffers handed over. */
import { handedOver, help } from './help.js';
import type { FromHelper, Helper, ToHelper } from './helpers.js';

/** `works`; is `absent`, as a worker whose module never loads; or `fails` at its second question, after answering one. */
export type Faring = 'works' | 'absent' | 'fails';

export class LocalHelper implements Helper {
  onmessage: ((event: { readonly data: FromHelper }) => void) | null = null;
  onerror: ((event: { readonly message?: string }) => void) | null = null;
  ended = false;
  /** What it was asked, in order. */
  readonly asked: string[] = [];

  constructor(private readonly faring: Faring) {}

  postMessage(message: ToHelper): void {
    if (this.faring === 'absent') return;
    if (message === 'hello') {
      setTimeout(() => this.onmessage?.({ data: 'here' }), 0);
      return;
    }
    this.asked.push(message.ask);
    if (this.faring === 'fails' && this.asked.length > 1) {
      setTimeout(() => this.onerror?.({ message: 'no memory' }), 0);
      return;
    }
    void help(structuredClone(message)).then((answer) => {
      const data: FromHelper = structuredClone({ answer }, { transfer: handedOver(answer) });
      // One that was let go is not heard.
      setTimeout(() => { if (!this.ended) this.onmessage?.({ data }); }, 0);
    });
  }

  terminate(): void {
    this.ended = true;
  }
}
