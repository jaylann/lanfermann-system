import type { ReactNode } from "react";

import { drawn } from "@/internal/drawn";

/**
 * One fact of a `DescriptionList` or a `DescriptionGrid` given as data (`items`), so that one
 * list of facts can be drawn by either.
 */
export type DescriptionItem = {
  /** What the value is: „Kunde“, „Fällig am“. A few words, no colon. */
  term: ReactNode;
  /**
   * The value. A fact whose value is `null`, `undefined`, `false` or an empty text (`paid &&
   * date`, a field nobody filled in) is left out, label and all, so a pane never shows a label
   * over nothing. Zero is a value and stays.
   */
  details: ReactNode;
  /**
   * In a `DescriptionList`, something to do with the value at the end of its row: a
   * `CopyButton` for a number someone will paste elsewhere, a link to the record. A
   * `DescriptionGrid` has no room for it and leaves it out.
   */
  action?: ReactNode;
  /**
   * In a `DescriptionGrid`, the whole row: for a value too long for half of it (an address, an
   * id, a sentence). It breaks where it must. A list's rows are whole already.
   */
  wide?: boolean;
  /**
   * What tells the fact apart from the others, as React's key. Without one its place in `items`
   * does; give one where facts come and go above an action that keeps a state (a `CopyButton`
   * that has just copied).
   */
  id?: string;
};

/** The facts of `items` that have a value, each with its key. Server-safe. */
export function shownItems(
  items: readonly DescriptionItem[],
): { key: string; item: DescriptionItem }[] {
  // The key of a fact without an id is its place in the whole list, not among those shown, so a
  // fact that empties keeps the others' keys. The prefixes keep an id from meeting a place.
  return items.flatMap((item, index) =>
    drawn(item.details)
      ? [{ key: item.id === undefined ? `at:${index}` : `id:${item.id}`, item }]
      : [],
  );
}
