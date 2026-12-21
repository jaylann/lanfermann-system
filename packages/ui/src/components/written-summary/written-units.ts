/**
 * How a written text is cut into the units that appear one after another, and when each does:
 * the pure part of `written-summary.tsx`, without React or a browser, so it can be tested.
 *
 * A unit is a word with the white space before it, or a whole callout. The space stays with
 * its word, so a line breaks exactly where it would without the cut.
 */

/** One thing that appears at once. `part` is the index of the part it came from. */
export type WrittenUnit =
  { kind: "word"; key: string; text: string } | { kind: "callout"; key: string; part: number };

/** The parts of one paragraph as far as the cut needs them: running text, or something else. */
export type UnitSource = string | object;

/** A paragraph's parts as units, in reading order. Empty strings give none. */
export function unitsOf(parts: readonly UnitSource[], paragraph: number): WrittenUnit[] {
  const units: WrittenUnit[] = [];
  parts.forEach((part, at) => {
    if (typeof part !== "string") {
      units.push({ kind: "callout", key: `${paragraph}-${at}`, part: at });
      return;
    }
    let n = 0;
    for (const match of part.matchAll(/\s*\S+|\s+$/g)) {
      units.push({ kind: "word", key: `${paragraph}-${at}-${n}`, text: match[0] });
      n += 1;
    }
  });
  return units;
}

/** How many steps a callout takes: its landing is read, so the words after it wait a little. */
export const CALLOUT_STEPS = 3;

/** One word waits this long for the one before it (ms). */
export const WORD_STEP = 32;

/** A text that is pressed is written within this span (ms), however long it is. */
export const PRESSED_SPAN = 2400;

export type Pace = "steady" | "pressed";

/**
 * When each unit of a whole text begins to appear, in ms from the start. `steady` keeps
 * `WORD_STEP` between words whatever the length; `pressed` keeps it for a short text and
 * shortens it for a long one, so the last word begins within `PRESSED_SPAN`.
 */
export function unitDelays(units: readonly WrittenUnit[], pace: Pace): number[] {
  const starts: number[] = [];
  let steps = 0;
  for (const unit of units) {
    starts.push(steps);
    steps += unit.kind === "callout" ? CALLOUT_STEPS : 1;
  }
  const last = starts.at(-1) ?? 0;
  const step =
    pace === "pressed" && last > 0 ? Math.min(WORD_STEP, PRESSED_SPAN / last) : WORD_STEP;
  return starts.map((start) => Math.round(start * step));
}
