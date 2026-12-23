import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { DateRangeField, type DateRangeFieldProps } from "./date-range-field";
import { lastDays } from "./presets";

const start = {
  id: "start",
  label: "Seit dem Start",
  range: () => ({ from: "2026-10-18", to: "2026-11-14" }),
};
const all = {
  id: "all",
  label: "Alles",
  range: () => ({ from: "2024-01-01", to: "2026-11-14" }),
};
/** The days of the last 28 and of `start`. */
const month = { from: "2026-10-18", to: "2026-11-14" };
const own = { from: "2026-11-03", to: "2026-11-12" };

/** What the closed field says and what a form would get, as a server renders it. */
function field(props: DateRangeFieldProps, locale: "de" | "en" = "de") {
  const html = renderToString(
    <LocaleProvider locale={locale}>
      <DateRangeField
        aria-label="Zeitraum"
        name="zeitraum"
        today="2026-11-14"
        presets={[lastDays(7), lastDays(28), start, all]}
        {...props}
      />
    </LocaleProvider>,
  );
  const [shown = "", carried = ""] = html.match(/<input[^>]*>/g) ?? [];
  const valueOf = (tag: string) => / value="([^"]*)"/.exec(tag)?.[1] ?? "";
  return { says: valueOf(shown), submits: valueOf(carried) };
}

describe("a DateRangeField with the preset by its id", () => {
  it("names it whatever its days are, and submits the days it holds", () => {
    expect(field({ value: own, preset: "all" })).toEqual({
      says: "Alles",
      submits: "2026-11-03/2026-11-12",
    });
    expect(field({ value: own, preset: "last-28" }).says).toBe("Letzte 28 Tage");
    expect(field({ value: own, preset: "last-28" }, "en").says).toBe("Last 28 days");
  });

  it("names the chosen one of two with the same days", () => {
    expect(field({ value: month, preset: "start" }).says).toBe("Seit dem Start");
    expect(field({ value: month, preset: "last-28" }).says).toBe("Letzte 28 Tage");
  });

  it("writes days of one's own as days, also where they are a preset's", () => {
    expect(field({ value: month, preset: null }).says).toBe("18.10.2026 – 14.11.2026");
    expect(field({ value: month, preset: null }, "en").says).toBe("10/18/2026 – 11/14/2026");
  });

  it("compares the days without it, or with an id no preset has", () => {
    for (const preset of [undefined, "gone", ""]) {
      expect(field({ value: month, preset }).says).toBe("Letzte 28 Tage");
      expect(field({ value: own, preset }).says).toBe("03.11.2026 – 12.11.2026");
    }
  });

  it("names no preset without a range", () => {
    expect(field({ value: { from: "", to: "" }, preset: "all" })).toEqual({
      says: "",
      submits: "",
    });
  });

  it("names it before the browser knows the day, as the server cannot", () => {
    expect(field({ value: month, preset: "start", today: undefined }).says).toBe("Seit dem Start");
    expect(field({ value: month, today: undefined }).says).toBe("18.10.2026 – 14.11.2026");
  });

  it("names it for months, for one month and for the presets alone", () => {
    const months = { value: own, granularity: "month" } as const;
    expect(field({ ...months, preset: "all" })).toEqual({
      says: "Alles",
      submits: "2026-11-01/2026-11-30",
    });
    expect(field({ ...months, singleMonth: true, preset: "all" }).says).toBe("Alles");
    expect(field({ ...months, preset: null }).says).toBe("Nov. 2026");
    for (const calendar of [false, "preview"] as const) {
      expect(field({ value: own, calendar, preset: "all" }).says).toBe("Alles");
      expect(field({ value: month, calendar, preset: null }).says).toBe("18.10.2026 – 14.11.2026");
    }
  });

  it("still writes the moments of a booking", () => {
    const value = { from: "2026-10-18T09:00", to: "2026-11-14T17:00" };
    expect(field({ value, time: true, preset: "start" }).says).toBe(
      "18.10.2026, 09:00 – 14.11.2026, 17:00",
    );
  });
});
