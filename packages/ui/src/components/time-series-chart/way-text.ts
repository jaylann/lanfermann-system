import type { ChartFormatFunction } from "@/internal/chart/format";
import type { ReadoutRow } from "@/internal/chart/readout";
import { signedFormat } from "@/internal/chart/steps";
import { pointLabel, type TimeInterval } from "@/internal/chart/time";
import {
  type UsualBetter,
  type UsualColors,
  type UsualPaint,
  usualPaint,
} from "@/internal/chart/usual";
import { apart, gainOf, meets, rangeOf, risenAt, type Way } from "@/internal/chart/way";
import { dateFormatter } from "@/lib/format";
import type { Messages } from "@/locale/messages";

import type { WayMark } from "./way-marks";

/** What a chart says of a way to its target, in its language (`words.way`). */
export type TimeSeriesChartWayWords = Messages["charts"]["way"];

/** A figure as it is written, or glyphs in its place. */
export type WayFigure = {
  text: string;
  masked: { before: string; after: string } | undefined;
};

/** One of the way's marks and what it says. */
export type WayItem = {
  mark: WayMark;
  label: string;
  figure: WayFigure;
  /** Which of the two is said first where they stand in one line. */
  first: "label" | "figure";
  /** Said before its figure, quieter: „etwa“ of an estimate, „heute“ of what a rise makes. */
  about?: string;
  /** A context to the figure over it, not a figure of its own. */
  quiet?: boolean;
  /** The colours of a rise. */
  paint?: UsualPaint;
};

export type WayTexts = {
  /** Over today's line. */
  today: { label: string; figure: WayFigure };
  /** By when, and that after the target's name: „bis 31. März“. */
  day: string | undefined;
  by: string | undefined;
  /** How far the end is from the target, or today while nobody can say where it goes. */
  answer:
    | {
        words: string;
        /** In the figure's place where the end is written as the target is: there is no distance. */
        reached: string | undefined;
        value: number;
        /** What it counts, where its format has no unit for that: „Plätze“. */
        counted: string | undefined;
        /** Its colours where it is safely as good as the target. */
        good: UsualPaint | undefined;
        unsaid: string | undefined;
      }
    | undefined;
  target: WayItem | undefined;
  reached: WayItem | undefined;
  ahead: WayItem | undefined;
  range: WayItem | undefined;
  next: WayItem | undefined;
  /** What the picked step leaves. */
  left: { before: string; figure: WayFigure | undefined; after: string } | undefined;
  rise: WayItem | undefined;
};

export type WayContext = {
  way: Way;
  words: TimeSeriesChartWayWords;
  /** The names of the caller's: the target's, the estimate's, the step's, the rise's. */
  labels: { target?: string; ahead?: string; lift?: string; passing?: string };
  /** A value in the chart's format. */
  write: (value: number) => string;
  /** How far two values lie apart to who reads both: 0 where they read the same (`farApart`). */
  apart: (one: number, other: number) => number;
  locale: Intl.LocalesArgument;
  format: Intl.NumberFormatOptions | ChartFormatFunction | undefined;
  /** What assistive tech hears while the figures are hidden, and what stands around them or glyphs. */
  hidden: string | undefined;
  unit: { before: string; after: string };
  /** The moment of a row, and of the last one there is, which may lie past the last estimate. */
  times: readonly number[];
  until: number;
  interval: TimeInterval;
  zone: string | undefined;
  colors: UsualColors | undefined;
  better: UsualBetter | undefined;
  /** Whether an estimate was asked for: without one, nothing is said of there being none. */
  expected: boolean;
  /** What this chart calls its last measured point, where its caller says so. */
  now?: string;
  /** The row from which on the way with the step is a line of its own; null where it is none. */
  parts: number | null;
};

/** A day in full („31. März“), its two parts kept on one line; any other point as the chart has it. */
function wayDay(
  time: number,
  { interval, locale, zone }: Pick<WayContext, "interval" | "locale" | "zone">,
): string {
  if (interval !== "day") return pointLabel(time, interval, { locale, zone });
  return dateFormatter(locale, { day: "numeric", month: "long", timeZone: zone })
    .format(time)
    .replace(" ", "\u00a0");
}

/**
 * What a distance on a chart of ranks is counted in. A figure alone would be read as a place there,
 * and its sign against the axis; hidden, it does not tell one from several.
 */
const placesOf = (context: WayContext, distance: number): string | undefined =>
  context.way.ranks ? context.words.places(isOnePlace(context, distance) ? 1 : 2) : undefined;

/** Whether a distance is a single place, which German says in the singular. */
const isOnePlace = ({ way, write, hidden }: WayContext, distance: number): boolean =>
  way.ranks && hidden === undefined && write(Math.abs(distance)) === write(1);

/** How the figures of a way are written: hidden ones never carry their value. */
const writer = (context: WayContext) => {
  const { way, write, locale, format, hidden, unit } = context;
  const signed = signedFormat(locale, format);
  const figure = (text: string): WayFigure =>
    hidden === undefined ? { text, masked: undefined } : { text: hidden, masked: unit };
  const distance = (value: number, text: string): WayFigure => {
    const counted = placesOf(context, value);
    if (counted === undefined) return figure(text);
    const { masked } = figure(text);
    const after = `\u00a0${counted}`;
    return masked
      ? { text: hidden!, masked: { ...masked, after: masked.after + after } }
      : { text: text + after, masked };
  };
  return {
    plain: (value: number) => figure(write(value)),
    /** How far two values lie apart, without a sign. */
    far: (value: number) => distance(value, write(value)),
    /** What something moves the line by, its sign as the line goes. */
    signed: (value: number) => distance(value, signed(gainOf(way, value))),
    /** Two ends with one unit where it follows them: „4.250 bis 5.350 €“, but “€4,250 to €5,350”. */
    span: ([low, high]: readonly [number, number], join: (low: string, high: string) => string) => {
      const [from, to] = [write(low), write(high)];
      if (from === to) return figure(from);
      const bare = (text: string) => text.slice(0, -unit.after.length);
      const cut =
        unit.after !== "" &&
        from.endsWith(unit.after) &&
        // A function may write each in units of its own: „40 s bis 1 min 20 s“.
        (typeof format !== "function" ||
          (to.endsWith(unit.after) && !/\p{L}/u.test(bare(from) + bare(to))));
      return figure(join(cut ? bare(from) : from, to));
    },
  };
};

/** Everything that is written beside a way, over it and under it. */
export function wayTexts(context: WayContext): WayTexts {
  const { way, words, labels, interval, times, colors, better, expected } = context;
  const { target, side, end, now, today, range, lift, extra, reached, ranks } = way;
  const { plain, signed, span, far: apartBy } = writer(context);
  // Something to stay under is too much over it; a place in a ranking is missed like any aim.
  const under = side === "less" && !ranks;
  const at = end ?? now;
  // By when the figure is, or, while there is none, by when there is to be one.
  const by = end === null ? context.until : times[way.last]!;
  const day = by === times[today] ? undefined : wayDay(by, context);
  const dated = interval !== "month" && interval !== "year";
  /** How far a value is from the target as both are written: one that reads as it is there. */
  const farFrom = (value: number) => (target === null ? 0 : context.apart(value, target));
  const isMet = (value: number) =>
    target !== null && (meets(value, target, side) || farFrom(value) === 0);
  const far = farFrom(at);
  const isThere = target !== null && far === 0;
  const forked = context.parts !== null;

  const answerWords = () => {
    const now = end === null;
    if (isThere) return now ? words.metToday : words.met;
    if (isMet(at)) {
      if (under) return now ? words.belowToday : words.below;
      return now ? words.aboveToday : words.above;
    }
    if (under) return now ? words.tooMuchToday : words.tooMuch;
    return now ? words.missingToday : words.missing;
  };
  const worst = range === null ? end : side === "less" ? range[1] : range[0];

  const leaves = (): WayTexts["left"] => {
    if (target === null || end === null || lift === null) return undefined;
    const rest = farFrom(end + lift);
    if (isMet(end + lift))
      return isMet(at) ? undefined : { before: words.enough, figure: undefined, after: "" };
    // Told around the figure, which is written on its own.
    const said = (under ? words.leftOver : words.left)("\n");
    const [before = "", after = ""] = (isOnePlace(context, rest) ? words.onePlace(said) : said)
      .split("\n")
      .map((part) => part.trim());
    return { before, figure: apartBy(rest), after };
  };

  return {
    today: {
      // Of a line that only runs up to its last point nobody has said that it is today's.
      label:
        context.now ??
        (target === null && !expected
          ? wayDay(times[today]!, context)
          : interval === "day"
            ? words.today
            : words.now),
      figure: plain(now),
    },
    day,
    by: day && words.by(day),
    answer:
      target === null
        ? undefined
        : {
            words: isOnePlace(context, far) ? words.onePlace(answerWords()) : answerWords(),
            reached: isThere ? words.goalMet : undefined,
            // The words say on which side it is, so it carries no sign.
            value: far,
            counted: placesOf(context, far),
            // In colour only where even the poorer end of what is possible is as good as the target.
            good:
              isMet(at) && (worst === null || isMet(worst))
                ? usualPaint(under ? "less" : "more", better, colors)
                : undefined,
            unsaid: end === null && expected ? words.unsaid : undefined,
          },
    target:
      target === null
        ? undefined
        : { mark: "target", label: labels.target ?? "", figure: plain(target), first: "label" },
    reached:
      reached === null
        ? undefined
        : {
            mark: "reached",
            label:
              reached <= today
                ? dated
                  ? words.reachedOn
                  : words.reached
                : dated
                  ? words.reachedAboutOn
                  : words.reachedAbout,
            figure: { text: wayDay(times[reached]!, context), masked: undefined },
            first: "label",
          },
    ahead:
      end === null
        ? undefined
        : {
            mark: "ahead",
            label: labels.ahead ?? words.ahead,
            figure: plain(end),
            first: "figure",
            about: words.about,
          },
    range:
      range === null
        ? undefined
        : {
            mark: "range",
            label: words.possible,
            figure: span(range, words.span),
            first: "figure",
            quiet: true,
          },
    next:
      // Also where it is too small for a line of its own: its amount then says that it did something.
      lift === null
        ? undefined
        : {
            mark: target === null ? "path" : forked ? "fork" : "next",
            label: labels.lift ?? "",
            figure: signed(lift),
            first: "figure",
          },
    left: leaves(),
    rise:
      extra === null
        ? undefined
        : {
            mark: "rise",
            label: labels.passing ?? "",
            figure: signed(extra),
            first: "label",
            about: interval === "day" ? words.riseToday : words.riseNow,
            paint: usualPaint(gainOf(way, extra) < 0 ? "less" : "more", better, colors),
          },
  };
}

/** A figure with a word before it, of a hidden one before its glyphs. */
const after = (word: string, { text, masked }: WayFigure): WayFigure => ({
  text: `${word} ${text}`,
  masked: masked && { ...masked, before: `${word} ${masked.before}` },
});

/** What the way adds to the readout of a row, to what the keys say of it and to the table. */
export function wayRows(context: WayContext, index: number): ReadoutRow[] {
  const { way, words, labels, colors, better } = context;
  const row = way.rows[index];
  if (!row) return [];
  const { plain, signed, span } = writer(context);
  const said = (key: string, figure: WayFigure, rest: Omit<ReadoutRow, "key" | "value">) => ({
    key: ` way ${key}`,
    value: figure.text,
    masked: figure.masked,
    ...rest,
  });
  const rise = (extra: number) =>
    said("rise", signed(extra), {
      label: labels.passing ?? "",
      mark: "swatch",
      color: usualPaint(gainOf(way, extra) < 0 ? "less" : "more", better, colors).ink,
      forced: "text",
    });
  if (index <= way.today) return apart(row) ? [rise(row.value - row.without)] : [];
  const { ahead } = row;
  if (ahead === null) return [];
  const range = rangeOf(row);
  const next = nextAt(way, index);
  const step = { mark: "dots", color: "var(--lf-accent)", forced: "picked" } as const;
  return [
    said("ahead", plain(ahead), {
      // One that is not named in the picture still is here.
      label: labels.ahead || words.ahead,
      mark: "dots",
      color: "var(--lf-text)",
      forced: "text",
    }),
    ...(range === null
      ? []
      : [
          said("range", span(range, words.span), {
            label: words.possible,
            mark: "chance",
            color: "transparent",
          }),
        ]),
    ...(next === null ? [] : [said("next", plain(next), { label: labels.lift ?? "", ...step })]),
    // On the days between, its line is a sketch: what is known is where it ends.
    ...(next !== null || way.lift === null || context.parts === null || index < context.parts
      ? []
      : [
          said("then", after(words.atEnd, plain(way.end! + way.lift)), {
            label: labels.lift ?? "",
            ...step,
          }),
        ]),
    ...(way.passes !== null && risenAt(row) ? [rise(row.risen - row.ahead)] : []),
  ];
}

/** The columns of the table for a way: one for each thing any of its rows says, in one order. */
export function wayTable(context: WayContext): {
  heads: { key: string; label: string }[];
  cells: string[][];
} {
  const rows = context.way.rows.map((_, index) => wayRows(context, index));
  const all = rows.flat();
  // Not where a step ends (`then`), which is no value of the day.
  const heads = ["ahead", "range", "next", "rise"].flatMap((name) => {
    const said = all.find(({ key }) => key === ` way ${name}`);
    return said ? [{ key: said.key, label: said.label }] : [];
  });
  return {
    heads,
    cells: rows.map((row) =>
      heads.map((head) => row.find(({ key }) => key === head.key)?.value ?? "–"),
    ),
  };
}

/**
 * What it comes to with the picked step on a row: on the days between only where the caller knows it,
 * since the line there is a guess at the way and not a value; at the end always.
 */
export function nextAt({ rows, last, end, lift }: Way, index: number): number | null {
  if (end === null || lift === null) return null;
  return rows[index]!.next ?? (index === last ? end + lift : null);
}
