/**
 * What assistive tech reads of a part's server markup, for tests: its text, without what stands
 * under `aria-hidden="true"`. Text is joined as a browser joins inline text when it names a
 * control from its content, without a space between two elements („DL“ and „Dev Login“ read
 * „DLDev Login“), then its runs of white space are made one. Not a full computation of an
 * accessible name: it knows no `aria-label`, no roles and no styles (a `sr-only` text is read, as
 * it is meant to be). The stories check the browser's own names.
 */
export function spokenText(html: string): string {
  // Each open element, and whether it hides what it holds.
  const open: boolean[] = [];
  let text = "";
  for (const [, close, tag, attributes, self, words] of html.matchAll(MARKUP)) {
    if (words !== undefined) {
      if (!open.includes(true)) text += decode(words);
    } else if (tag === undefined) {
      // A comment says nothing.
      continue;
    } else if (close) {
      open.pop();
    } else if (!self && !VOID.has(tag.toLowerCase())) {
      open.push(/\saria-hidden="true"/.test(attributes ?? ""));
    }
  }
  return text.replace(/\s+/g, " ").trim();
}

/** A comment, a tag (closing, opening or closing itself), or the text between tags. */
const MARKUP = /<!--[\s\S]*?-->|<(\/)?([a-zA-Z][\w-]*)([^>]*?)(\/)?>|([^<]+)/g;

/** Elements that hold nothing and have no closing tag. */
const VOID = new Set([
  "area",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "source",
  "track",
  "wbr",
]);

/** The characters React escapes in text. */
function decode(words: string): string {
  return words
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");
}
