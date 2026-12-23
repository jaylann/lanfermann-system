/**
 * How a written text is cut into the units that appear one after another, and when each does:
 * the pure part of `written-summary.tsx`, without React or a browser, so it can be tested.
 *
 * A unit is a word with the white space before it, or a callout. The space stays with its
 * word, so a line breaks exactly where it would without the cut.
 */

/**
 * One piece of the text. A callout's `part` is the index of the part it came from; it has
 * `words` when it runs on over the lines, and they appear one after another. A word that is
 * `tied` is the punctuation right behind a callout, which stays on its line: `"closing"` where a
 * space or nothing follows it, `"joined"` where the word goes on (the „’“ of „’s“, the comma of
 * „,5“).
 */
export type WrittenUnit =
  | { kind: "word"; key: string; text: string; tied?: "closing" | "joined" }
  | { kind: "callout"; key: string; part: number; words?: string[] };

/** The parts of one paragraph as far as the cut needs them: running text, or a callout. */
export type UnitSource = string | { text?: string };

/**
 * A callout of up to this many characters is one box and stays whole on its line; a longer one
 * runs on with the sentence. By length and not by measuring, so the server's markup is final.
 * Up to here a callout with a mark fits the card on a phone 360px wide (measured, #453).
 */
export const WHOLE_CHARACTERS = 24;

const wordsOf = (text: string): string[] => text.match(/\s*\S+|\s+$/g) ?? [];

/** Punctuation that belongs to what stands before it: it never begins a line. */
const CLOSING = /^[.,;:!?…)\]"'“”‘’«»]+/;

/**
 * How wide the closing marks wider than a comma are, in em, in the library's font; in another
 * one the wash behind them ends a little nearer or further. The place of a mark does not hang
 * on it: that is where the callout's last letter ends.
 */
const WIDTHS: Readonly<Record<string, number>> = {
  "?": 0.47,
  "…": 0.69,
  ")": 0.27,
  "]": 0.27,
  '"': 0.33,
  "“": 0.39,
  "”": 0.39,
  "«": 0.5,
  "»": 0.5,
};
/** A comma, a full stop, a colon, a single quote. */
const NARROW = 0.23;

/** A comma or full stop slips under a quote beside it, by this much. */
const TUCKED = /[“”‘’"»][.,]|[.,…][“”‘’"»]/g;
const TUCK = 0.11;
/** What the wash goes on behind a closing mark; with a comma that makes its usual 0.36em. */
const BEHIND = 0.13;

/**
 * How far a callout's wash goes on behind its last letter, in em, so that `marks` stand on it.
 * `undefined` where its usual end is enough.
 */
export function washEnd(marks: string): number | undefined {
  const tucked = (marks.match(TUCKED)?.length ?? 0) * TUCK;
  const width = [...marks].reduce((sum, mark) => sum + (WIDTHS[mark] ?? NARROW), -tucked);
  return width > NARROW ? Math.round((width + BEHIND) * 100) / 100 : undefined;
}

/** A paragraph's parts as units, in reading order. Empty strings give none. */
export function unitsOf(parts: readonly UnitSource[], paragraph: number): WrittenUnit[] {
  const units: WrittenUnit[] = [];
  parts.forEach((part, at) => {
    if (typeof part !== "string") {
      const text = part.text?.trim() ?? "";
      const words = text.length > WHOLE_CHARACTERS ? wordsOf(text) : undefined;
      units.push({ kind: "callout", key: `${paragraph}-${at}`, part: at, words });
      return;
    }
    const tied = units.at(-1)?.kind === "callout" ? CLOSING.exec(part)?.[0] : undefined;
    if (tied !== undefined) {
      const next = part.slice(tied.length) || parts[at + 1];
      const joined = typeof next === "string" && /^\S/.test(next);
      units.push({
        kind: "word",
        key: `${paragraph}-${at}-tied`,
        text: tied,
        tied: joined ? "joined" : "closing",
      });
    }
    wordsOf(part.slice(tied?.length ?? 0)).forEach((text, n) => {
      units.push({ kind: "word", key: `${paragraph}-${at}-${n}`, text });
    });
  });
  return units;
}

/** How many steps a callout takes: its landing is read, so the words after it wait a little. */
export const CALLOUT_STEPS = 3;

/** One word waits this long for the one before it (ms). */
export const WORD_STEP = 32;

/** A long text is pressed into this span (ms), so nobody waits for it (Justin, 2026-12-21). */
export const PRESSED_SPAN = 2400;

/**
 * When each thing in a whole text begins to appear, in ms from the start: `WORD_STEP` apart
 * for a short text, closer for a long one, so the last word begins within `PRESSED_SPAN`. One
 * number for each unit, and for a callout that runs on one for each of its words: the last of
 * them is the callout's own, where its wash is drawn.
 */
export function unitDelays(units: readonly WrittenUnit[]): number[] {
  const starts: number[] = [];
  let steps = 0;
  for (const unit of units) {
    const words = unit.kind === "callout" ? (unit.words ?? [""]) : [unit.text];
    for (const _ of words) starts.push(steps++);
    if (unit.kind === "callout") steps += CALLOUT_STEPS - 1;
  }
  const last = starts.at(-1) ?? 0;
  const step = last > 0 ? Math.min(WORD_STEP, PRESSED_SPAN / last) : WORD_STEP;
  return starts.map((start) => Math.round(start * step));
}
