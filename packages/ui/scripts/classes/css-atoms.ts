/**
 * A built stylesheet taken apart into its smallest statements, so that two of them can be compared:
 * one selector with one declaration, under the at-rules around it. A bundler that joins two rules
 * into one, or orders a selector list differently, changes no atom.
 */

/** One declaration of one selector, or one at-rule that is a definition of its own. */
export type Atom = {
  /** The at-rules around it, outermost first: `@layer components`, `@media (hover: hover)`. */
  within: string[];
  /** One selector of the rule's list; `@property --x` or `@keyframes x` for a definition. */
  selector: string;
  /** What is declared, `color: red`; the whole body for a definition. */
  declaration: string;
};

/** What a definition begins with: it is compared as a whole. */
const DEFINITION = /^@(?:property|keyframes|font-face)\b/;

/** `text` in pieces, cut at each `separator` that stands in no bracket and no string. */
export function splitAt(text: string, separator: string): string[] {
  const pieces: string[] = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index]!;
    if (char === "\\") index++;
    else if (quote) quote = char === quote ? "" : quote;
    else if (char === '"' || char === "'") quote = char;
    else if ("([{".includes(char)) depth++;
    else if (")]}".includes(char)) depth--;
    else if (char === separator && depth === 0) {
      pieces.push(text.slice(start, index));
      start = index + 1;
    }
  }
  pieces.push(text.slice(start));
  return pieces.map((piece) => piece.trim().replaceAll(/\s+/g, " ")).filter(Boolean);
}

/** Where the bracket that opens at `open` closes, a brace or a parenthesis. */
export function closeOf(css: string, open: number): number {
  const opening = css[open];
  const closing = opening === "(" ? ")" : "}";
  let depth = 0;
  let quote = "";
  for (let index = open; index < css.length; index++) {
    const char = css[index]!;
    if (char === "\\") index++;
    else if (quote) quote = char === quote ? "" : quote;
    else if (char === '"' || char === "'") quote = char;
    else if (char === opening) depth++;
    else if (char === closing && --depth === 0) return index;
  }
  throw new Error("A bracket of the stylesheet is not closed.");
}

/**
 * The atoms of a stylesheet in the order they stand in. It reads what Tailwind's `optimize`
 * writes, where no rule is nested in another any more (an at-rule inside a rule is moved out).
 */
export function atomsOf(css: string): Atom[] {
  const atoms: Atom[] = [];
  const read = (body: string, within: string[]) => {
    let start = 0;
    let quote = "";
    for (let index = 0; index < body.length; index++) {
      const char = body[index]!;
      if (char === "\\") index++;
      else if (quote) quote = char === quote ? "" : quote;
      else if (char === '"' || char === "'") quote = char;
      else if (char === ";") start = index + 1;
      else if (char === "{") {
        const head = body.slice(start, index).trim().replaceAll(/\s+/g, " ");
        const close = closeOf(body, index);
        const inside = body.slice(index + 1, close);
        if (DEFINITION.test(head))
          atoms.push({
            within,
            selector: head,
            declaration: inside.trim().replaceAll(/\s+/g, " "),
          });
        else if (head.startsWith("@")) read(inside, [...within, head]);
        else
          for (const selector of splitAt(head, ","))
            for (const declaration of splitAt(inside, ";"))
              atoms.push({ within, selector, declaration });
        index = close;
        start = close + 1;
      }
    }
  };
  read(css.replaceAll(/\/\*[\s\S]*?\*\//g, ""), []);
  return atoms;
}

/** An atom as one string, to compare by. */
export function keyOf({ within, selector, declaration }: Atom): string {
  return [...within, selector, declaration].join(" | ");
}
