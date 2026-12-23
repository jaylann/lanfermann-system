import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";

import { TimeSeriesChart } from "./time-series-chart";
import { TimeSeriesChartGroup } from "./time-series-chart-group";

const visits = [16, 17, 18, 19, 20].map((date) => ({
  tag: `2026-11-${date}`,
  besuche: date * 1000,
}));
// Another source, which knows two days less.
const speed = visits.slice(2).map(({ tag }, index) => ({ tag, tempo: 1.5 + index }));

const group = (
  <TimeSeriesChartGroup
    label="Website"
    markers={[{ at: "2026-11-18", label: "Neue Startseite online" }]}
  >
    <TimeSeriesChart
      label="Besuche"
      data={visits}
      x="tag"
      series={[{ key: "besuche", label: "Besuche" }]}
    />
    <TimeSeriesChart
      label="Tempo"
      data={speed}
      x="tag"
      series={[{ key: "tempo", label: "Tempo" }]}
    />
  </TimeSeriesChartGroup>
);

const count = (html: string, part: string) => html.split(part).length - 1;

describe("a TimeSeriesChartGroup on a server, which knows no chart's days but its own", () => {
  const html = renderToStaticMarkup(group);

  it("is one figure with every chart's name and axis", () => {
    expect(count(html, "<figure")).toBe(3);
    expect(count(html, 'role="presentation"')).toBe(2);
    expect(count(html, "aria-label=")).toBe(2);
    expect(count(html, ">Besuche<")).toBe(1);
    expect(count(html, ">Tempo<")).toBe(1);
    expect(html).toContain("20.000");
  });

  it("draws no line on a range that may not be the group's, and names no day", () => {
    expect(html).not.toContain("<path");
    expect(html).not.toContain("time-series-chart-dot");
    expect(html).toContain('data-slot="time-series-chart-group-day"');
    expect(count(html, "tabindex")).toBe(0);
  });

  it("keeps the room for the flags, the figures and the dates", () => {
    expect(html).toContain("data-flagged");
    expect(html).toContain(">00.000<");
    // Every weekday of the range, stacked: letters differ in width.
    for (const day of ["Mo.,", "Di.,", "Mi.,", "Do.,", "Fr.,"]) expect(html).toContain(`>${day}<`);
  });

  it("keeps no room for flags where its markers have none", () => {
    const until = (end: string) =>
      renderToStaticMarkup(
        <TimeSeriesChartGroup
          label="Website"
          markers={[{ at: "2026-11-17", until: end, label: "Zeitraum", flag: false }]}
        >
          <TimeSeriesChart label="Besuche" data={visits} x="tag" series={[]} />
        </TimeSeriesChartGroup>,
      );
    expect(until("2026-11-19")).not.toContain("data-flagged");
    // One whose end cannot be read is a moment, and has a flag.
    expect(until("bald")).toContain("data-flagged");
  });

  it("gives a rank without data its baseline at the foot, as any chart", () => {
    const noData = (reversed: boolean) =>
      renderToStaticMarkup(
        <TimeSeriesChartGroup label="Website">
          <TimeSeriesChart label="Rang" data={[]} x="tag" series={[]} reversed={reversed} />
        </TimeSeriesChartGroup>,
      );
    expect(noData(true)).toBe(noData(false));
  });

  it("writes no figure while masked, not even in the room it keeps", () => {
    const masked = renderToStaticMarkup(<MaskProvider masked>{group}</MaskProvider>);
    expect(masked).not.toContain("00.000");
    expect(masked).toContain('data-slot="masked-value"');
  });
});
