import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A page is drawn on a server in UTC and drawn again by a browser in Berlin, whose first render
 * has to say the same or React throws the server's away. Each side here runs in its own zone, with
 * modules of its own, so nothing (a cached format) comes along from the other; `renderToString`
 * reads the server's snapshot of a store, as the first render of `hydrateRoot` does.
 */

const HOUR = 3_600_000;

/** The markup of every part as it is drawn in a zone. */
async function drawIn(zone: string, change: string): Promise<Record<string, string>> {
  process.env.TZ = zone;
  vi.resetModules();
  expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
  const { renderToString } = await import("react-dom/server");
  return Object.fromEntries(
    Object.entries(await parts(change)).map(([name, part]) => [name, renderToString(part)]),
  );
}

/** Ninety days that end 26 days after the change, as ISO days. */
const daysAround = (change: string) =>
  Array.from({ length: 90 }, (_, index) =>
    new Date(Date.parse(change) + (index - 63) * 24 * HOUR).toISOString().slice(0, 10),
  );

async function parts(change: string): Promise<Record<string, ReactElement>> {
  const { TimeSeriesChart } = await import("@/components/time-series-chart/time-series-chart");
  const { Tracker } = await import("@/components/tracker/tracker");
  const { Heatmap } = await import("@/components/heatmap/heatmap");
  const { RelativeTime } = await import("@/components/relative-time/relative-time");
  const { HeatGrid } = await import("@/components/heat-grid/heat-grid");
  const { weekByHour } = await import("@/components/heat-grid/week");
  const days = daysAround(change);
  // A quarter to midnight in UTC, which is the next day in Berlin.
  const evenings = days.map((day) => new Date(`${day}T23:45:00Z`));
  const hours = Array.from({ length: 48 }, (_, index) => Date.parse(change) + (index - 14) * HOUR);
  const chart = (values: readonly (string | number | Date)[]) => (
    <TimeSeriesChart
      label="Besuche"
      data={values.map((tag, index) => ({ tag, besuche: index === 40 ? null : (index * 7) % 23 }))}
      x="tag"
      series={[{ key: "besuche", label: "Besuche" }]}
      incomplete={{ from: values.at(-3)! }}
      markers={[
        { at: values[16]!, label: "Version 2.3" },
        { at: values[20]!, until: values[26]!, label: "Aktion" },
      ]}
    />
  );
  const strip = (values: readonly (string | number | Date)[]) => (
    <Tracker label="Verlauf" data={values.map((date) => ({ date, status: "success" }))} />
  );
  const grid = (values: readonly (string | Date)[]) => (
    <Heatmap
      label="Angebote"
      data={values.map((date, index) => ({ date, value: (index * 7) % 23 }))}
    />
  );
  const week = weekByHour([Array.from({ length: 24 }, (_, hour) => hour)]);
  return {
    "a chart of days": chart(days),
    "a chart of moments, one a day": chart(evenings),
    "a chart of hours": chart(hours),
    "a chart of hours written without a zone": chart(
      Array.from(
        { length: 21 },
        (_, index) => `${change}T${String(index + 3).padStart(2, "0")}:00`,
      ),
    ),
    "a chart of months": chart(
      Array.from({ length: 28 }, (_, index) => {
        const month = String((index % 12) + 1).padStart(2, "0");
        return `${2025 + Math.floor(index / 12)}-${month}`;
      }),
    ),
    "a strip of days": strip(days),
    "a strip of moments, one a day": strip(evenings),
    "a strip of hours": strip(hours),
    "a grid of days": grid(days),
    "a grid of moments": grid(evenings),
    "a week by hour": <HeatGrid label="Woche" rows={week.rows} columns={week.columns} />,
    "a day in words": <RelativeTime value={change} now={`${change}T22:30:00Z`} />,
    "a day before its page has a clock": <RelativeTime value={change} />,
    "a time without a zone": <RelativeTime value={`${change}T14:05`} />,
  };
}

const zone = process.env.TZ;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-22T09:00:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});

describe.each([
  ["the end of summer time", "2026-10-25"],
  ["its start", "2026-03-29"],
])("over %s, a server in UTC and a browser's first render", (_, change) => {
  it("draw every part the same", async () => {
    const server = await drawIn("UTC", change);
    expect(await drawIn("Europe/Berlin", change)).toEqual(server);
    expect(await drawIn("America/New_York", change)).toEqual(server);
  });
});

describe("a part that names its zone", () => {
  // A strip of a day's hours that starts at midnight in Berlin.
  const hours = Array.from({ length: 24 }, (_, index) => ({
    date: Date.parse("2026-12-16T23:00:00Z") + index * HOUR,
    status: "success" as const,
  }));

  it("writes the ends and the list of a strip in it", async () => {
    process.env.TZ = "UTC";
    vi.resetModules();
    const { renderToString } = await import("react-dom/server");
    const { Tracker } = await import("@/components/tracker/tracker");
    const berlin = renderToString(<Tracker label="Heute" data={hours} />);
    expect(berlin).toContain("<span>17. Dez., 00:00</span><span>17. Dez., 23:00</span>");
    expect(berlin).toContain("<li>Do., 17. Dez., 00:00: In Ordnung</li>");
    const tokyo = renderToString(<Tracker label="Heute" data={hours} timeZone="Asia/Tokyo" />);
    expect(tokyo).toContain("<span>17. Dez., 08:00</span><span>18. Dez., 07:00</span>");
    expect(tokyo).toContain("<li>Do., 17. Dez., 08:00: In Ordnung</li>");
  });

  it("asks of the year in it, too", async () => {
    const { renderToString } = await import("react-dom/server");
    const { Tracker } = await import("@/components/tracker/tracker");
    // 23:30 UTC on New Year's Eve and an hour on: one year in Berlin, two in UTC.
    const eve = ["2026-12-31T23:30:00Z", "2027-01-01T00:30:00Z"].map((date) => ({
      date,
      status: "success" as const,
    }));
    const drawn = (timeZone: string) =>
      renderToString(<Tracker label="Silvester" data={eve} timeZone={timeZone} />);
    expect(drawn("Europe/Berlin")).toContain("<li>Fr., 1. Jan., 00:30: In Ordnung</li>");
    expect(drawn("UTC")).toContain("<li>Do., 31. Dez. 2026, 23:30: In Ordnung</li>");
  });

  it("counts a moment on that zone's day in a grid and a chart", async () => {
    const { renderToString } = await import("react-dom/server");
    const { Heatmap } = await import("@/components/heatmap/heatmap");
    const { TimeSeriesChart } = await import("@/components/time-series-chart/time-series-chart");
    const data = ["2026-12-15T23:30:00Z", "2026-12-16T23:30:00Z"].map((date) => ({
      date,
      value: 3,
    }));
    const both = (timeZone: string) =>
      renderToString(
        <>
          <Heatmap label="Angebote" data={data} timeZone={timeZone} />
          <TimeSeriesChart
            label="Angebote"
            data={data}
            x="date"
            series={[{ key: "value", label: "Angebote" }]}
            timeZone={timeZone}
          />
        </>,
      );
    for (const [timeZone, first, last] of [
      ["Europe/Berlin", "Mi., 16. Dez. 2026", "Do., 17. Dez. 2026"],
      ["UTC", "Di., 15. Dez. 2026", "Mi., 16. Dez. 2026"],
    ] as const) {
      const html = both(timeZone).replaceAll("<!-- -->", "");
      expect(html).toContain(`<li>${first}: 3</li><li>${last}: 3</li>`);
      expect(html).toContain(`<th scope="row">${first}</th>`);
      expect(html).toContain(`<th scope="row">${last}</th>`);
    }
  });
});
