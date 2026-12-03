import type { ReactNode } from "react";

/**
 * Whether React draws anything for a node. It draws nothing for `null`, `undefined` and the
 * booleans (`paid && date`), an empty text shows nothing either, and a list draws something
 * only when one of its entries does (`tags.map(…)` over no tags is `[]`). A part that stands a
 * label over a value, or keeps room for a slot (a mark, an action, a count), asks this first,
 * so it never shows a label over nothing or a gap for nothing, and the caller's fallback shows
 * instead. Zero is something. Server-safe.
 */
export function drawn(node: ReactNode): boolean {
  if (node === null || node === undefined || typeof node === "boolean" || node === "") {
    return false;
  }
  if (Array.isArray(node)) return node.some((entry: ReactNode) => drawn(entry));
  return true;
}
