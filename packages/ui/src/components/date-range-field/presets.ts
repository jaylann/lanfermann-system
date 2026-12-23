import type { DateRange } from "@/components/calendar/calendar";
import { parseIsoDate, toIsoDate } from "@/internal/iso-date";

/**
 * A range offered in a `DateRangeField`'s sheet, to be taken with one press: „Letzte 28 Tage“.
 * Its days are worked out from today, so the range moves on with the calendar. Server-safe.
 */
export type DateRangePreset = {
  /** What it is called in the sheet, and in the field once it is chosen: „Letzte 28 Tage“. */
  label: string;
  /** The range on a given day (an ISO date), both ends as ISO dates. */
  range: (today: string) => DateRange;
  /**
   * Set by `lastDays` when it was given no name of its own: how many days it looks back. The
   * field then names the preset in its language („Letzte 28 Tage“, "Last 28 days") in place of
   * `label`, which a helper without hooks can only say in German.
   */
  days?: number;
  /**
   * What the page calls it, when it is picked (`onPresetPick`) and when it is the chosen one
   * (`preset`): a key that stays when the label changes language, such as `"last-28"`. Without one,
   * `presetId` gives `last-<days>` for a preset that counts days, else its `label`.
   */
  id?: string;
};

/**
 * What a `DateRangeField` calls a preset in `preset`, `onPresetChange` and `onPresetPick`: its
 * `id`, else `last-<days>` where it counts days (`lastDays`), else its `label`.
 */
export function presetId(preset: DateRangePreset): string {
  if (preset.id !== undefined) return preset.id;
  return preset.days === undefined ? preset.label : `last-${preset.days}`;
}

/**
 * The last `count` days, today included: `lastDays(7)` on 21 November is 15 to 21 November. The
 * range a dashboard looks back over, „Letzte 7 Tage“, 28 or 90. Without a `label` the field
 * names it in the language of its `LocaleProvider`; a `label` is said as it is. The second
 * argument may also be `{ label, id }`; the id is `last-<count>` unless given, a label or not.
 */
export function lastDays(
  count: number,
  named?: string | { label?: string; id?: string },
): DateRangePreset {
  const { label, id } = typeof named === "string" ? { label: named, id: undefined } : (named ?? {});
  return {
    label: label ?? `Letzte ${count} Tage`,
    id: id ?? `last-${count}`,
    ...(label === undefined ? { days: count } : null),
    range: (today) => {
      const end = parseIsoDate(today);
      if (!end) return { from: "", to: "" };
      // Counted in days of the calendar, not in hours: a change to summer time moves nothing.
      const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (count - 1));
      return { from: toIsoDate(start), to: today };
    },
  };
}

/** The days of a range, without the times a range with `time` carries. */
function days(range: DateRange): DateRange {
  return { from: range.from.slice(0, 10), to: range.to.slice(0, 10) };
}

/**
 * The preset whose days are the range's on that day, if one is. `widen` turns a preset's days
 * into what the field holds (the whole months a field of months takes).
 */
export function presetOf(
  presets: readonly DateRangePreset[] | undefined,
  range: DateRange,
  today: string,
  widen: (days: DateRange) => DateRange = (same) => same,
): DateRangePreset | undefined {
  if (!presets || !today || range.from === "") return undefined;
  const chosen = days(range);
  return presets.find((preset) => {
    const offered = widen(preset.range(today));
    return offered.from === chosen.from && offered.to === chosen.to;
  });
}

/** The preset with an id, if there is one: none has `null` or `undefined`. */
export function presetById(
  presets: readonly DateRangePreset[] | undefined,
  id: string | null | undefined,
): DateRangePreset | undefined {
  return presets?.find((preset) => presetId(preset) === id);
}

/**
 * The preset a range stands for: the one the page names by its id, whatever its days are, and
 * none where the page says so (`null`). Without an id, or with one no preset has, it is told by
 * its days (`presetOf`). No range is no preset, whatever the id says.
 */
export function chosenPreset(
  presets: readonly DateRangePreset[] | undefined,
  id: string | null | undefined,
  range: DateRange,
  today: string,
  widen?: (days: DateRange) => DateRange,
): DateRangePreset | undefined {
  if (id === null || range.from === "") return undefined;
  return presetById(presets, id) ?? presetOf(presets, range, today, widen);
}
