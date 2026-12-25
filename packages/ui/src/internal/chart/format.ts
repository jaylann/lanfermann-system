import { numberFormat } from "@/internal/number-places";

/**
 * How a chart writes its numbers: in full where one value is read (a readout, a bar's end, the
 * table), compact where many stand in a row (an axis: „15.000 €“, „1,5 Mio. €“). German by
 * default, and never "-0". Server-safe.
 */
export type ChartFormat = {
  /** A value read on its own. */
  value: (value: number) => string;
  /**
   * How the lines of one axis are written, given all of them: the lines decide the decimals
   * together (`axisDigits`), so a quarter step reads „0,25“ and not „0,3“. A function is told the
   * decimals of each line instead (`lineDecimals`); `own` is the line that stands at a value and at no
   * step (the top of a spike), which a function writes as it writes that value.
   */
  axisFor: (ticks: readonly number[], own?: number) => (value: number) => string;
  /** A share of a whole, „38 %“. */
  share: (value: number) => string;
  /**
   * The number a value is read as once it is written: 127.6 in whole numbers is 128. For a figure
   * that stands beside the two it comes from, so that a reader who works it out gets the same. What
   * a function writes cannot be read back: there it is the value itself without what adding floats
   * leaves, and the figure may be a step of its rounding off the two beside it.
   */
  written: (value: number) => number;
  /**
   * Whether a small amount is written finer than a value: where that is in a short form, which leaves
   * out the more the larger it is („1,5 Mio. €“, or two significant digits), or in another band. Of a
   * function nobody knows: false.
   */
  isFiner: (small: number, value: number) => boolean;
};

/**
 * One band of a chart's `format`: the values whose size (`Math.abs`) is under `below` are
 * written with `options`. A band without `below` is the rest.
 */
export type ChartFormatBand = { below?: number; options: Intl.NumberFormatOptions };

/**
 * How a chart writes its values: one set of `Intl.NumberFormat` options for all of them, or
 * bands by size, for values that span orders of magnitude („0,000001 $“ beside „1,50 $“):
 *
 * ```ts
 * [
 *   { below: 0.01, options: { style: "currency", currency: "USD", maximumSignificantDigits: 2 } },
 *   { options: { style: "currency", currency: "USD", minimumFractionDigits: 2 } },
 * ]
 * ```
 *
 * A value takes the first band whose `below` is above its size, or that has none; past every
 * band it takes the last. The axis is written with the last band's options, as the lines
 * decide their decimals themselves. Plain data, so a Server Component can pass it.
 */
export type ChartNumberFormat = Intl.NumberFormatOptions | readonly ChartFormatBand[];

/**
 * A chart's `format` as a function: writes one amount as text, for what `Intl` cannot say. It is
 * called with the chart's locale as the kit's own formatters are, so `formatDuration` („2,5 s“,
 * „1 min 20 s“) can be handed over as it is:
 *
 * ```ts
 * const exact: ChartFormatFunction = (seconds, { locale, decimals = 2 }) =>
 *   formatDuration(seconds, { locale, decimals });
 * ```
 *
 * `decimals` is there for the lines of an axis only: how many that line needs, none for a whole one,
 * so this writes „2,48 s“ for a value and „2 s“ beside a line. Pass it on, also where the function
 * counts in another unit: `(ms, options) => formatDuration(ms / 1000, options)` is asked for „1,5 s“
 * at 1500. One that rounds whatever it is told can write the same beside several lines of a narrow
 * axis that is far from nought („1 h“ from 3601 to 3606 seconds).
 *
 * The lines are round as numbers, so seconds that are read as minutes take `step={60}`. A chart of a
 * group with `stretches` finds its one line itself: hand it amounts in the unit they are read in,
 * minutes to `(minutes, options) => formatDuration(minutes * 60, options)`. The text is never
 * shortened, so beside an axis it should be short itself.
 *
 * An amount comes without what adding floats leaves. One below zero comes as it is, and where the
 * function has no words for it (a span of time has none: „0 s“) the chart writes the minus before its
 * size, as it writes the sign of what lies beyond the usual. Its text is not read back: a difference
 * is that of the values themselves and may be a step of the rounding off the two figures beside it.
 * Hand over rounded values where that would show. While figures are masked, what the function writes
 * around the digits of nought stays beside the glyphs, but no unit with a digit of its own
 * („l/100 km“), which cannot be told from the number.
 *
 * It has to write the same text for the same amount every time. Written inline it works; outside the
 * component, or in `useCallback`, nothing is worked out again when the page renders. A Server
 * Component can't hand a function over: write the chart in a component of your own with
 * `"use client"`, and the charts of a group together with their group.
 */
export type ChartFormatFunction = (
  amount: number,
  options: { locale: string; decimals?: number },
) => string;

function isBanded(format: ChartNumberFormat): format is readonly ChartFormatBand[] {
  return Array.isArray(format);
}

/** The bands of a format; one set of options is a single band for every value. */
function bandsOf(format: ChartNumberFormat | undefined): readonly ChartFormatBand[] {
  if (format === undefined) return [{ options: {} }];
  if (!isBanded(format)) return [{ options: format }];
  return format.length > 0 ? format : [{ options: {} }];
}

/**
 * The band a value falls in: the first whose `below` is above its size, or that has none;
 * past every band, the last.
 */
function bandFor<Band extends { below?: number }>(
  bands: readonly Band[],
  value: number,
): Band | undefined {
  const size = Math.abs(value);
  return bands.find((each) => each.below === undefined || size < each.below) ?? bands.at(-1);
}

/** The options `value` is written with: its band's, or the one set there is. */
export function optionsFor(
  format: ChartNumberFormat | undefined,
  value: number,
): Intl.NumberFormatOptions {
  return bandFor(bandsOf(format), value)?.options ?? {};
}

/**
 * The options an axis starts from: the last band's, the one of the largest values. A function
 * writes the axis as well.
 */
export function axisFormat(format: ChartNumberFormat | undefined): Intl.NumberFormatOptions;
export function axisFormat(
  format: ChartNumberFormat | ChartFormatFunction | undefined,
): Intl.NumberFormatOptions | ChartFormatFunction;
export function axisFormat(format: ChartNumberFormat | ChartFormatFunction | undefined) {
  if (typeof format === "function") return format;
  return bandsOf(format).at(-1)?.options ?? {};
}

/**
 * The most decimals an axis is asked for. Three covers every step down to 0.001 and a quarter
 * of a compact unit („1,25 Mio.“); it also is what keeps float noise (0.30000000000000004) out
 * of the count.
 */
const MOST_DIGITS = 3;

/**
 * Whether every line of an axis shows the same number of decimals („0,00 $ · 0,25 $ · 0,50 $“)
 * instead of only the ones it needs („0 $ · 0,25 $ · 0,5 $“). Off: the short form is the calmer
 * column, and a compact axis would otherwise read „500.000,0 · 1,0 Mio.“.
 */
const SAME_DIGITS_ON_EVERY_LINE = false;

/**
 * An axis' own form of the caller's options, and that of any amount said short. The caller's
 * significant digits go with its fraction digits: they would round the lines
 * (`maximumSignificantDigits: 2` writes 1.25 as „1,3“) and win over the decimals the lines need.
 */
export function compact(
  options: Intl.NumberFormatOptions,
  most: number,
  least: number,
): Intl.NumberFormatOptions {
  const {
    minimumSignificantDigits: _least,
    maximumSignificantDigits: _most,
    roundingPriority: _priority,
    // Allowed only where the most and the least decimals are the same number.
    roundingIncrement: _increment,
    ...rest
  } = options;
  return {
    ...rest,
    notation: "compact",
    useGrouping: "always",
    maximumFractionDigits: most,
    minimumFractionDigits: least,
  };
}

/**
 * How many decimals the lines of an axis need so each says its own value: the longest fraction
 * among them, read from their compact form. That is right in any locale and unit, because it is
 * the written label that is measured, not the step: 0.25 needs two, 2.5 one, 25 none, a percent
 * of 0.025 one („2,5 %“) and 1 250 000 two („1,25 Mio.“).
 */
export function axisDigits(
  ticks: readonly number[],
  locale: Intl.LocalesArgument = "de-DE",
  options: Intl.NumberFormatOptions = {},
): number {
  const probe = numberFormat(locale, compact(options, MOST_DIGITS, 0));
  let digits = 0;
  for (const tick of ticks) {
    if (!Number.isFinite(tick)) continue;
    for (const part of probe.formatToParts(tick)) {
      // Counted in characters, not code units: not every numbering system fits in one.
      if (part.type === "fraction") digits = Math.max(digits, [...part.value].length);
    }
  }
  return digits;
}

/**
 * How a line of an axis writes its number, given all the lines of that axis: compact, with the
 * decimals its lines need (`axisDigits`), and always grouped (German groups four digits only in
 * compact form, „8000“ beside „15.000“). The caller's own fraction and significant digits do
 * not apply to an axis: they are for a value read on its own.
 */
export function axisOptions(
  options: Intl.NumberFormatOptions = {},
  ticks: readonly number[] = [],
  locale: Intl.LocalesArgument = "de-DE",
): Intl.NumberFormatOptions {
  const digits = axisDigits(ticks, locale, options);
  return compact(options, digits, SAME_DIGITS_ON_EVERY_LINE ? digits : 0);
}

/**
 * Whether a chart's values are whole numbers by the way the caller writes them: without
 * decimals (`maximumFractionDigits: 0`), and not as a percent, whose whole percents are
 * hundredths; in bands, every band so; of a function, where it writes a half as it writes nought
 * or one in the chart's language. The default of a chart's `integer`.
 */
export function writesWhole(
  format: ChartNumberFormat | ChartFormatFunction | undefined,
  locale = "de-DE",
): boolean {
  if (format === undefined) return false;
  if (typeof format === "function") {
    const text = (amount: number) => format(amount, { locale, decimals: 1 });
    return [text(0), text(1)].includes(text(0.5));
  }
  return bandsOf(format).every(
    ({ options }) => options.maximumFractionDigits === 0 && options.style !== "percent",
  );
}

/** How a share of a whole is written: „38 %“. */
export const shareOptions: Intl.NumberFormatOptions = {
  style: "percent",
  maximumFractionDigits: 0,
};

/** The parts of a written number that are its digits and its sign. */
const NUMERAL = new Set(["minusSign", "integer", "decimal", "fraction"]);

/** Whether options write a large value more roughly than a small one. */
const isShortForm = ({
  notation = "standard",
  maximumSignificantDigits,
}: Intl.NumberFormatOptions) => notation !== "standard" || maximumSignificantDigits !== undefined;

/** Reads back what `options` leave of a value. Of a short form („1,2 Mio.“) it is the value itself. */
function readBack(options: Intl.NumberFormatOptions): (value: number) => number {
  if (options.notation !== undefined && options.notation !== "standard") return (value) => value;
  // The options decide what is rounded, and not the language: written in one that can be read.
  const plain = numberFormat("en-US", {
    ...options,
    ...{ numberingSystem: "latn", useGrouping: false, signDisplay: "auto" },
    ...(options.style === "currency" && { currencySign: "standard" }),
  });
  const whole = options.style === "percent" ? 100 : 1;
  return (value) => {
    if (!Number.isFinite(value)) return value;
    const digits = plain.formatToParts(value).filter(({ type }) => NUMERAL.has(type));
    return Number(digits.map((part) => part.value).join("")) / whole;
  };
}

/** `amount` without what adding floats leaves: 0.7 + 0.1 is 0.8, also for who rounds it down. */
export const withoutNoise = (amount: number) => Number(amount.toPrecision(15));

/** The most decimals a line's label is looked at with, past those its number has. */
const MORE_DIGITS = 6;

/** How many decimals a number has: none in 20, two in 0.25, and none that adding floats left. */
function decimalsOf(amount: number): number {
  const [digits = "", power = 0] = String(withoutNoise(amount)).split("e");
  const decimals = (digits.split(".")[1]?.length ?? 0) - Number(power);
  // Twenty is the most every engine takes.
  return Math.min(Math.max(decimals, 0), 20 - MORE_DIGITS);
}

/** Whether `long` is `short` with nothing but noughts more behind its number: „1 s“ and „1,000 s“. */
function saysNoMore(short: string, long: string): boolean {
  let same = 0;
  while (same < short.length && short[same] === long[same]) same++;
  const rest = short.slice(same);
  return long.endsWith(rest) && /^\D?0*$/.test(long.slice(same, long.length - rest.length));
}

/**
 * How many decimals a function is told for each of `lines`: the fewest that say where the line stands.
 * Those of its number, unless the function counts in another unit (1500 ms are „1,5 s“, half a minute
 * is „30 s“): then as many as leave nothing but noughts out. Lines no decimals end („1,666 min“) get
 * one more, or as many as it takes to tell every line from the others.
 */
function lineDecimals(
  lines: readonly number[],
  write: (line: number, decimals: number) => string,
): Map<number, number> {
  const needs = new Map<number, number>();
  const endless: number[] = [];
  for (const line of lines) {
    const own = decimalsOf(line);
    const whole = write(line, own + MORE_DIGITS);
    const fewest = Array.from({ length: own + MORE_DIGITS }, (_, digits) => digits).find((digits) =>
      saysNoMore(write(line, digits), whole),
    );
    needs.set(line, fewest ?? own);
    if (fewest === undefined) endless.push(line);
  }
  if (endless.length === 0) return needs;
  for (let digits = 1; digits < MORE_DIGITS; digits++) {
    for (const line of endless) needs.set(line, decimalsOf(line) + digits);
    if (new Set([...needs].map(([line, each]) => write(line, each))).size === needs.size) break;
  }
  return needs;
}

/**
 * Whether a size is written as nothing: as nought is, as nought in another unit („0 ms“) or as less
 * than something („< 0,1 s“). A sign before it would say more than is known.
 */
export const isNothing = (size: string, nought: string) =>
  size === nought || size.startsWith("<") || (/\d/.test(size) && !/[1-9]/.test(size));

/** How often a difference is doubled at most, until a format has words for it. */
const DOUBLED = 64;

/**
 * How far a value is from its goal to who reads both, and so whether it has reached it (0):
 *
 * - Two that differ only by what adding floats leaves are the same.
 * - Two that are written the same are, on whichever side the value lies: „5,0“ for 4.97 and for 5.
 *   Nobody reads „5,0 von 5,0“ and beside it that something is missing. Not so where what lies between
 *   them is written finer than the two (`isFiner`): „1,5 Mio. €“ of „1,5 Mio. €“ may be short by
 *   „80.000 €“, which is true and worth knowing. There they are only the same where it is no
 *   more than the least there are words for: „3“ of „3“ is not short by „1“.
 * - Two that are written apart never are: „4,9“ is not „5,0“. It is what lies between them, or where
 *   that would be written as nothing the least the format has words for, so „0,1“ and never „0,0“.
 */
export function farApart(
  { value: write, isFiner }: Pick<ChartFormat, "value" | "isFiner">,
  one: number,
  other: number,
): number {
  if (one === other) return 0;
  const apart = Math.abs(one - other);
  // Not a number, or endless: nothing to read, and never the same.
  if (!Number.isFinite(apart)) return apart;
  if (apart <= 1e-9 * Math.max(Math.abs(one), Math.abs(other))) return 0;
  const nought = write(0);
  const isNone = (amount: number) => isNothing(write(amount), nought);
  if (write(one) === write(other)) {
    const larger = Math.max(Math.abs(one), Math.abs(other));
    // Half of it still has words: it is not only the least step there is, rounded up.
    return isFiner(apart, larger) && !isNone(apart / 2) ? apart : 0;
  }
  if (!isNone(withoutNoise(apart))) return apart;
  let least = apart;
  for (let times = 0; times < DOUBLED && isNone(least); times++) least *= 2;
  // A function may have no words for any amount: it is as far then as it is.
  return isNone(least) ? apart : least;
}

/** Of a function in one language: its key as text would be the same for all of them. */
const writers = new WeakMap<ChartFormatFunction, Map<string, ChartFormat>>();

/** How a chart writes its numbers by a function (`ChartFormatFunction`). */
function functionFormat(locale: Intl.LocalesArgument, write: ChartFormatFunction): ChartFormat {
  const language = String([locale].flat()[0]);
  const found = writers.get(write)?.get(language);
  if (found) return found;
  const plain = numberFormat(locale);
  const percent = numberFormat(locale, shareOptions);
  const minus = plain.formatToParts(-1).find(({ type }) => type === "minusSign")?.value ?? "-";
  const say = (amount: number, options: Parameters<ChartFormatFunction>[1]) => {
    if (!Number.isFinite(amount)) return plain.format(amount);
    const own = withoutNoise(amount);
    const text = write(own, options);
    if (own >= 0 || text !== write(0, options)) return text;
    // Written like nought: it is that little, or the function has no words for less than nought.
    const size = write(-own, options);
    return isNothing(size, text) ? text : `${minus}${size}`;
  };
  const value = (amount: number) => say(amount, { locale: language });
  const atLine = (line: number, decimals: number) => say(line, { locale: language, decimals });
  const chart: ChartFormat = {
    value,
    axisFor: (ticks, own) => {
      const steps = ticks.filter((tick) => tick !== own && Number.isFinite(tick));
      const needs = lineDecimals(steps, atLine);
      return (amount) =>
        amount === own ? value(amount) : atLine(amount, needs.get(amount) ?? decimalsOf(amount));
    },
    share: (amount) => percent.format(amount),
    written: withoutNoise,
    isFiner: () => false,
  };
  writers.set(write, (writers.get(write) ?? new Map<string, ChartFormat>()).set(language, chart));
  return chart;
}

const cache = new Map<string, ChartFormat>();

/**
 * How a chart writes its numbers in `locale` by its `format`: a value in its band's options,
 * an axis in the last band's (`ChartNumberFormat`), or both by a function.
 */
export function chartFormat(
  locale: Intl.LocalesArgument = "de-DE",
  format: ChartNumberFormat | ChartFormatFunction = {},
): ChartFormat {
  if (typeof format === "function") return functionFormat(locale, format);
  const key = JSON.stringify([locale, format]);
  const found = cache.get(key);
  if (found) return found;
  const axisFrom = axisFormat(format);
  const percent = numberFormat(locale, shareOptions);
  const bands = bandsOf(format).map(({ below, options }) => ({
    below,
    writer: numberFormat(locale, options),
    read: readBack(options),
    short: isShortForm(options),
  }));
  const chart: ChartFormat = {
    value: (value) => bandFor(bands, value)?.writer.format(value) ?? String(value),
    // Nothing is kept per set of lines: the format behind it is the cached one of its options.
    axisFor: (ticks) => {
      const axis = numberFormat(locale, axisOptions(axisFrom, ticks, locale));
      return (value) => axis.format(value);
    },
    share: (value) => percent.format(value),
    written: (value) => bandFor(bands, value)?.read(value) ?? value,
    isFiner: (small, value) => {
      const band = bandFor(bands, value);
      return band !== undefined && (band.short || bandFor(bands, small) !== band);
    },
  };
  cache.set(key, chart);
  return chart;
}
