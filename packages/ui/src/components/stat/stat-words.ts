import { Fragment, isValidElement, type ReactNode } from "react";

import { Masked } from "@/components/masked/masked";

/**
 * Whether words stand in a figure's place: „Noch nichts gezählt“, „keine Messwerte“. A text that
 * holds a digit is a figure, which must not break over two lines („1.284 €“ would read as two),
 * and so is what cannot be read here: a component that writes its own text (a `RollingNumber`).
 * Server-safe.
 */
export function isWords(node: ReactNode): boolean {
  const text = textIn(node);
  return text !== undefined && /\p{Letter}/u.test(text) && !/\p{Decimal_Number}/u.test(text);
}

/**
 * The text of a node made of text and plain elements, also behind a `Masked` („Elektro Wagner“, a
 * name that can be hidden), and `undefined` with anything else in it.
 */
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
  if (typeof node.type !== "string" && node.type !== Fragment && node.type !== Masked) {
    return undefined;
  }
  return textIn(node.props.children);
}
