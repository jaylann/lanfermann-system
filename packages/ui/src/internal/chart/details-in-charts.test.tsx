import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BarChart } from "@/components/bar-chart/bar-chart";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";

import type { ChartDetail } from "./details";

type Day = { day: string; sent: number };

const chart = {
  label: "Messages by day",
  data: [
    { day: "2026-12-08", sent: 346 },
    { day: "2026-12-09", sent: 1054 },
  ],
  x: "day" as const,
  series: [{ key: "sent" as const, label: "Sent" }],
};

const details = ({ sent }: Day): readonly ChartDetail[] =>
  sent > 1000
    ? [
        { label: "Not delivered", value: 23, tone: "danger" },
        { label: "Postage", value: "12,40 €" },
      ]
    : [];

const charts = [
  ["BarChart", BarChart],
  ["TimeSeriesChart", TimeSeriesChart],
] as const;

describe.each(charts)("%s with lines of the caller's", (_, Chart) => {
  it("keeps every line in the table behind it, with the server's markup", () => {
    const markup = renderToStaticMarkup(<Chart<Day> {...chart} details={details} />);
    expect(markup).toContain('<th scope="col">Weitere Angaben</th>');
    expect(markup).toContain("<td>1.054</td><td>Not delivered 23, Postage 12,40 €</td>");
    expect(markup).toContain("<td>346</td><td></td>");
  });

  it("writes none of their figures while it is masked", () => {
    const markup = renderToStaticMarkup(<Chart<Day> {...chart} details={details} masked />);
    expect(markup).toContain("<td>Not delivered Ausgeblendet, Postage Ausgeblendet</td>");
    expect(markup).not.toMatch(/12,40|Not delivered 23/);
  });

  it("takes nothing for a row without any", () => {
    const some = (row: Day) => (row.sent > 1000 ? details(row) : undefined);
    const markup = renderToStaticMarkup(<Chart<Day> {...chart} details={some} />);
    expect(markup).toBe(renderToStaticMarkup(<Chart<Day> {...chart} details={details} />));
  });

  it("takes the caller's word for their column", () => {
    const markup = renderToStaticMarkup(
      <Chart<Day> {...chart} details={details} words={{ details: "Delivery" }} />,
    );
    expect(markup).toContain('<th scope="col">Delivery</th>');
  });

  it("is the chart it was without them", () => {
    const markup = renderToStaticMarkup(<Chart<Day> {...chart} />);
    expect(markup).not.toContain("Weitere Angaben");
    expect(markup).not.toContain("@container");
  });
});
