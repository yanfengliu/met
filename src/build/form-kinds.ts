/**
 * The registry of detailed forms (docs/design/spec.md, Page: Detail layer): every kind a step's `DetailForm` record may name, and the builder that makes
 * its form (./forms.ts `FormBuilder`). The form worker (src/viewer/detail-worker.ts) imports it, so a builder imports no three.js and nothing that
 * does, and builds from its record alone. No object has a detailed form yet: the first consumer adds its kind here.
 */
import type { FormRegistry } from './forms.js';

export const FORMS: FormRegistry = Object.freeze({});
