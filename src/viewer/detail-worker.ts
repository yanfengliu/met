/**
 * The detail layer's worker (docs/design/spec.md, Page: Detail layer): it builds detailed forms off the page's thread, one job a message, by the
 * registry (src/build/form-kinds.ts), and hands each form's buffers back without a copy. It imports no three.js and nothing that does
 * (src/build/forms.ts), which src/viewer/detail-builds.test.ts holds; Vite builds it as a chunk of its own on the page's own host.
 */
import { FORMS } from '../build/form-kinds.js';
import { formJob, transferables } from '../build/forms.js';
import type { FormJob, FormReply } from '../build/forms.js';

/** What the worker uses of its global scope: the DOM's types, which this project compiles against, name the page's window instead. */
interface Scope {
  onmessage: ((event: { readonly data: FormJob }) => void) | null;
  postMessage(reply: FormReply, transfer: Transferable[]): void;
}

const scope = self as unknown as Scope;
scope.onmessage = (event) => {
  const reply = formJob(event.data, FORMS);
  scope.postMessage(reply, transferables(reply));
};
