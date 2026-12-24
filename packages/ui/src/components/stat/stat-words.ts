import { Fragment, isValidElement, type ReactNode } from "react";

/**
 * Whether words stand in a figure's place: „Noch nichts gezählt“, „keine Messwerte“. A text that
 * holds a digit is a figure, which must not break over two lines („1.284 €“ would read as two),
 * and so is what cannot be read here: a component that writes its own text (a `RollingNumber`).
 * Server-safe.
 */
export function isWords(node: ReactNode): boolean {
  const text = textIn(node);
  return text !== undefined && /\p{L}/u.test(text) && !/\p{Nd}/u.test(text);
}

/** The text of a node made of text and plain elements, and `undefined` with anything else in it. */
function textIn(node: ReactNode): string | undefined {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number" || typeof node === "bigint") {
    return String(node);
  }
  if (Array.isArray(node)) {
    let text = "";
    for (const entry of node as ReactNode[]) {
      const part = textIn(entry);
      if (part === undefined) return undefined;
      text += part;
    }
    return text;
  }
  if (!isValidElement<{ children?: ReactNode }>(node)) return undefined;
  if (typeof node.type !== "string" && node.type !== Fragment) return undefined;
  return textIn(node.props.children);
}
