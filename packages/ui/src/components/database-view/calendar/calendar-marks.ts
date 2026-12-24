/**
 * Which of a day's entries a month shows: as lines in a wide cell (`fitEntries`), as marks under
 * a narrow one's number (`marksOf`). Pure (`calendar-marks.test.ts`).
 */
import type { DatabaseOption } from "../types";

/**
 * The entries a cell of `rows` lines draws and how many it leaves to „+n weitere“: all where
 * they fit, else one line less, which the count takes. A draft takes a line as well. Those that
 * `keeps` names come first where not all fit, the earliest of them where even they do not, then
 * the day's first; what is shown keeps the day's order.
 */
export function fitEntries<T>(
  entries: readonly T[],
  rows: number,
  drafting: boolean,
  keeps: (entry: T) => boolean,
): { shown: readonly T[]; more: number } {
  const room = Math.max(1, rows - (drafting ? 1 : 0));
  if (entries.length <= room) return { shown: entries, more: 0 };
  const chosen = new Set(entries.filter(keeps).slice(0, room - 1));
  for (const entry of entries) if (chosen.size < room - 1) chosen.add(entry);
  const shown = entries.filter((entry) => chosen.has(entry));
  return { shown, more: entries.length - shown.length };
}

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
 *
 * What the page names comes before all of these: first the one that `keeps` names, then the one
 * that `warns` does. A second one that is kept stands beside it before a red one. A second one
 * that warns is chosen as any other is: the day warns already, and a red one says something else.
 */
export function marksOf<T>(
  entries: readonly T[],
  optionOf: (entry: T) => DatabaseOption | undefined,
  keeps: (entry: T) => boolean,
  warns: (entry: T) => boolean,
): { shown: readonly T[]; more: number } {
  const [first] = entries;
  if (first === undefined || entries.length <= MOST) return { shown: entries, more: 0 };
  const isRed = (entry: T) => optionOf(entry)?.color === "red";
  const lead = entries.find(keeps) ?? entries.find(warns) ?? entries.find(isRed) ?? first;
  if (entries.length - WITH_COUNT >= WIDE_COUNT) {
    return { shown: [lead], more: entries.length - 1 };
  }
  const others = entries.filter((entry) => entry !== lead);
  const beside =
    (warns(lead) ? undefined : others.find(warns)) ??
    others.find(keeps) ??
    (isRed(lead) ? undefined : others.find(isRed)) ??
    others.find((entry) => optionOf(entry)?.id !== optionOf(lead)?.id) ??
    others[0];
  const shown = entries.filter((entry) => entry === lead || entry === beside);
  return { shown, more: entries.length - shown.length };
}
