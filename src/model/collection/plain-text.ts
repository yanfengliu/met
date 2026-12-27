/**
 * Use the same plain text in the room and on the clickable card. Some titles carry markup and line breaks as the API gives them ("Jousting Armor
 * (<i>Rennzeug</i>) \nand Matching Half-Shaffron"): a line-break tag becomes a space, any other tag-shaped run (`<` and a letter or `/`, up to `>`)
 * goes, keeping the text inside it, and every run of white space becomes one space. The card sets text, never markup, so nothing in a record is ever
 * parsed as HTML.
 */
export function plainText(text: string): string {
  return text.replace(/<br\b[^<>]*>/gi, ' ').replace(/<\/?[a-z][a-z0-9]*\b[^<>]*>/gi, '').replace(/\s+/g, ' ').trim();
}
