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
   * together (`axisDigits`), so a quarter step reads „0,25“ and not „0,3“.
   */
  axisFor: (ticks: readonly number[]) => (value: number) => string;
  /** A share of a whole, „38 %“. */
  share: (value: number) => string;
  /**
   * The number a value is read as once it is written: 127.6 in whole numbers is 128. For a figure
   * that stands beside the two it comes from, so that a reader who works it out gets the same.
   */
  written: (value: number) => number;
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

/** The options an axis starts from: the last band's, the one of the largest values. */
export function axisFormat(format: ChartNumberFormat | undefined): Intl.NumberFormatOptions {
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
 * hundredths; in bands, every band so. The default of a chart's `integer`.
 */
export function writesWhole(format: ChartNumberFormat | undefined): boolean {
  if (format === undefined) return false;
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

const cache = new Map<string, ChartFormat>();

/**
 * How a chart writes its numbers in `locale` by its `format`: a value in its band's options,
 * an axis in the last band's (`ChartNumberFormat`).
 */
export function chartFormat(
  locale: Intl.LocalesArgument = "de-DE",
  format: ChartNumberFormat = {},
): ChartFormat {
  const key = JSON.stringify([locale, format]);
  const found = cache.get(key);
  if (found) return found;
  const axisFrom = axisFormat(format);
  const percent = numberFormat(locale, shareOptions);
  const bands = bandsOf(format).map(({ below, options }) => ({
    below,
    writer: numberFormat(locale, options),
    read: readBack(options),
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
  };
  cache.set(key, chart);
  return chart;
}
