/**
 * The detail layer's worker (docs/design/spec.md, Page: Detail layer): it builds detailed forms off the page's thread, one job a message, by the
 * registry (src/build/form-kinds.ts), and hands each form's buffers back without a copy; asked for the patterned kinds' tile, it draws that, and
 * hands its bytes back so. It imports no three.js and nothing that does (src/build/forms.ts), which src/viewer/detail-builds.test.ts holds; Vite
 * builds it as a chunk of its own on the page's own host.
 */
import { carving } from '../model/collection/sculpture/form.js';
import type { CarveJob, CarveResult } from './first-model.js';
import { FORMS, PATTERN_TILE } from '../build/form-kinds.js';
import { formJob, tileJob, transferables } from '../build/forms.js';
import type { FormJob, FormReply, TileJob, TileReply } from '../build/forms.js';

/** What the worker uses of its global scope: the DOM's types, which this project compiles against, name the page's window instead. */
interface Scope {
  onmessage: ((event: { readonly data: FormJob | TileJob | CarveJob }) => void) | null;
  postMessage(reply: FormReply | TileReply | CarveResult, transfer: Transferable[]): void;
}

const scope = self as unknown as Scope;
scope.onmessage = (event) => {
  const job = event.data;
  // Send one receipt and work through the full batch while the page is
  // busy with the building. Loading the worker is not a receipt.
  if ('distant' in job) {
    scope.postMessage('started', []);
    const forms = job.distant.map(r => carving(r, false));
    const transfer = forms.flatMap(f => [f.position, f.normal, f.index, f.colour, f.finish].map(a => a.buffer as ArrayBuffer));
    scope.postMessage(forms, transfer);
    return;
  }
  const reply = 'tile' in job ? tileJob(job, PATTERN_TILE) : formJob(job, FORMS);
  scope.postMessage(reply, transferables(reply));
};
