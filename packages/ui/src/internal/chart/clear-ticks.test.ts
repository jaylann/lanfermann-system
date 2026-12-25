import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { tabular, textWidth } from "@/internal/text-width";

import { clearTicks, SHOWN_FROM, showsAt, type Step } from "./clear-ticks";
import {
  tickLabel,
  type TimeInterval,
  type TimeTick,
  type TimeTickOptions,
  timeTicks,
} from "./time";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const write = (locale: string) => (tick: TimeTick) => tickLabel(tick, locale, "UTC");

type Axis = {
  ticks: readonly TimeTick[];
  start: number;
  end: number;
  locale: string;
  centred: boolean;
};

/** The marks a plot of this width shows. */
const shownAt = ({ ticks }: Pick<Axis, "ticks">, width: number, widths: readonly number[]) => {
  const step = Math.max(
    0,
    widths.findLastIndex((least) => least <= width),
  ) as Step;
  return ticks.filter((tick) => showsAt(tick, step));
};

/** Whether two labels come nearer than 5px (or `apart`), placed as `TimeLabels` does. */
function meets(
  axis: Axis,
  width: number,
  widths: readonly number[] = SHOWN_FROM,
  apart = 5,
): boolean {
  let before = -Infinity;
  return shownAt(axis, width, widths).some((tick) => {
    const x = (tick.time - axis.start) / (axis.end - axis.start);
    const wide = textWidth(tabular(write(axis.locale)(tick)), 12);
    const from = axis.centred
      ? Math.min(width - wide, Math.max(0, x * width - wide / 2))
      : x * (width - wide);
    const met = from < before + apart;
    before = from + wide;
    return met;
  });
}

/** Ranges of every kind, from all over a year, so many of them cross into the next one. */
const ranges: [TimeInterval, number, number[]][] = [
  ["hour", HOUR, [12, 24, 48, 72, 120, 168]],
  ["day", DAY, [5, 7, 10, 14, 30, 45, 60, 90, 182, 365]],
  ["week", 7 * DAY, [4, 8, 12, 20, 26, 52, 104]],
  ["month", 30.4 * DAY, [6, 12, 18, 24, 60]],
];
const PLOTS = [220, 260, 300, 340, 356, 400, 440, 520, 576, 620, 700, 768, 900, 1240];

describe("the marks of a labelled axis", () => {
  const axes = function* (interval: TimeInterval, unit: number, lengths: readonly number[]) {
    for (const length of lengths)
      for (let day = 0; day < 365; day += 17)
        for (const locale of ["de-DE", "en", "fr"])
          for (const centred of [false, true])
            // As a chart of the past, one on its way to a target, and the weeks of a group.
            for (const counts of [undefined, [10, 7, 3], [12, 5, 3]] as const) {
              const start = Date.UTC(2026, 0, 1 + day, interval === "hour" ? 7 : 0);
              const end = start + length * unit;
              const ticks = timeTicks(start, end, {
                interval,
                zone: "UTC",
                ...(counts && { counts: [...counts] }),
                labels: { locale, centred },
              });
              const name = `${length} from day ${day}, ${locale}, ${counts?.join(" ")}, ${centred}`;
              yield { name, axis: { ticks, start, end, locale, centred } };
            }
  };

  it.each(ranges)("never meet at any width, by the %s", (interval, unit, lengths) => {
    const met: string[] = [];
    for (const { name, axis } of axes(interval, unit, lengths))
      for (const width of PLOTS) if (meets(axis, width)) met.push(`${name} at ${width}`);
    expect(met).toEqual([]);
  });

  it.each(ranges)(
    "are two or more in a plot that has room, by the %s",
    (interval, unit, lengths) => {
      const alone: string[] = [];
      for (const { name, axis } of axes(interval, unit, lengths))
        for (const width of PLOTS)
          if (shownAt(axis, width, SHOWN_FROM).length < 2) alone.push(`${name} at ${width}`);
      expect(alone).toEqual([]);
    },
  );

  it.each(ranges)(
    "leave no hole and drop no new year from the wider plots, by the %s",
    (interval, unit, lengths) => {
      const wrong: string[] = [];
      for (const { name, axis } of axes(interval, unit, lengths)) {
        const times = axis.ticks.map(({ time }) => time);
        if (new Set(times).size < times.length) wrong.push(`${name}: one twice`);
        const turn = axis.ticks.find((tick) => tick.turn && tick.unit !== "hour");
        for (const width of PLOTS) {
          const shown = shownAt(axis, width, SHOWN_FROM);
          const gaps = shown.slice(1).map((tick, index) => tick.time - shown[index]!.time);
          if (Math.max(...gaps) > 2 * Math.min(...gaps)) wrong.push(`${name} at ${width}: a hole`);
          if (turn && !shown.some((tick) => tick.turn)) wrong.push(`${name} at ${width}: no year`);
        }
      }
      expect(wrong).toEqual([]);
    },
  );

  /** What a plot of this width says under it, from a day on for so many days. */
  const datesOf = (
    from: string,
    days: number,
    width: number,
    { locale = "de-DE", centred = false, ...options }: TimeTickOptions & Partial<Axis> = {},
  ) => {
    const start = Date.parse(`${from}T00:00Z`);
    const end = start + days * DAY;
    const ticks = timeTicks(start, end, { zone: "UTC", ...options, labels: { locale, centred } });
    return shownAt({ ticks }, width, SHOWN_FROM).map(write(locale)).join(", ");
  };

  it("are every second one where only the room is short, not the few of a much rounder set", () => {
    const way = { counts: [10, 7, 3] } satisfies TimeTickOptions;
    const lanes = { counts: [12, 5, 3] } satisfies TimeTickOptions;
    expect(datesOf("2026-08-24", 34, 440, way)).toBe("25. Aug., 5. Sept., 15. Sept., 25. Sept.");
    expect(datesOf("2026-03-19", 56, 700, lanes)).toBe(
      "20. März, 1. Apr., 10. Apr., 20. Apr., 1. Mai, 10. Mai",
    );
    // Where the count is what rules the finer set out, it is the rounder one.
    expect(datesOf("2026-03-19", 56, 440, lanes)).toBe("1. Apr., 15. Apr., 1. Mai");
    expect(datesOf("2026-02-10", 6.96, 440, { ...way, interval: "hour" })).toBe(
      "10. Feb., 12. Feb., 14. Feb., 16. Feb.",
    );
  });

  it("go at the edge that holds them, not beside it", () => {
    const way = { counts: [10, 7, 3], centred: true } satisfies TimeTickOptions & Partial<Axis>;
    expect(datesOf("2026-08-20", 42, 700, way)).toMatch(/^25\. Aug\., 1\. Sept\., 5\. Sept\./);
    expect(datesOf("2026-02-10", 5, 360, way)).toBe("11. Feb., 12. Feb., 13. Feb., 14. Feb.");
    // Of two, both stay.
    expect(datesOf("2026-02-10", 5, 300, way)).toBe("10. Feb., 15. Feb.");
  });

  it("keep the new year where every second one would leave it out", () => {
    expect(datesOf("2026-12-03", 59, 260, { locale: "fr" })).toBe("15 déc., 2027");
  });

  it("are every second one of a month whose rounder days would be a single one", () => {
    const [start, end] = [Date.UTC(2026, 10, 2), Date.UTC(2026, 10, 30)];
    const options = { interval: "day", zone: "UTC" } as const;
    const ticks = timeTicks(start, end, { ...options, labels: { locale: "de-DE" } });
    expect(shownAt({ ticks }, 340, SHOWN_FROM).map(write("de-DE"))).toEqual([
      "5. Nov.",
      "15. Nov.",
      "25. Nov.",
    ]);
    expect(shownAt({ ticks }, 400, SHOWN_FROM)).toHaveLength(5);
  });
});

describe("clearTicks", () => {
  const widths = [280, 352, 576];
  /** The marks of so many days from a day of 2026 on, before and after those that would meet are gone. */
  const stairs = (from: number, days: number) => {
    const start = Date.UTC(2026, 0, 1 + from);
    const end = start + days * DAY;
    const all = timeTicks(start, end - 1, { interval: "day", zone: "UTC", counts: [12, 6, 4] });
    const at = (time: number) => (time - start) / (end - start);
    const ticks = clearTicks(all, { at, write: write("de"), centred: true }, widths);
    return { all, axis: { ticks, start, end, locale: "de", centred: true } };
  };

  it("keeps marks of time clear of each other in any span of days, at any width", () => {
    const met: string[] = [];
    for (const days of [14, 30, 45, 60, 91, 120, 182, 250, 365])
      for (let from = 0; from < 365; from += 11) {
        const { axis } = stairs(from, days);
        for (const width of [280, 310, 352, 420, 576, 688, 868, 1128])
          if (meets(axis, width, widths)) met.push(`${days} from ${from} at ${width}`);
      }
    expect(met).toEqual([]);
  });

  it("leaves none out at the ends that has room there", () => {
    const missing: string[] = [];
    for (const days of [7, 14, 21, 30, 45, 60, 91, 120, 182, 250, 365])
      for (let from = 0; from < 365; from++) {
        const { all, axis } = stairs(from, days);
        for (const width of widths) {
          const shown = shownAt(axis, width, widths);
          const [first, last] = [shown[0]!, shown.at(-1)!];
          for (const one of shownAt({ ticks: all }, width, widths)) {
            if (one.time >= first.time && one.time <= last.time) continue;
            const pair = one.time < first.time ? [one, first] : [last, one];
            const ticks = pair.map((tick): TimeTick => ({ ...tick, level: 0, skips: [] }));
            if (!meets({ ...axis, ticks }, width, widths, 6))
              missing.push(`${days} from ${from} at ${width}: ${write("de")(one)}`);
          }
        }
      }
    expect(missing).toEqual([]);
    // Thirty days from 12 August: the 10th goes for the 5th, which goes for the 1st.
    const { axis } = stairs(223, 30);
    expect(shownAt(axis, 352, widths).map(write("de")).slice(-2)).toEqual([
      "1. Sept.",
      "10. Sept.",
    ]);
  });

  it("knows the widths the stylesheet shows its levels from", () => {
    const css = readFileSync(join(import.meta.dirname, "../../styles/chart.css"), "utf8");
    const own = /@utility chart-ticks \{.*?\n\}/s.exec(css)![0];
    const levels = [
      ...own.matchAll(/@container \(width >= (\d+)rem\) \{\s*& \[data-level="(\d)"\]/g),
    ].map(([, rem, level]) => [Number(level), Number(rem) * 16]);
    expect(levels).toEqual([...SHOWN_FROM.entries()].slice(1));
    const skips = [
      ...own.matchAll(
        /\(width >= (\d+)rem\)[^{]*?(?:\(width < (\d+)rem\) )?\{\s*& \[data-skips~="(\d)"\]/g,
      ),
    ].map(([, from, to, level]) => [Number(level), Number(from) * 16, to && Number(to) * 16]);
    expect(skips).toEqual(
      [1, 2, 3].map((level) => [level, SHOWN_FROM[level], SHOWN_FROM[level + 1]]),
    );
  });
});
