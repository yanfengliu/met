/** Loans without an Open Access API record. Copy factual fields from
 * the public object page, keeping this small hand-checked list separate
 * from catalogue.ts. No photographs or text from the description.
 * See docs/research/aphrodite.md for the two bases and installation date. */
import { CATALOGUE } from './catalogue.js';
import type { CatalogueEntry, PlaceholderEntry } from './types.js';

const url = 'https://www.metmuseum.org/art/collection/search/856959';

export const LOANS: readonly PlaceholderEntry[] = [{
  id: 856959,
  accession: 'L.2023.5',
  title: 'Statue of the Capitoline Aphrodite',
  space: 'greek-galleries',
  department: 'Greek and Roman Art',
  gallery: '153',
  date: '1st–2nd century CE',
  maker: 'Roman',
  medium: 'Marble',
  objectName: 'Statue',
  classification: 'Stone Sculpture',
  publicDomain: false,
  creditLine: 'Xike Jiulu Collection',
  size: { h: 1.98, w: .68, d: .68 },
  sizeFrom: { h: 'dimensions', w: 'dimensions', d: 'dimensions' },
  element: 'Overall',
  kind: 'figure',
  kindFrom: 'name',
  display: 'plinth',
  displayFrom: 'rule',
  colour: '#ded6c9',
  colourFrom: 'medium',
  url,
  source: { url, fetched: '2026-12-22', publication: 'Met object page' },
}];

export const ON_VIEW: readonly CatalogueEntry[] = [...CATALOGUE, ...LOANS];
