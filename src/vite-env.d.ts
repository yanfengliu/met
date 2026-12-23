/** What Vite tells the page's modules of itself: whether it serves them for development. */
interface ImportMeta {
  readonly env: { readonly DEV: boolean };
}
