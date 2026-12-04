import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BarChart } from "@/components/bar-chart/bar-chart";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";
import { Waterfall } from "@/components/waterfall/waterfall";

/** The labels of a chart's value axis, as the unseen sizer of its column writes them. */
const axisLabels = (chart: ReactNode) =>
  [
    ...renderToStaticMarkup(chart).matchAll(
      /<span class="col-start-1 row-start-1">([^<]*)<\/span>/g,
    ),
  ].map((match) => match[1]);

/** A quiet half hour: visitors per minute, mostly none or one. */
const minutes = [0, 1, 0, 0, 1, 1, 0, 1].map((besucher, index) => ({
  zeit: `2026-12-03T14:${String(index).padStart(2, "0")}:00`,
  besucher,
}));
const visitors = [{ key: "besucher", label: "Besucher" }] as const;

describe("the value axis of a chart of counts", () => {
  it("marks whole numbers only on a bar chart", () => {
    const counted = axisLabels(
      <BarChart data={minutes} x="zeit" series={visitors} label="Besucher pro Minute" integer />,
    );
    expect(counted).toEqual(["0", "1"]);
  });

  it("marks whole numbers only on a line over time", () => {
    const counted = axisLabels(
      <TimeSeriesChart
        data={minutes}
        x="zeit"
        series={visitors}
        label="Besucher pro Minute"
        integer
      />,
    );
    expect(counted).toEqual(["0", "1"]);
  });

  it("is asked for by a format without decimals, and can be turned off", () => {
    const chart = (props: { format?: Intl.NumberFormatOptions; integer?: boolean }) => (
      <BarChart data={minutes} x="zeit" series={visitors} label="Besucher pro Minute" {...props} />
    );
    expect(axisLabels(chart({ format: { maximumFractionDigits: 0 } }))).toEqual(["0", "1"]);
    expect(axisLabels(chart({}))).toEqual(["0", "0,25", "0,5", "0,75", "1"]);
    expect(
      axisLabels(chart({ format: { maximumFractionDigits: 0 }, integer: false })),
    ).toHaveLength(5);
  });

  it("never steps by two and a half where the top is ten", () => {
    const counted = axisLabels(
      <Waterfall
        label="Mitarbeitende im Jahr"
        data={[
          { name: "Anfang des Jahres", value: 6 },
          { name: "Eingestellt", value: 4 },
          { name: "Gegangen", value: -1 },
          { name: "Ende des Jahres", value: 0, kind: "total" },
        ]}
        integer
      />,
    );
    expect(counted).toEqual(["0", "5", "10"]);
  });
});

describe("the value axis at the caller's step", () => {
  const orders = (
    [
      ["Mo", 6],
      ["Di", 9],
      ["Mi", 4],
      ["Do", 10],
      ["Fr", 8],
      ["Sa", 3],
      ["So", 1],
    ] as const
  ).map(([tag, bestellungen]) => ({ tag, bestellungen }));
  const ordered = [{ key: "bestellungen", label: "Bestellungen" }] as const;
  const bars = (step?: number) => (
    <BarChart data={orders} x="tag" series={ordered} label="Bestellungen" integer step={step} />
  );

  it("marks a bar chart in the caller's step instead of its own", () => {
    expect(axisLabels(bars())).toEqual(["0", "5", "10"]);
    expect(axisLabels(bars(2))).toEqual(["0", "2", "4", "6", "8", "10"]);
  });

  it("marks a line over time in halves", () => {
    const ratings = [4.1, 4.3, 3.9, 4.7].map((bewertung, index) => ({
      woche: `2026-11-${String(2 + index * 7).padStart(2, "0")}`,
      bewertung,
    }));
    const counted = axisLabels(
      <TimeSeriesChart
        data={ratings}
        x="woche"
        series={[{ key: "bewertung", label: "Bewertung" }]}
        label="Bewertung pro Woche"
        zero={false}
        step={0.5}
      />,
    );
    expect(counted).toEqual(["3,5", "4", "4,5", "5"]);
  });

  it("picks its own step for one that is not positive or too fine", () => {
    for (const step of [0, -2, Number.NaN, 0.01]) {
      expect(axisLabels(bars(step))).toEqual(["0", "5", "10"]);
    }
  });
});
