import { dateFormatter } from "@/lib/format";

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
 * The regions whose week does not start on Monday, by CLDR's week data: Sunday in the
 * Americas, much of Asia and southern Africa, Saturday in much of the Middle East. For an
 * engine without week info, so it agrees with one that has it on the common locales.
 */
const SUNDAY_FIRST = new Set(
  (
    "AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT " +
    "MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW"
  ).split(" "),
);
const SATURDAY_FIRST = new Set("AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY".split(" "));

/** The first day by the locale's region (`en` is the United States), Monday where unknown. */
function firstDayOfRegion(tag: Intl.Locale): IsoWeekday {
  let region: string | undefined;
  try {
    region = tag.maximize().region;
  } catch {
    // An engine that cannot add the likely region knows none: the ISO week.
    return 1;
  }
  if (region === undefined) return 1;
  if (SUNDAY_FIRST.has(region)) return 7;
  return SATURDAY_FIRST.has(region) ? 6 : 1;
}

/**
 * The day a week starts on in `locale`: Monday in German, Sunday in American English. Read from
 * `Intl.Locale`'s week info where the engine has it (`getWeekInfo()`, or `weekInfo` in older
 * engines). Where it has not (Firefox), from the locale's region (`US` for `en`): Sunday or
 * Saturday where CLDR says so, else Monday, the ISO week. Monday too for a tag that cannot be
 * read.
 *
 * The regions' table covers the common locales, so a server and a browser agree on them; for
 * a rarer one where they may not, pass `firstDay` to `weekByHour`.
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
  const first: unknown =
    typeof info === "object" && info !== null ? Reflect.get(info, "firstDay") : undefined;
  return isIsoWeekday(first) ? first : firstDayOfRegion(tag);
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

/**
 * An hour of the week from Monday, 16 November 2026, to take its name from. Counted and written
 * in UTC: a formatter is kept, and one in the reader's zone would name the hours of the zone it
 * was made in once that changes under an open page.
 */
const hourOfWeek = (weekday: number, hour = 0) => new Date(Date.UTC(2026, 10, 16 + weekday, hour));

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
  const short = dateFormatter(locale, { weekday: "short", timeZone: "UTC" });
  const long = dateFormatter(locale, { weekday: "long", timeZone: "UTC" });
  const hourName = dateFormatter(locale, { hour: "numeric", timeZone: "UTC" });

  const rows = Array.from({ length: 7 }, (_, place): HeatGridRow => {
    // 0 for Monday to 6 for Sunday, counted from the first day.
    const weekday = (first - 1 + place) % 7;
    const day = hourOfWeek(weekday);
    return {
      key: `day-${weekday}`,
      label: short.format(day).replace(/\.$/, ""),
      name: long.format(day),
      values: Array.from({ length: 24 }, (_, hour) => values[weekday]?.[hour] ?? null),
    };
  });

  const every = Math.max(1, Math.round(labelEvery));
  const columns = Array.from({ length: 24 }, (_, hour): HeatGridColumn => {
    const time = hourOfWeek(0, hour);
    // The hour and its half of the day where the locale has one („3 PM“), without a word after
    // it („14“, not „14 Uhr“), so the names stay short.
    const short = hourName
      .formatToParts(time)
      .filter((part) => part.type === "hour" || part.type === "dayPeriod")
      // „3“, not „03“: a column's label is a mark on a scale, not a time on a clock.
      .map((part) => (part.type === "hour" ? part.value.replace(/^0(?=\d)/, "") : part.value))
      .join(" ");
    return {
      key: `hour-${hour}`,
      label: hour % every === 0 ? short : "",
      // „3 Uhr“, as it is said, not „03 Uhr“.
      name: hourName.format(time).replace(/^0(?=\d)/, ""),
    };
  });

  return { rows, columns };
}
