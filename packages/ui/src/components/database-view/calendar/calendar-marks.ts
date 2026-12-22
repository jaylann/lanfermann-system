/**
 * Which entries of a day a narrow month shows as marks under its number. Pure
 * (`calendar-marks.test.ts`).
 */
import type { DatabaseOption } from "../types";

/** The marks a cell has room for, and those that stay where a count follows them. */
const MOST = 3;
const WITH_COUNT = 2;
/** From this many entries out of sight on the count has two digits, and one mark gives it room. */
const WIDE_COUNT = 10;

/**
 * The entries a day shows and how many it leaves to „+n“: up to three, all of them. Of more, two
 * stay: the first whose option is `red`, the hue a reader scans for, or, without one, the first;
 * and the first whose option is another. All alike they are the first two. They keep the day's
 * order. Where „+n“ would have two digits only the first of the two named stays.
 */
export function marksOf<T>(
  entries: readonly T[],
  optionOf: (entry: T) => DatabaseOption | undefined,
): { shown: readonly T[]; more: number } {
  const [first] = entries;
  if (first === undefined || entries.length <= MOST) return { shown: entries, more: 0 };
  const lead = entries.find((entry) => optionOf(entry)?.color === "red") ?? first;
  if (entries.length - WITH_COUNT >= WIDE_COUNT) {
    return { shown: [lead], more: entries.length - 1 };
  }
  const beside =
    entries.find((entry) => optionOf(entry)?.id !== optionOf(lead)?.id) ??
    entries.find((entry) => entry !== lead);
  const shown = entries.filter((entry) => entry === lead || entry === beside);
  return { shown, more: entries.length - shown.length };
}
