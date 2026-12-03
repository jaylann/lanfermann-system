import type { ReactNode } from "react";

/**
 * Whether React draws anything for a node. It draws nothing for `null`, `undefined` and the
 * booleans (`paid && date`), and an empty text shows nothing either. A part that stands a label
 * over a value, or keeps room for a slot (a mark, an action), asks this first, so it never shows
 * a label over nothing or a gap for nothing. Zero is something. Server-safe.
 */
export function drawn(node: ReactNode): boolean {
  return node !== null && node !== undefined && typeof node !== "boolean" && node !== "";
}
