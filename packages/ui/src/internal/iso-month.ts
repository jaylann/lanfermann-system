/**
 * Whole months, for a `DateRangeField` with `granularity="month"`. A range of months travels as
 * the days it spans (`{ from: "2026-09-01", to: "2026-11-30" }`), so a field of months and a
 * field of days hand on the same value. These helpers write a month the way the language does
 * („Nov. 2026“, "Nov 2026"), read one back as it is typed, and say whether a month lies within
 * a field's `min` and `max`.
 *
 * Pure data and functions: no "use client", safe to test without a browser.
 */

import { dateFormatter } from "@/lib/format";
import { type Locale, localeTags } from "@/locale/messages";

import { type IsoRange, type LimitWords, parseIsoDate, rangeCuts, toIsoDate } from "./iso-date";

/** A month as its year and its place in the year, 0 for January, as `Date` counts them. */
export type YearMonth = { year: number; month: number };

/** A month as one number that counts on through the years: the next month is one more. */
export const monthNumber = ({ year, month }: YearMonth): number => year * 12 + month;

/** The month a `monthNumber` stands for. */
export const fromMonthNumber = (count: number): YearMonth => ({
  year: Math.floor(count / 12),
  month: ((count % 12) + 12) % 12,
});

/** The month a day (an ISO date, or an ISO moment) lies in; `undefined` for anything else. */
export function monthOf(iso: string): YearMonth | undefined {
  const date = parseIsoDate(iso.slice(0, 10));
  return date && { year: date.getFullYear(), month: date.getMonth() };
}

/** The first day of a month, as an ISO date. */
const firstDayOf = ({ year, month }: YearMonth): string => toIsoDate(new Date(year, month, 1));

/** The last day of a month, as an ISO date. */
const lastDayOf = ({ year, month }: YearMonth): string => toIsoDate(new Date(year, month + 1, 0));

/** The days of the months from `from` to `to`, both whole: the value of a field of months. */
export function monthsAsDays(from: YearMonth, to: YearMonth): IsoRange {
  const [first, last] = monthNumber(from) <= monthNumber(to) ? [from, to] : [to, from];
  return { from: firstDayOf(first), to: lastDayOf(last) };
}

/**
 * A range of days widened to the whole months it touches: `{ 2026-12-01, 2026-12-14 }` is
 * December. No range stays none.
 */
export function wholeMonths(range: IsoRange): IsoRange {
  const months = monthsOf(range);
  return months ? monthsAsDays(months.from, months.to) : { from: "", to: "" };
}

/** The months a range of days touches, its first and its last; `undefined` for no range. */
export function monthsOf(range: IsoRange): { from: YearMonth; to: YearMonth } | undefined {
  const from = monthOf(range.from);
  const to = monthOf(range.to);
  return from && to ? { from, to } : undefined;
}

/**
 * Whether a month lies wholly before `min` or wholly after `max` (ISO dates). A month the limits
 * cut is within them: one of its days can be chosen, and a report of the month still counts.
 */
export function monthOutside(month: YearMonth, min?: string, max?: string): boolean {
  return Boolean((min && lastDayOf(month) < min) || (max && firstDayOf(month) > max));
}

/**
 * Why a month cannot be chosen, as a sentence handed the limits as months („Sept. 2026“);
 * nothing if it is within them (`monthOutside`).
 */
export function outsideMonths(
  month: YearMonth,
  min: string | undefined,
  max: string | undefined,
  words: LimitWords,
  locale: Locale,
): string | undefined {
  if (!monthOutside(month, min, max)) return undefined;
  const first = min ? monthOf(min) : undefined;
  const last = max ? monthOf(max) : undefined;
  if (first && last) return words.between(formatMonth(first, locale), formatMonth(last, locale));
  if (first) return words.from(formatMonth(first, locale));
  return last && words.until(formatMonth(last, locale));
}

// --- names ----------------------------------------------------------------------------------------

/**
 * The months of a language as they are written beside a year: „Jan.“, „März“, „Sept.“, and in
 * English "Jan", "Mar", "Sep". The same names stand in the cells of the grid and in the field.
 */
const shortNames = new Map<Locale, readonly string[]>();

export function monthNames(locale: Locale): readonly string[] {
  const known = shortNames.get(locale);
  if (known) return known;
  // Beside a year, as the field writes it: on its own a German month is written without its
  // dot („Sep“), which is not how it reads in a date.
  const format = dateFormatter(localeTags[locale], { month: "short", year: "numeric" });
  const names = Array.from(
    { length: 12 },
    (_, month) =>
      format.formatToParts(new Date(2026, month, 1)).find((part) => part.type === "month")?.value ??
      String(month + 1),
  );
  shortNames.set(locale, names);
  return names;
}

/** A month with its year, the way the language writes it: „Nov. 2026“, "Nov 2026". */
export function formatMonth(month: YearMonth, locale: Locale): string {
  return `${monthNames(locale)[month.month]} ${month.year}`;
}

/**
 * The months a range of days spans, written: „Nov. 2026“ for one, „Sept. – Nov. 2026“ for several
 * in one year (the year once), „Nov. 2026 – Jan. 2027“ across years; `""` for no range.
 */
export function formatMonthRange(range: IsoRange, locale: Locale): string {
  const months = monthsOf(range);
  if (!months) return "";
  const to = formatMonth(months.to, locale);
  if (monthNumber(months.from) === monthNumber(months.to)) return to;
  // The year once only when the first month comes first in it: a start written without a year is
  // read as the latest such month up to the end, so „Nov. – Sept. 2026“ would mean Nov. 2025.
  const from =
    months.from.year === months.to.year && months.from.month < months.to.month
      ? monthNames(locale)[months.from.month]
      : formatMonth(months.from, locale);
  return `${from} – ${to}`;
}

/** „Nov. 2026“, in English "Nov 2026": what a field of one month shows as its example. */
export function exampleMonth(locale: Locale): string {
  return formatMonth({ year: 2026, month: 10 }, locale);
}

/** „Sept. – Nov. 2026“, in English "Sep – Nov 2026": the short way a range of months is typed. */
export function exampleMonthRange(locale: Locale): string {
  return formatMonthRange({ from: "2026-09-01", to: "2026-11-30" }, locale);
}

// --- reading --------------------------------------------------------------------------------------

/** Lower case, without accents and a final dot: „März“ and "marz" are the same word. */
const fold = (word: string) =>
  word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\.$/, "");

/** Every way a language's month is typed, folded, to its place in the year. */
const typedNames = new Map<Locale, Map<string, number>>();

function monthsByName(locale: Locale): Map<string, number> {
  const known = typedNames.get(locale);
  if (known) return known;
  const long = dateFormatter(localeTags[locale], { month: "long" });
  const alone = dateFormatter(localeTags[locale], { month: "short" });
  const names = new Map<string, number>();
  monthNames(locale).forEach((name, month) => {
    const date = new Date(2026, month, 1);
    const whole = long.format(date);
    // The whole name, the short one beside a year and on its own, and its first three and four
    // letters („Sep“, "Sept").
    for (const way of [whole, name, alone.format(date), whole.slice(0, 3), whole.slice(0, 4)]) {
      names.set(fold(way), month);
    }
  });
  typedNames.set(locale, names);
  return names;
}

/** A month as it is typed, and whether a year was typed with it. */
type TypedMonth = YearMonth & { yearGiven: boolean };

const year = (typed: string | undefined, today: Date) =>
  typed === undefined
    ? today.getFullYear()
    : typed.length === 2
      ? 2000 + Number(typed)
      : Number(typed);

/** A month typed, with a year of four digits that is one (not „0026“, which `Date` puts in 1926). */
function readMonth(text: string, locale: Locale, today: Date): TypedMonth | undefined {
  const read = readAnyMonth(text, locale, today);
  return read && read.year >= 1000 ? read : undefined;
}

function readAnyMonth(text: string, locale: Locale, today: Date): TypedMonth | undefined {
  const typed = text.trim();
  const iso = /^(\d{4})-(\d{1,2})$/.exec(typed);
  if (iso) {
    const month = Number(iso[2]) - 1;
    return month >= 0 && month < 12 ? { year: Number(iso[1]), month, yearGiven: true } : undefined;
  }
  const digits = /^(\d{1,2})\s*[./]\s*(\d{4}|\d{2})$/.exec(typed);
  if (digits) {
    const month = Number(digits[1]) - 1;
    return month >= 0 && month < 12
      ? { year: year(digits[2], today), month, yearGiven: true }
      : undefined;
  }
  const named = /^(\p{L}+\.?)\s*(\d{4}|\d{2})?$/u.exec(typed);
  if (!named?.[1]) return undefined;
  const month = monthsByName(locale).get(fold(named[1]));
  if (month === undefined) return undefined;
  return { year: year(named[2], today), month, yearGiven: named[2] !== undefined };
}

/**
 * Reads one typed month: „Nov. 2026“, „November 2026“, „nov 26“, „11.2026“, „11/26“, „2026-11“,
 * and in English "Nov 2026", "November 26". A month without a year is in this year. `undefined`
 * if it is not a month.
 */
export function parseMonth(
  text: string,
  locale: Locale,
  today: Date = new Date(),
): YearMonth | undefined {
  const read = readMonth(text, locale, today);
  return read && { year: read.year, month: read.month };
}

/**
 * Reads typed months: one, or a range with a dash, a hyphen, „bis“ or "to": „Sept. – Nov.
 * 2026“, „11.2026 bis 2.2027“. A start without a year takes the end's, or the year before where
 * it would then come after the end („Nov. – Feb. 2027“); an end without a year after a start
 * with one takes the start's, or the year after („Nov. 2026 – Feb.“). The two ends come back in
 * order, one
 * month as a range of itself; `undefined` if the text is not months.
 */
export function parseMonthRange(
  text: string,
  locale: Locale,
  today: Date = new Date(),
): { from: YearMonth; to: YearMonth } | undefined {
  const typed = text.trim();
  const one = parseMonth(typed, locale, today);
  if (one) return { from: one, to: one };
  for (const [left, right] of rangeCuts(typed, locale)) {
    if (left === "" || right === "") continue;
    const end = readMonth(right, locale, today);
    if (!end) continue;
    const start = readMonth(left, locale, new Date(end.year, 0, 1));
    if (!start) continue;
    const from =
      !start.yearGiven && start.month > end.month
        ? { year: end.year - 1, month: start.month }
        : { year: start.year, month: start.month };
    const to =
      start.yearGiven && !end.yearGiven
        ? { year: start.year + (end.month < start.month ? 1 : 0), month: end.month }
        : { year: end.year, month: end.month };
    return monthNumber(from) <= monthNumber(to) ? { from, to } : { from: to, to: from };
  }
  return undefined;
}
