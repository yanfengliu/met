/**
 * The page's helpers while it starts: workers that take one question at a time (./help.ts), in the order they are asked. A helper says when it is there, since loading
 * one can take longer than the work, and is given nothing before. When the page has done what only it can do, it answers what nobody has begun itself, the last asked
 * first (`finish`): so helpers save time and never cost any, and a page without them, or whose helpers fail, starts the same museum.
 */
import type { Answer, Kind, Question, Work } from './help.js';

/** What a helper is told: that it is wanted, then its questions. */
export type ToHelper = 'hello' | Question;
/** What it says: that it is there, then its answers, or why it has none. */
export type FromHelper = 'here' | { readonly answer: Answer } | { readonly failed: string };

/** What this module uses of a worker. */
export interface Helper {
  onmessage: ((event: { readonly data: FromHelper }) => void) | null;
  onerror: ((event: { readonly message?: string }) => void) | null;
  postMessage(message: ToHelper): void;
  terminate(): void;
}

interface Asked {
  readonly question: Question;
  readonly tell: (answer: Answer) => void;
  readonly fail: (error: unknown) => void;
}

/** Lets the messages that came while the page was busy be heard. A timer would hold it 4 ms. */
export function turn(): Promise<void> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });
}

export class Helpers {
  private readonly waiting: Asked[] = [];
  private readonly idle: Helper[] = [];
  private readonly busy = new Map<Helper, Asked>();
  private readonly all = new Set<Helper>();
  private heard: (() => void) | null = null;
  private building = true;

  /** Starts `count` helpers. `here` answers on the page's own thread. */
  constructor(count: number, start: () => Helper, private readonly here: (question: Question) => Promise<Answer>) {
    for (let i = 0; i < count; i += 1) {
      try {
        this.greet(start());
      } catch {
        // A page whose policy forbids workers still has its own thread.
        return;
      }
    }
  }

  /** Puts a question to whoever is free first. */
  ask<K extends Kind>(ask: K, of: Work[K]['of']): Promise<Work[K]['answer']> {
    const answer = new Promise<Answer>((tell, fail) => { this.waiting.push({ question: { ask, of } as Question, tell, fail }); });
    this.deal();
    return answer;
  }

  /**
   * The page needs the light before it can mount the viewer. If the download missed the first finish, do it here.
   * Queuing it with the remaining textures would wait forever without helpers, as the page finishes those after mounting.
   */
  duringBuild<K extends Kind>(ask: K, of: Work[K]['of']): Promise<Work[K]['answer']> {
    return this.building ? this.ask(ask, of) : this.here({ ask, of } as Question);
  }

  /** Answers on the page's thread what no helper has begun, and resolves once every question asked is answered. */
  async finish(): Promise<void> {
    for (;;) {
      await turn();
      const next = this.waiting.pop();
      if (next !== undefined) await this.here(next.question).then(next.tell, next.fail);
      else if (this.busy.size === 0) {
        this.building = false;
        return;
      }
      else await new Promise<void>((resolve) => { this.heard = resolve; });
    }
  }

  /** Lets the helpers go. What they had not answered is asked again of the page (`finish`). */
  dismiss(): void {
    for (const helper of [...this.all]) this.lose(helper);
  }

  private greet(helper: Helper): void {
    this.all.add(helper);
    helper.onmessage = ({ data }) => {
      const asked = this.busy.get(helper);
      this.busy.delete(helper);
      if (data === 'here' || 'answer' in data) {
        if (data !== 'here') asked?.tell(data.answer);
        this.idle.push(helper);
        this.deal();
      } else {
        // The page answers this one, and says what is wrong if it cannot either.
        if (asked !== undefined) this.waiting.push(asked);
        this.lose(helper);
      }
      this.wake();
    };
    helper.onerror = () => { this.lose(helper); };
    helper.postMessage('hello');
  }

  private deal(): void {
    while (this.waiting.length > 0) {
      const helper = this.idle.pop();
      if (helper === undefined) return;
      const next = this.waiting.shift();
      if (next === undefined) return;
      this.busy.set(helper, next);
      helper.postMessage(next.question);
    }
  }

  private lose(helper: Helper): void {
    helper.terminate();
    this.all.delete(helper);
    const at = this.idle.indexOf(helper);
    if (at >= 0) this.idle.splice(at, 1);
    const asked = this.busy.get(helper);
    this.busy.delete(helper);
    if (asked !== undefined) this.waiting.push(asked);
    this.wake();
  }

  private wake(): void {
    const { heard } = this;
    this.heard = null;
    heard?.();
  }
}
