/**
 * How the system writes numbers and moments: German by default („1.234,50 €“, „38 %“, „vor 5
 * Minuten“), the same way in a table cell, a chart, a `RollingNumber` and a sentence, because
 * they all take their formats from here.
 *
 * - A value that rounds to zero never shows a minus („-0“): `signDisplay` is `negative` unless
 *   the caller says otherwise.
 * - A percent is a share: `formatPercent(0.38)` is „38 %“.
 * - Formats are cached by what they are, so options written inline cost nothing per call.
 *
 * Server-safe. Nothing here reads the clock unless the caller leaves out `now`.
 */

import { momentIn, wallTimeOf } from "@/internal/wall-time";
import { getMessages, type Locale } from "@/locale/messages";

/**
 * A moment: a `Date`, milliseconds, or an ISO string. An ISO date alone is that day's midnight, and
 * one with a time and no zone that time of day: where the code runs, or in the `timeZone` a
 * function takes.
 */
export type TimeValue = Date | string | number;

/** An ISO date without a time: `2026-11-14`. */
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * A moment as milliseconds. An ISO date without a time (`2026-11-14`) is local midnight, and so
 * is the first day of a month (`2026-11`) or a year (`2026`) written without a day: `Date` would
 * read those two in UTC, which west of it is the evening before, in the month before.
 */
export function toTime(value: TimeValue): number {
  return momentIn(value);
}

const DEFAULT_LOCALE = "de-DE";

/** A key for a locale: an `Intl.Locale` says its tag, everything else is written out. */
function keyOf(locale: Intl.LocalesArgument, options: object | undefined): string {
  const tag = locale instanceof Intl.Locale ? locale.toString() : locale;
  return JSON.stringify([tag, options]);
}

const numberFormats = new Map<string, Intl.NumberFormat>();

/**
 * The cached `Intl.NumberFormat` every number of the system is written with: German by default,
 * and a minus only where there is something below zero (`signDisplay: "negative"`).
 */
export function numberFormatter(
  locale: Intl.LocalesArgument = DEFAULT_LOCALE,
  options?: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const key = keyOf(locale, options);
  let format = numberFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(locale, { signDisplay: "negative", ...options });
    numberFormats.set(key, format);
  }
  return format;
}

/** Below this a number is what adding floats leaves of a 0 (`0.1 + 0.2 - 0.3`), not an amount. */
const NOISE = 1e-9;

/**
 * A number as `format` writes it, except that one too small for its last decimal says so („< 0,01 %“)
 * and does not read as a 0: a 0 is written for a 0 alone. Internal: the entry does not export it.
 */
export function neverAsZero(value: number, format: Intl.NumberFormat): string {
  const size = Math.abs(value);
  const text = format.format(value);
  if (size < NOISE || size >= 1 || text !== format.format(0)) return text;
  const { maximumFractionDigits = 0, style } = format.resolvedOptions();
  const least = 10 ** -(maximumFractionDigits + (style === "percent" ? 2 : 0));
  return value < 0 ? `>\u00a0${format.format(-least)}` : `<\u00a0${format.format(least)}`;
}

/** The spaces a version of ICU may put into a date or a time where another puts a plain one. */
const ICU_SPACES = /[\u2009\u202f]/g;

/**
 * An `Intl.DateTimeFormat` that writes the same characters whichever ICU stands behind it.
 *
 * Which space goes around the dash of a range or before „AM“ is up to the version of ICU: Node
 * writes `Dec 21 – 27` with thin spaces (U+2009), Chromium with plain ones, and both a narrow
 * no-break one (U+202F) before „AM“ unless they patch it out. The server's text then is not the
 * browser's and React draws the tree again (#531). Here they are all plain, as Chromium writes
 * them.
 *
 * Only for dates and times: in a number a narrow or no-break space is typography („38 %“,
 * „1 234“ in French), the versions agree on it, and `numberFormatter` leaves it.
 */
class SteadyDateFormat extends Intl.DateTimeFormat {
  constructor(locale: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions) {
    super(locale, options);
    // `Intl`'s own `format` can be handed on without its object (`dates.map(date.format)`).
    this.format = this.format.bind(this);
  }

  override format(date?: Date | number): string {
    return super.format(date).replace(ICU_SPACES, " ");
  }

  override formatToParts(date?: Date | number): Intl.DateTimeFormatPart[] {
    return super.formatToParts(date).map(withPlainSpaces);
  }

  override formatRange(...ends: Parameters<Intl.DateTimeFormat["formatRange"]>): string {
    return super.formatRange(...ends).replace(ICU_SPACES, " ");
  }

  override formatRangeToParts(
    ...ends: Parameters<Intl.DateTimeFormat["formatRangeToParts"]>
  ): Intl.DateTimeRangeFormatPart[] {
    return super.formatRangeToParts(...ends).map(withPlainSpaces);
  }
}

function withPlainSpaces<Part extends { value: string }>(part: Part): Part {
  return { ...part, value: part.value.replace(ICU_SPACES, " ") };
}

const dateFormats = new Map<string, Intl.DateTimeFormat>();

/**
 * The cached `Intl.DateTimeFormat` every moment of the system is written with, a range too: its
 * spaces are the same on the server and in the browser (`SteadyDateFormat`), so nothing else in
 * the library makes one of its own (a test checks it).
 */
export function dateFormatter(
  locale: Intl.LocalesArgument = DEFAULT_LOCALE,
  options?: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = keyOf(locale, options);
  let format = dateFormats.get(key);
  if (!format) {
    format = new SteadyDateFormat(locale, options);
    dateFormats.set(key, format);
  }
  return format;
}

const relativeFormats = new Map<string, Intl.RelativeTimeFormat>();

function relativeFormatter(locale: Intl.LocalesArgument, style: "long" | "short") {
  const key = keyOf(locale, { style });
  let format = relativeFormats.get(key);
  if (!format) {
    format = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style });
    relativeFormats.set(key, format);
  }
  return format;
}

/** `Intl.NumberFormat` options and the language to write in. */
export type FormatOptions = Intl.NumberFormatOptions & {
  /** German unless given. */
  locale?: Intl.LocalesArgument;
};

/** A number in German: „1.234,5“. Decimals and the like as `Intl.NumberFormat` options. */
export function formatNumber(value: number, { locale, ...options }: FormatOptions = {}): string {
  return numberFormatter(locale, options).format(value);
}

export type MoneyOptions = FormatOptions & {
  /** The currency as its ISO code. Euro unless given. */
  currency?: string;
};

/**
 * An amount of money: „1.234,50 €“, cents always written, the way a price or an invoice reads.
 * Whole euros, as a dashboard's figures are written, with `maximumFractionDigits: 0`
 * („117.074 €“).
 */
export function formatMoney(
  value: number,
  { currency = "EUR", locale, ...options }: MoneyOptions = {},
): string {
  return numberFormatter(locale, { style: "currency", currency, ...options }).format(value);
}

/**
 * A share as a percent: `0.38` is „38 %“, whole by default. A change with its sign, as a
 * `StatChange` writes it: `{ signDisplay: "exceptZero" }` („+12 %“). One decimal:
 * `{ maximumFractionDigits: 1 }` („99,8 %“).
 */
export function formatPercent(share: number, { locale, ...options }: FormatOptions = {}): string {
  return numberFormatter(locale, { style: "percent", ...options }).format(share);
}

export type DurationOptions = {
  /** German unless given. */
  locale?: Intl.LocalesArgument;
  /**
   * The decimals of the seconds: exactly as many, and seconds for everything under a minute, so
   * the times of one text or column can be compared („2,0 s“, „1,2 s“, „0,9 s“). A span too short
   * for the last decimal says so („< 0,1 s“). From a minute on nothing changes („12 min 34 s“).
   */
  decimals?: number;
};

/** One step of a span's units: how many seconds it holds, and its symbol. */
const durationUnits = [
  { seconds: 86_400, symbol: "d" },
  { seconds: 3600, symbol: "h" },
  { seconds: 60, symbol: "min" },
  { seconds: 1, symbol: "s" },
] as const;

/**
 * A span of seconds as it is read, short, in its two largest units: „850 ms“, „2,4 s“, „42 s“,
 * „12 min 34 s“, „1 h 5 min“, „2 d 4 h“. For how long something took (a run, a build, a call);
 * a position in a recording is a `formatClock`. A unit that is zero is left out („12 min“), and
 * the span is rounded to its smaller unit first, so 59,6 minutes are „1 h“ and never
 * „59 min 60 s“. Under ten seconds a tenth is kept, under one the milliseconds. The symbols
 * are the international ones, the same in every language; only the decimal mark follows
 * `locale`. Each number keeps its symbol on its line (a no-break space). A span below zero, or
 * one that is no finite number, is „0 s“. With `decimals` the seconds keep as many.
 */
export function formatDuration(
  seconds: number,
  { locale, decimals }: DurationOptions = {},
): string {
  const span = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  // Rounded first here too: 59,96 with one decimal are „1 min“, never „60,0 s“.
  if (decimals !== undefined && Math.round(span * 10 ** decimals) < 60 * 10 ** decimals) {
    const exact = { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
    return `${neverAsZero(span, numberFormatter(locale, exact))}\u00a0s`;
  }
  const write = (amount: number, symbol: string, digits = 0) =>
    `${numberFormatter(locale, { maximumFractionDigits: digits }).format(amount)}\u00a0${symbol}`;
  if (span === 0) return write(0, "s");
  if (span < 0.9995) return write(Math.round(span * 1000), "ms");
  if (span < 9.95) return write(span, "s", 1);
  // The larger of the two units it is written in, and the one below it, which it is rounded to.
  const top = durationUnits.findIndex((unit, index) => {
    const below = durationUnits[index + 1]?.seconds ?? 1;
    return Math.round(span / below) * below >= unit.seconds;
  });
  const large = durationUnits[top === -1 ? durationUnits.length - 1 : top]!;
  const small = durationUnits[durationUnits.indexOf(large) + 1];
  if (!small) return write(Math.round(span), large.symbol);
  const rounded = Math.round(span / small.seconds) * small.seconds;
  const rest = (rounded % large.seconds) / small.seconds;
  const first = write(Math.floor(rounded / large.seconds), large.symbol);
  return rest === 0 ? first : `${first} ${write(rest, small.symbol)}`;
}

/**
 * A span of milliseconds as a clock reads it, without a unit: „0:42“, „12:05“, „1:02:03“. For a
 * position and a length side by side, as a player writes its time („0:42 / 3:10“). The seconds
 * are whole and counted down (59.9 seconds are „0:59“), and it reads the same in every
 * language. A negative span, or one that is not a finite number, is „0:00“.
 */
export function formatClock(ms: number): string {
  const total = Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 1000)) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const two = (part: number) => String(part).padStart(2, "0");
  const seconds = two(total % 60);
  return hours > 0 ? `${hours}:${two(minutes)}:${seconds}` : `${minutes}:${seconds}`;
}

export type DateOptions = {
  /** German unless given. */
  locale?: Intl.LocalesArgument;
  /**
   * The time zone a moment is written in: the reader's unless given, as `formatRelativeTime`
   * does. A page rendered on a server passes one (`"Europe/Berlin"`), so the server and the
   * browser write the same day. A date without a time ignores it, and a time written without a
   * zone (`"2026-11-30T14:05"`) is a time there.
   */
  timeZone?: string;
  /** The time of day after the date: „30. Nov. 2026, 14:05“. Not for a date without a time. */
  withTime?: boolean;
};

const DAY_PARTS = { day: "numeric", month: "short", year: "numeric" } as const;
const TIME_PARTS = { hour: "2-digit", minute: "2-digit" } as const;

/**
 * A date written out, the same in every place it is read: „30. Nov. 2026“ in German, „Nov 30,
 * 2026“ in English (`locale: "en-US"`). With `withTime`, „30. Nov. 2026, 14:05“, as a
 * `RelativeTime` writes a moment before it has a clock.
 *
 * An ISO date without a time (`"2026-11-30"`) is a day of the calendar, not a moment: it is
 * written as that day in every time zone, so a due date never moves to the 29th in New York.
 * An ISO string with a time and no zone (`"2026-11-30T14:05"`) is that day and time in `timeZone`,
 * and written as it stands. Everything else (a `Date`, milliseconds, an ISO string with its zone)
 * is a moment, written as the day it falls on in `timeZone`. `""` for what is no date.
 */
export function formatDate(
  value: TimeValue,
  { locale = DEFAULT_LOCALE, timeZone, withTime = false }: DateOptions = {},
): string {
  const day = typeof value === "string" ? ISO_DATE.exec(value) : null;
  if (day) {
    // The day as midnight in UTC, written in UTC: the same day wherever this runs.
    const month = Number(day[2]) - 1;
    const date = new Date(Date.UTC(Number(day[1]), month, Number(day[3])));
    // `2026-02-30` would roll over into March: it is no date.
    if (date.getUTCMonth() !== month || date.getUTCDate() !== Number(day[3])) return "";
    return dateFormatter(locale, { ...DAY_PARTS, timeZone: "UTC" }).format(date);
  }
  const time = momentIn(value, timeZone);
  if (!Number.isFinite(time)) return "";
  return dateFormatter(locale, {
    ...DAY_PARTS,
    ...(withTime ? TIME_PARTS : {}),
    ...(timeZone === undefined ? {} : { timeZone }),
  }).format(time);
}

export type RelativeTimeOptions = {
  /** The moment to count from. The clock's unless given. */
  now?: TimeValue;
  /** German unless given. */
  locale?: Intl.LocalesArgument;
  /** `short` for a tight place: „vor 5 Min.“, „vor 3 Std.“. */
  style?: "long" | "short";
  /**
   * The time zone the days are counted in (when „gestern“ begins) and the date is written in; a
   * day or a time written without a zone (`"2026-11-30"`) is one there. The reader's unless given.
   */
  timeZone?: string;
  /**
   * Under a minute ago. The locale table's `relativeTime.justNow` in a language the kit speaks
   * („gerade eben“, "just now"); `Intl`'s own word elsewhere.
   */
  justNow?: string;
  /**
   * Under a minute ahead. The locale table's `relativeTime.soon` in a language the kit speaks
   * („gleich“, "soon"); `Intl`'s own word elsewhere.
   */
  soon?: string;
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The day a moment falls on in a time zone, as a count of days, and its year. */
function dayOf(time: number, timeZone?: string) {
  const wall = wallTimeOf(time, timeZone);
  return { day: Math.floor(wall / DAY), year: new Date(wall).getUTCFullYear() };
}

/** The kit's language a tag is written in (`de-AT` is German), or none it speaks. */
function kitLocaleOf(locale: Intl.LocalesArgument): Locale | undefined {
  const tag = locale instanceof Intl.Locale ? locale.language : String(locale ?? "");
  if (/^de\b/i.test(tag)) return "de";
  if (/^en\b/i.test(tag)) return "en";
  return undefined;
}

/**
 * How long ago a moment was, or how long until it comes, the way people say it:
 *
 * | How far        | Written                                      |
 * | -------------- | -------------------------------------------- |
 * | under a minute | „gerade eben“, „gleich“ (`relativeTime`)     |
 * | under an hour  | „vor 5 Minuten“, „in 5 Minuten“              |
 * | the same day   | „vor 3 Stunden“                              |
 * | up to six days | „gestern“, „vorgestern“, „vor 3 Tagen“, „morgen“ |
 * | further        | the date: „12. Nov.“, „12. Nov. 2025“        |
 *
 * Days are counted by the calendar, not in blocks of 24 hours: last night at ten is „gestern“
 * at one in the morning. After a week the date says more than a count, as a `Timeline` writes
 * it. `""` for a moment that is not one.
 */
export function formatRelativeTime(
  value: TimeValue,
  {
    now,
    locale = DEFAULT_LOCALE,
    style = "long",
    timeZone,
    justNow,
    soon,
  }: RelativeTimeOptions = {},
): string {
  const time = momentIn(value, timeZone);
  const current = now === undefined ? Date.now() : momentIn(now, timeZone);
  if (!Number.isFinite(time) || !Number.isFinite(current)) return "";
  const words = relativeFormatter(locale, style);
  const ahead = time > current;
  const distance = Math.abs(time - current);

  if (distance < MINUTE) {
    // `Intl` says „jetzt“ / "now" both ways; the kit's table has a word for each direction.
    const kit = kitLocaleOf(locale);
    const table = kit === undefined ? undefined : getMessages(kit).relativeTime;
    if (ahead) return soon ?? table?.soon ?? words.format(0, "second");
    return justNow ?? table?.justNow ?? words.format(0, "second");
  }
  const sign = ahead ? 1 : -1;
  if (distance < HOUR) return words.format(sign * Math.floor(distance / MINUTE), "minute");

  const then = dayOf(time, timeZone);
  const today = dayOf(current, timeZone);
  const days = then.day - today.day;
  if (days === 0) return words.format(sign * Math.floor(distance / HOUR), "hour");
  if (Math.abs(days) <= 6) return words.format(days, "day");

  return dateFormatter(locale, {
    day: "numeric",
    month: "short",
    ...(then.year === today.year ? {} : { year: "numeric" }),
    ...(timeZone === undefined ? {} : { timeZone }),
  }).format(time);
}
