import type { HeatGridColumn, HeatGridRow } from "./heat-grid";

/**
 * The week of a `HeatGrid` by weekday and hour: its rows and columns from a week of counts.
 * Pure and server-safe.
 */

/** A day of the week as ISO 8601 and `Intl.Locale`'s week info count it: 1 Monday to 7 Sunday. */
export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const isIsoWeekday = (value: unknown): value is IsoWeekday =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 7;

/**
 * The day a week starts on in `locale`: Monday in German, Sunday in American English. Read from
 * `Intl.Locale`'s week info where the engine has it (`getWeekInfo()`, or `weekInfo` in older
 * engines); Monday, the ISO week, where it has not (Firefox) or the tag cannot be read.
 *
 * A server and a browser that differ in this (an engine with week info on one side only) may
 * draw an English week differently: pass `firstDay` to `weekByHour` where that matters.
 */
export function firstDayOfWeek(locale: string): IsoWeekday {
  let tag: Intl.Locale;
  try {
    tag = new Intl.Locale(locale);
  } catch {
    // A tag `Intl` cannot read is a caller's mistake that should not break the page: the ISO week.
    return 1;
  }
  const getter: unknown = Reflect.get(tag, "getWeekInfo");
  const info: unknown =
    typeof getter === "function" ? Reflect.apply(getter, tag, []) : Reflect.get(tag, "weekInfo");
  if (typeof info !== "object" || info === null) return 1;
  const first: unknown = Reflect.get(info, "firstDay");
  return isIsoWeekday(first) ? first : 1;
}

export type WeekByHourOptions = {
  /** The locale the names are written in, and whose week it is. German when left out. */
  locale?: string;
  /** The first row's weekday, 1 Monday to 7 Sunday. The locale's (`firstDayOfWeek`) when left out. */
  firstDay?: IsoWeekday;
  /**
   * Every how many hours a column names its hour, so the names fit (3: „0“, „3“, „6“ …; 6 on a
   * phone). Every column still says its hour in the readout and the table.
   */
  labelEvery?: number;
};

/** A Monday, to name the weekdays from: 16 November 2026. */
const MONDAY = { year: 2026, month: 10, date: 16 };

/**
 * The rows and columns of a week by hour for a `HeatGrid`: seven rows from the locale's first
 * day of the week, each named by its weekday, and 24 columns, one per hour, named sparsely.
 *
 * `values` holds a row of 24 counts per weekday, **Monday first** (`values[0]` is Monday,
 * `values[6]` Sunday), whatever day the locale starts on: the rows are turned to it here. A
 * missing day or hour is a cell that cannot be counted yet.
 */
export function weekByHour(
  values: readonly (readonly (number | null)[])[],
  { locale = "de-DE", firstDay, labelEvery = 3 }: WeekByHourOptions = {},
): { rows: HeatGridRow[]; columns: HeatGridColumn[] } {
  const first = firstDay ?? firstDayOfWeek(locale);
  const short = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const long = new Intl.DateTimeFormat(locale, { weekday: "long" });
  const hourName = new Intl.DateTimeFormat(locale, { hour: "numeric" });

  const rows = Array.from({ length: 7 }, (_, place): HeatGridRow => {
    // 0 for Monday to 6 for Sunday, counted from the first day.
    const weekday = (first - 1 + place) % 7;
    const day = new Date(MONDAY.year, MONDAY.month, MONDAY.date + weekday);
    return {
      key: `day-${weekday}`,
      label: short.format(day).replace(/\.$/, ""),
      name: long.format(day),
      values: Array.from({ length: 24 }, (_, hour) => values[weekday]?.[hour] ?? null),
    };
  });

  const every = Math.max(1, Math.round(labelEvery));
  const columns = Array.from({ length: 24 }, (_, hour): HeatGridColumn => {
    const time = new Date(MONDAY.year, MONDAY.month, MONDAY.date, hour);
    // The hour and its half of the day where the locale has one („3 PM“), without a word after
    // it („14“, not „14 Uhr“), so the names stay short.
    const short = hourName
      .formatToParts(time)
      .filter((part) => part.type === "hour" || part.type === "dayPeriod")
      .map((part) => part.value)
      .join(" ");
    return {
      key: `hour-${hour}`,
      label: hour % every === 0 ? short : "",
      name: hourName.format(time),
    };
  });

  return { rows, columns };
}
