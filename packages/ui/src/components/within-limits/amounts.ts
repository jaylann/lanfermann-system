/**
 * How a `WithinLimits` writes its amounts: a figure rounded as the caller asks, but never so far
 * that it contradicts its verdict, and a limit never rounded. Pure and server-safe.
 */
import { type ChartNumberFormat, compact, optionsFor } from "@/internal/chart/format";
import { numberFormatter } from "@/lib/format";

import { endsOn, type Limits, standingOf, type Stood } from "./limits";

/**
 * How amounts are written: `Intl.NumberFormat` options, bands of them by size (`ChartNumberFormat`),
 * or a function that writes one amount as text. The function is called with the list's locale as the
 * kit's own are, so `formatDuration` („7,5 s“) can be handed over as it is.
 */
export type WithinLimitsFormat =
  ChartNumberFormat | ((amount: number, options: { locale: string }) => string);

/** An amount as its figure is written, then without its unit, then short as well: „2,4 Mio.“. */
export type Writes = Record<"full" | "bare" | "short", (amount: number) => string>;

/** Writes each amount once: a row says the same few at every width it is drawn for. */
function once(write: (amount: number) => string): (amount: number) => string {
  const written = new Map<number, string>();
  return (amount) => {
    const text = written.get(amount) ?? write(withoutNoise(amount));
    written.set(amount, text);
    return text;
  };
}

/** `amount` without what adding floats leaves: 0.7 + 0.1 is 0.8, also for who rounds it down. */
const withoutNoise = (amount: number) => Number(amount.toPrecision(15));

/** The most decimals a limit is written with: past them is only what adding floats leaves. */
const MOST = 12;

/**
 * How a limit is written: as a figure is, but never rounded. A function's words are its own: nobody
 * else can shorten them, so all three are the same.
 */
export function writesOf(format: WithinLimitsFormat | undefined, language: string): Writes {
  if (typeof format === "function") {
    const write = once((amount) => format(amount, { locale: language }));
    return { full: write, bare: write, short: write };
  }
  const exact = (amount: number) => {
    const options = optionsFor(format, amount);
    const least = numberFormatter(language, options).resolvedOptions().minimumFractionDigits ?? 0;
    return numberFormatter(language, {
      ...options,
      minimumFractionDigits: least,
      maximumFractionDigits: Math.max(MOST, least),
      // What else would round it.
      minimumSignificantDigits: undefined,
      maximumSignificantDigits: undefined,
      roundingIncrement: undefined,
    });
  };
  const bare = (amount: number, how: Intl.NumberFormat) =>
    how
      .formatToParts(amount)
      .filter(({ type }) => type !== "unit" && type !== "currency" && type !== "percentSign")
      .map(({ value }) => value)
      .join("")
      .trim();
  return {
    full: once((amount) => exact(amount).format(amount)),
    bare: once((amount) => bare(amount, exact(amount))),
    short: once((amount) =>
      bare(amount, numberFormatter(language, compact(optionsFor(format, amount), MOST, 0))),
    ),
  };
}

/** How many more decimals a figure gets at most to stand on its own side of a limit. */
const MORE = 3;
/** The most of either kind of digit every engine takes. */
const MOST_DIGITS = 20;

/** `options` with `more` decimals, and as many more digits where those are what is counted. */
function withMore(
  options: Intl.NumberFormatOptions,
  language: string,
  more: number,
): Intl.NumberFormatOptions {
  const {
    minimumFractionDigits,
    maximumFractionDigits,
    minimumSignificantDigits,
    maximumSignificantDigits,
    roundingPriority,
  } = numberFormatter(language, options).resolvedOptions();
  const raised = (digits: number | undefined) =>
    digits === undefined ? undefined : Math.max(digits, Math.min(digits + more, MOST_DIGITS));
  return {
    ...options,
    minimumFractionDigits,
    maximumFractionDigits: raised(maximumFractionDigits),
    minimumSignificantDigits,
    maximumSignificantDigits: raised(maximumSignificantDigits),
    roundingPriority,
    // Steps of 5 are what a caller asks for, but not what tells two amounts apart.
    roundingIncrement: undefined,
  };
}

/** The number that is read where `amount` is written with `options`: 25.1 where 25.104 is „25,1 mm“. */
function readAs(amount: number, options: Intl.NumberFormatOptions, language: string): number {
  // In digits `Number` knows, whatever ones the language has.
  const format = numberFormatter(language, { ...options, numberingSystem: "latn" });
  const digits = format
    .formatToParts(amount)
    .map(({ type, value }) =>
      type === "integer" || type === "fraction" ? value : type === "decimal" ? "." : "",
    )
    .join("");
  const size = Number(digits);
  if (size === 0) return 0;
  return Math.sign(amount) * size * 10 ** powerOf(Math.abs(amount) / size, format);
}

/**
 * The power of ten a written number stands for: a percent counts in hundredths, „1,2 Mio.“ in
 * millions. `times` is how often the written number goes into the amount, but for its rounding.
 */
function powerOf(times: number, format: Intl.NumberFormat): number {
  const { style, notation } = format.resolvedOptions();
  const one = style === "percent" ? -2 : 0;
  if (notation === "standard") return one;
  const power = Math.round(Math.log10(times));
  // Said short, what is less than one is written as it is.
  return notation === "compact" ? Math.max(one, power) : power;
}

/** The limit a value was judged by: where fair begins, or poor. */
function limitPast({ verdict, side }: Stood, limits: Limits): number | undefined {
  if (!side) return undefined;
  const [good, fair] = endsOn(limits, side);
  return verdict === "poor" ? (fair ?? good) : good;
}

/**
 * The figure of a row, as the caller has it rounded, unless it would then belie the verdict beside
 * it: 25.104 where good ends at 25.1 is „25,104 mm“, not „25,1 mm, mittel“. It gets the fewest decimals
 * more with which the written number has the verdict of the real one. Where a few are not enough, or
 * a function writes it, whose decimals nobody can add, it is said as a bound: „über 25,1 mm“.
 */
export function figureOf(
  given: number,
  stood: Stood | null,
  limits: Limits | null,
  format: WithinLimitsFormat | undefined,
  language: string,
  { full, above, below }: Pick<Writes, "full"> & { above: string; below: string },
): string {
  const amount = withoutNoise(given);
  const past = stood && limits ? limitPast(stood, limits) : undefined;
  const asBound = () => `${stood?.side === "over" ? above : below} ${full(past!)}`;

  if (typeof format === "function") {
    const text = full(amount);
    return past !== undefined && text === full(past) ? asBound() : text;
  }

  const options = optionsFor(format, amount);
  const write = (how: Intl.NumberFormatOptions) => numberFormatter(language, how).format(amount);
  if (!stood || !limits) return write(options);
  const isTrue = (how: Intl.NumberFormatOptions) => {
    const read = standingOf(readAs(amount, how, language), limits);
    return read.verdict === stood.verdict && read.side === stood.side;
  };
  if (isTrue(options)) return write(options);
  for (let more = 0; more <= MORE; more++) {
    const finer = withMore(options, language, more);
    if (isTrue(finer)) return write(finer);
  }
  return past === undefined ? write(options) : asBound();
}
