import { type ChartFormat, shareOptions } from "@/internal/chart/format";
import type { GroupStretches } from "@/internal/chart/group";
import { beyondUsual, type HeldPoint } from "@/internal/chart/stretches";
import { type UsualBetter, type UsualColors, usualPaint } from "@/internal/chart/usual";
import { neverAsZero, numberFormatter } from "@/lib/format";

import { type GroupFigure, patternsOf } from "./group-head";

/** How a chart writes what lies beyond its usual level. */
export type BeyondStyle = {
  /** An amount in its own format, with its sign (`signedFormat`). */
  signed: (amount: number) => string;
  colors: UsualColors | undefined;
  better: UsualBetter | undefined;
  /** What stands beside the glyphs, where the chart is masked. */
  masked: { before: string; after: string } | undefined;
};

/** An amount beyond the usual, written with its sign and in its colour. */
export function beyondOf(amount: number, { signed, colors, better, masked }: BeyondStyle) {
  return {
    amount,
    text: signed(amount),
    tone: amount === 0 ? "text-fg" : usualPaint(amount < 0 ? "less" : "more", better, colors).text,
    masked,
  };
}

/**
 * What a chart has beyond its usual from one moment to another: null where it did as ever, and
 * undefined where nobody can say, without a value or without what is usual.
 */
export function beyondIn(
  points: readonly HeldPoint[],
  from: number,
  to: number,
  style: BeyondStyle,
) {
  const amount = beyondUsual(points, from, to);
  return amount && beyondOf(amount.sum, style);
}

/** The sum of the values that are known, or null without any. */
export function sumOf(values: readonly (number | null)[]): number | null {
  const known = values.filter((value) => value !== null);
  return known.length === 0 ? null : known.reduce((sum, value) => sum + value, 0);
}

type LaneWords = {
  missing: string;
  /** Nobody knows what is usual there. */
  countUnknown: string;
  asUsual: string;
  usualAt: (value: string) => string;
};

type Said = Pick<GroupFigure, "text" | "words" | "masked"> &
  Pick<GroupFigure, "aside" | "tone" | "sign">;

/**
 * What stands beside a chart of a group with `stretches` while no single moment is read: at rest its
 * sum over the whole time and its share of all of them, while a stretch is read how much it was
 * beyond its usual, or that it did as ever.
 */
export function laneFigure({
  points,
  sum,
  total,
  lanes: { told, lit, beyond, whole },
  numbers,
  locale,
  words,
  style,
}: {
  /** What each of the group's moments is held against; all unknown for a chart without a usual. */
  points: readonly HeldPoint[];
  sum: number | null;
  total: boolean;
  lanes: GroupStretches;
  numbers: ChartFormat;
  locale: string;
  words: LaneWords;
  style: BeyondStyle;
}): Said {
  const say = (text: string): Said => ({ text, words: true, masked: undefined });
  if (sum === null) return say(words.missing);
  const { masked } = style;
  if (!told || !lit) {
    const share = total || masked || !whole ? undefined : sum / whole;
    return {
      text: numbers.value(sum),
      words: false,
      masked,
      aside: share === undefined ? undefined : shareText(share, locale),
    };
  }
  const own = beyondIn(points, lit.from, lit.to, style);
  // The sum's part is that of its charts together, so the figures of a stretch add up; its own where
  // that would write out what one of them hides.
  const part = total && beyond && (masked || !beyond.masked) ? beyondOf(beyond.amount, style) : own;
  if (part)
    return {
      text: part.text,
      words: false,
      masked,
      // It may be more over the whole stretch while only a week of less stands out in the sum's own
      // line: the colour is that of the line, or none.
      tone: own?.tone === part.tone ? part.tone : undefined,
      sign: signOf(part.amount),
    };
  if (part === null) return say(words.asUsual);
  const missing = points.slice(lit.from, lit.to + 1).every(({ value }) => value === null);
  return say(missing ? words.missing : words.countUnknown);
}

/** The sign of an amount whose digits are hidden. */
export const signOf = (amount: number) => (amount < 0 ? "−" : amount > 0 ? "+" : "");

/** „54 %“, and „< 1 %“ where it would be rounded to nought and is not. */
const shareText = (share: number, locale: string) =>
  neverAsZero(share, numberFormatter(locale, shareOptions));

/** What the column keeps room for beside such a chart, so the plots keep their width. */
export function laneRoom({
  points,
  sum,
  total,
  numbers,
  words,
  style,
}: {
  points: readonly HeldPoint[];
  sum: number | null;
  total: boolean;
  numbers: ChartFormat;
  words: LaneWords;
  style: BeyondStyle;
}): Required<Pick<GroupFigure, "figures" | "notes" | "pairs">> {
  const notes = [words.asUsual];
  if (sum === null) notes.push(words.missing);
  if (points.some(({ usual }) => usual === null)) notes.push(words.countUnknown);
  if (style.masked || sum === null) return { figures: [], notes, pairs: [] };
  const [value] = patternsOf(
    points.flatMap(({ value }) => (value === null ? [] : numbers.value(value))),
  );
  const [usual] = patternsOf(
    points.flatMap(({ usual }) => (usual === null ? [] : numbers.value(usual))),
  );
  const whole = patternsOf([numbers.value(sum)])[0]!;
  const pairs = total ? [] : [{ figure: whole, aside: patternsOf([shareText(0.99, "de-DE")])[0]! }];
  if (value !== undefined && usual !== undefined)
    pairs.push({ figure: value, aside: words.usualAt(usual) });
  return { figures: patternsOf([whole, style.signed(sum)]), notes, pairs };
}
