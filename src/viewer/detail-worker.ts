/**
 * The detail layer's worker (docs/design/spec.md, Page: Detail layer): it builds detailed forms off the page's thread, one job a message, by the
 * registry (src/build/form-kinds.ts), and hands each form's buffers back without a copy; asked for the patterned kinds' tile, it draws that, and
 * hands its bytes back so. While the page starts, the same worker is one of its helpers (./helpers.ts). It imports no three.js and nothing that does
 * (src/build/forms.ts), which src/viewer/detail-builds.test.ts holds; Vite builds it as a chunk of its own on the page's own host.
 */
import { FORMS, PATTERN_TILE } from '../build/form-kinds.js';
import { formJob, tileJob, transferables } from '../build/forms.js';
import type { FormJob, FormReply, TileJob, TileReply } from '../build/forms.js';
import '../model/galleries/forms/near.js';
import { handedOver, help } from './help.js';
import type { FromHelper, ToHelper } from './helpers.js';

/** What the worker uses of its global scope: the DOM's types, which this project compiles against, name the page's window instead. */
interface Scope {
  onmessage: ((event: { readonly data: FormJob | TileJob | ToHelper }) => void) | null;
  postMessage(reply: FormReply | TileReply | FromHelper, transfer: Transferable[]): void;
}

const scope = self as unknown as Scope;
scope.onmessage = (event) => {
  const job = event.data;
  if (job === 'hello') {
    scope.postMessage('here', []);
    return;
  }
  if ('ask' in job) {
    help(job).then(
      (answer) => { scope.postMessage({ answer }, handedOver(answer)); },
      (error: unknown) => { scope.postMessage({ failed: String(error) }, []); },
    );
    return;
  }
  const reply = 'tile' in job ? tileJob(job, PATTERN_TILE) : formJob(job, FORMS);
  scope.postMessage(reply, transferables(reply));
};
