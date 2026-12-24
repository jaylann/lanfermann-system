import { textWidth } from "@/internal/text-width";

/**
 * Where words find room in the drawing without anything being measured: they are written on the
 * server as they stay. Their width is reckoned from their letters, for a few widths the figure can
 * have (`TIERS`), and container queries show what was laid out for the one it does. All in rem.
 */

/**
 * The widths of the figure (`@container/expectation`): how wide its plot is then at the least, and the
 * classes that show something there or not. From `isWide` on the words of the last day stand beside the
 * plot, in a column of 12.75rem at the least (`expectation.tsx`), and not under it.
 */
const TIERS = [
  { plot: 13, isWide: false, show: "block", hide: "hidden" },
  {
    ...{ plot: 17.25, isWide: false },
    show: "@[18rem]/expectation:block",
    hide: "@[18rem]/expectation:hidden",
  },
  {
    ...{ plot: 22, isWide: true },
    show: "@[35rem]/expectation:block",
    hide: "@[35rem]/expectation:hidden",
  },
  {
    ...{ plot: 35, isWide: true },
    show: "@[48rem]/expectation:block",
    hide: "@[48rem]/expectation:hidden",
  },
] as const;

/** What is shown in some tiers and not in others: one entry per tier. */
export type Tiers = readonly boolean[];

/** The classes that show it there, inside the figure. */
export const shownIn = (tiers: Tiers): string =>
  TIERS.map(({ show, hide }, tier) => (tiers[tier] ? show : hide)).join(" ");

const perTier = (test: (plot: number, isWide: boolean) => boolean): Tiers =>
  TIERS.map(({ plot, isWide }) => test(plot, isWide));

/** A ring and today's disc need this much from one middle to the other. */
const CLEAR = 0.7;

/** Where the ring at `x` is clear of today's disc: beside it, bitten open, it is no ring any more. */
export const ringShown = (x: number, today: number | null): Tiers =>
  perTier((plot) => today === null || Math.abs(today - x) * plot >= CLEAR);

/** How wide a text is at `text-sm`, and at `text-xs`: a px to spare, as it is drawn on whole ones. */
export const wideOf = (text: string): number => (textWidth(text, 13.5) + 1) / 16;
const smallWideOf = (text: string): number => (textWidth(text, 12) + 1) / 16;

/** A sentence told around a date, and how wide what stands before, the date and what stands after are. */
export type PinSentence = {
  before: string;
  day: string;
  after: string;
  widths: readonly [number, number, number];
};

/** How far a sentence reaches from the middle of its date to one side. */
export const reachOf = ({ widths }: PinSentence, side: "before" | "after"): number =>
  widths[side === "before" ? 0 : 2] + widths[1] / 2;

/** A sentence over the pin, and at which widths it is the one that is shown. */
export type PinPlace = { sentence: PinSentence; shown: Tiers };

/** A date this near to its pin still stands over it. */
const NEAR = 0.5;

/**
 * Which sentence stands over the pin at `x`, in each tier: the first one, which says the most, whose
 * date comes over its pin; else the one whose date comes nearest. A sentence stays in the plot, so
 * near an end of it, or with long words around it, its date cannot always stand right over the pin.
 * The last sentence is said only where no other one has room at all.
 */
export function pinPlaces(x: number, sentences: readonly PinSentence[]): PinPlace[] {
  const picked = TIERS.map(({ plot }) => {
    const pin = x * plot;
    const offs = sentences.slice(0, -1).map((sentence) => {
      const least = reachOf(sentence, "before");
      const most = plot - reachOf(sentence, "after");
      return least > most ? Infinity : Math.abs(Math.min(Math.max(pin, least), most) - pin);
    });
    const nearest = Math.min(...offs);
    if (nearest === Infinity) return sentences.length - 1;
    return offs.findIndex((off) => off <= Math.max(NEAR, nearest));
  });
  return [...new Set(picked)].map((index) => ({
    sentence: sentences[index]!,
    shown: picked.map((other) => other === index),
  }));
}

/** From which width of the figure on the marks under the plot stand in two columns. */
const COLUMNS = [
  [18, "@[18rem]/expectation:grid-cols-[auto_auto]"],
  [19, "@[19rem]/expectation:grid-cols-[auto_auto]"],
  [19.75, "@[19.75rem]/expectation:grid-cols-[auto_auto]"],
  [22, "@[22rem]/expectation:grid-cols-[auto_auto]"],
  [25, "@[25rem]/expectation:grid-cols-[auto_auto]"],
  [28, "@[28rem]/expectation:grid-cols-[auto_auto]"],
  [31, "@[31rem]/expectation:grid-cols-[auto_auto]"],
] as const;
/** A mark with the gap after it, and the gap between two columns. */
const [MARK, GAP] = [1.375, 1.5];

/** The class that puts the marks into two columns where the widest of both have room. */
export function keyColumns(widths: readonly number[]): string {
  const widest = (column: 0 | 1) =>
    Math.max(0, ...widths.filter((_, index) => index % 2 === column)) + MARK;
  const needs = widest(0) + GAP + widest(1);
  return COLUMNS.find(([from]) => from >= needs)?.[1] ?? "";
}

/** What of the row of dates has room in each tier; today always has. */
export type DatesShown = { start: Tiers; end: Tiers; cut: Tiers };

/** Two words of the row keep this much between them. */
const BETWEEN = 0.75;

/** Where the words of the row stand, `x` and `cut` across the plot; null for none. */
export function datesShown({
  today,
  cut,
  start,
  end,
}: {
  today: { x: number; text: string } | null;
  cut: { x: number; text: string } | null;
  start: string;
  end: string;
}): DatesShown {
  type Span = readonly [from: number, to: number];
  const layout = (plot: number, isWide: boolean) => {
    const around = ({ x, text }: { x: number; text: string }): Span => {
      const width = smallWideOf(text);
      const from = Math.min(Math.max(0, x * plot - width / 2), Math.max(0, plot - width));
      return [from, from + width];
    };
    const apart = (a: Span | null, b: Span | null) =>
      !a || !b || a[1] + BETWEEN <= b[0] || b[1] + BETWEEN <= a[0];
    const now = today && around(today);
    const first: Span = [0, smallWideOf(start)];
    const last: Span = [plot - smallWideOf(end), plot];
    const hasStart = apart(first, now);
    // Beside a wide plot the last day is named at the head of its words.
    const hasEnd = !isWide && apart(last, now) && apart(first, last);
    const left = cut && around(cut);
    const hasCut =
      left !== null &&
      apart(left, now) &&
      (!hasStart || apart(left, first)) &&
      (!hasEnd || apart(left, last));
    return { hasStart, hasEnd, hasCut };
  };
  return {
    start: perTier((plot, isWide) => layout(plot, isWide).hasStart),
    end: perTier((plot, isWide) => layout(plot, isWide).hasEnd),
    cut: perTier((plot, isWide) => layout(plot, isWide).hasCut),
  };
}

/**
 * Where something has no room in the row of dates: with the marks under a narrow plot (`under`), behind
 * the answer over a wide one (`over`). So it is said once at every width.
 */
export const leftOver = (shown: Tiers): { under: Tiers; over: Tiers } => ({
  under: TIERS.map(({ isWide }, tier) => !isWide && !shown[tier]),
  over: TIERS.map(({ isWide }, tier) => isWide && !shown[tier]),
});
