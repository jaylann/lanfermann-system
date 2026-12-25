import type { CSSProperties } from "react";

import { tabular, textWidth, wordsIn } from "@/internal/text-width";

/**
 * How wide the names of a list's two sources may be, over their figures. Told from the letters and
 * said in CSS, so the server lays the list out as the browser does. Pure and server-safe.
 */

/** What a column of figures holds, from its head down. */
export type SourceColumn = {
  /** The name of the source. */
  head: string;
  figures: readonly string[];
  /** What stands under a figure: a verdict, each after its symbol. */
  verdicts: readonly string[];
  /** What stands where nobody knows a figure. */
  missing: readonly string[];
  /** Why a figure is not judged, under it and after a symbol: it breaks as `missing` does. */
  reasons?: readonly string[];
};

/** A ring and the gap after it, before a head; a symbol and its gap, before a verdict. In px. */
const RING = 20;
const SYMBOL = 16;
/** What an estimated width gets on top, for a browser that sets letters on whole px. */
const SPARE = 1.05;

/** How wide a text of 12px is, in rem, and one in the size of the list, in em. */
const inRem = (text: string, before = 0) => (textWidth(text, 12) * SPARE + before) / 16;
const inEm = (text: string) => (textWidth(text, 100) * SPARE) / 100;

const widest = (texts: readonly string[], width: (text: string) => number) =>
  Math.max(0, ...texts.map(width)).toFixed(2);

/** How wide a head is on two lines, broken where they are most alike, in rem. */
function onTwoLines(head: string): number {
  const words = head.split(" ");
  return Math.min(
    inRem(head, RING),
    ...words
      .slice(1)
      .map((_, index) =>
        Math.max(
          inRem(words.slice(0, index + 1).join(" "), RING),
          inRem(words.slice(index + 1).join(" ")),
        ),
      ),
  );
}

/**
 * Whether a word of a head is wider than the 5.75rem it has at the least, its ring before it, less
 * the 2px a browser may set it wider.
 */
export const isLongWord = (word: string): boolean => textWidth(word, 12) + RING > 90;

/** The least the names of the rows keep: 7.5rem and their longest word, or all they need. */
export function leastNames(names: readonly string[], under: readonly string[]): string {
  const words = names.flatMap(wordsIn);
  const least = `min(${widest(names, inEm)}em, max(7.5rem, ${widest(words, inEm)}em))`;
  return under.length > 0 ? `max(${least}, min(7.5rem, ${widest(under, inRem)}rem))` : least;
}

/**
 * The most each head may take: all it needs while the names of the rows keep theirs, else what two
 * lines of it need. `var(--heads)` is what the names leave for both columns, `var(--column)` the
 * least one of them is wide, `var(--missing)` the most of what stands for a figure nobody knows,
 * `var(--reason)` of why one is not judged, `var(--head)` the least a head has.
 */
export function headWidths(
  columns: readonly [SourceColumn, SourceColumn],
): [CSSProperties, CSSProperties] {
  const [first, second] = [widthsOf(columns[0]), widthsOf(columns[1])];
  return [widthBeside(first, second), widthBeside(second, first)];
}

type Widths = Record<"whole" | "broken" | "column", string>;

const widthsOf = ({ head, figures, verdicts, missing, reasons = [] }: SourceColumn): Widths => ({
  whole: `${inRem(head, RING).toFixed(2)}rem`,
  broken: `${onTwoLines(head).toFixed(2)}rem`,
  // The column is never narrower than what stands in it.
  column: [
    "var(--column)",
    `${widest(figures.map(tabular), inEm)}em`,
    `${widest(verdicts, (verdict) => inRem(verdict, SYMBOL))}rem`,
    `min(var(--missing), ${widest(missing, inEm)}em)`,
    ...(reasons.length > 0
      ? [`min(var(--reason), ${widest(reasons, (reason) => inRem(reason, SYMBOL))}rem)`]
      : []),
  ].join(", "),
});

function widthBeside(own: Widths, other: Widths): CSSProperties {
  const taken = `max(${other.column}, min(${other.whole}, var(--heads) / 2))`;
  return {
    "--room": `max(var(--head), ${own.column}, var(--heads) - ${taken})`,
    // With room for the whole head the last part is as wide as you like, without it below nought.
    maxWidth: `min(var(--room), max(${own.broken}, (var(--room) - ${own.whole}) * 999))`,
  } as CSSProperties;
}
