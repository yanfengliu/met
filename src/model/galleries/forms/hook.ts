/** Where the form worker leaves the builder of the galleries' works (./near.ts), so that the page's own thread, which never builds one, need not load it. */
import type { FormShape } from '../../../build/forms.js';
import type { FormRecord } from '../../../build/types.js';

export const galleryWorks: { build: ((record: FormRecord) => FormShape) | null } = { build: null };
