import type { HeatGridColumn, HeatGridRow } from "./heat-grid";

/**
 * Sample figures for the heat grid stories: the visitors of a small workshop's site. Made by a
 * formula rather than at random, so every capture draws the same grid.
 */

/**
 * Four weeks of visitors by weekday and hour, Monday first: busy in working hours, a dip at
 * lunch, quiet at night, the weekend later and calmer.
 */
export function weekVisitors(): number[][] {
  return Array.from({ length: 7 }, (_, weekday) => {
    const weekend = weekday >= 5;
    return Array.from({ length: 24 }, (_, hour) => {
      const day = weekend
        ? Math.max(0, Math.sin(((hour - 8) / 15) * Math.PI)) * 14
        : Math.max(0, Math.sin(((hour - 6) / 14) * Math.PI)) * 38;
      const lunch = !weekend && (hour === 12 || hour === 13) ? 0.7 : 1;
      const evening = hour >= 19 && hour <= 22 ? 6 : 0;
      // A steady wobble, so neighbouring hours do not read as a smooth ramp.
      const wobble = ((weekday * 7 + hour * 13) % 9) - 4;
      return Math.max(0, Math.round(day * lunch + evening + wobble + (hour < 6 ? -2 : 0)));
    });
  });
}

/** The days after a first visit the cohort grid counts. */
const AFTER = [1, 2, 3, 4, 5, 6, 7, 14, 21, 28] as const;

/** The columns of the cohort grid: a day after the first visit each. */
export const cohortColumns: HeatGridColumn[] = AFTER.map((after) => ({
  key: `day-${after}`,
  label: String(after),
  name: `Tag ${after}`,
}));

/**
 * Fourteen days of first visits, 2 to 15 November 2026, and who of them came back on each day
 * after, as a share; the range ends on 30 November, so the later days of the later rows cannot
 * be counted yet.
 */
export function cohortRows(): HeatGridRow[] {
  const end = new Date(2026, 10, 30);
  const short = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short" });
  const long = new Intl.DateTimeFormat("de-DE", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const count = new Intl.NumberFormat("de-DE");
  return Array.from({ length: 14 }, (_, index) => {
    const day = new Date(2026, 10, 2 + index);
    const weekend = day.getDay() === 0 || day.getDay() === 6;
    const visitors = (weekend ? 90 : 160) + ((index * 37) % 50);
    return {
      key: `cohort-${index}`,
      label: short.format(day),
      detail: count.format(visitors),
      name: `${long.format(day)}, ${count.format(visitors)} Besucher`,
      values: AFTER.map((after) => {
        const seen = new Date(day);
        seen.setDate(seen.getDate() + after);
        if (seen > end) return null;
        const share = 0.34 / Math.sqrt(after) + ((index * 3 + after) % 5) * 0.006;
        return Math.round(share * visitors) / visitors;
      }),
    };
  });
}
