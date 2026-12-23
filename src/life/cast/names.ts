/** What the names of parts say (./parts.ts makes them): a kind, the piece and what varies, with dots between, as in `top.shirtM.checks`. */

/** Which sheet a part is drawn on; several parts may share one, and some have none. */
export function sheetOf(name: string): string | undefined {
  const [kind = '', piece = ''] = name.split('.');
  if (kind === 'shoes') return `shoes.${piece}`;
  if (kind === 'bottom') return `bottom.${piece}`;
  return kind === 'head' || kind === 'hair' || kind === 'top' ? name : undefined;
}

/** Names that are made together: the same piece of cloth in several prints, what is strapped over it, and hair that falls over it. */
export function workOf(name: string): string {
  const [kind = '', piece = '', third = ''] = name.split('.');
  if (kind === 'top') return `top.${piece}`;
  if (kind === 'bag' || (kind === 'hair' && third !== '')) return `top.${third}`;
  if (kind === 'shoes' || kind === 'bottom') return `${kind}.${piece}`;
  return name;
}
