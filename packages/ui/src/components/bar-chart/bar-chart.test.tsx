import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { BarChart, type BarChartProps, type BarChartWords } from "./bar-chart";

type Week = { week: string; new?: number | null; back?: number | null };

const series = [
  { key: "new", label: "New" },
  { key: "back", label: "Back" },
] as const;

const draw = (data: readonly Week[], props?: Partial<BarChartProps<Week>>) =>
  renderToStaticMarkup(<BarChart data={data} x="week" series={series} label="Orders" {...props} />);

/** The cells of the table behind the chart, row by row. */
const table = (markup: string) =>
  [...markup.matchAll(/<tr><th scope="row">(.*?)<\/tr>/g)].map(([, row]) =>
    [...row!.matchAll(/<td>(.*?)<\/td>/g)].map(([, cell]) => cell),
  );

const count = (markup: string, slot: string) => markup.split(`data-slot="${slot}"`).length - 1;

/** The columns drawn, by the colour of their series, with how far each is pushed out of the plot. */
const columns = (markup: string) =>
  [...markup.matchAll(/<span[^>]*class="([^"]*spring-glide[^"]*)" style="([^"]*)"/g)].map(
    ([, classes, style]) => ({
      color: /background-color:([^;]*)/.exec(style!)![1],
      pushed: Number(/translate:0 (-?[\d.]+)%/.exec(style!)![1]),
      round: /rounded-t-/.test(classes!),
      gap: classes!.includes("--chart-gap"),
    }),
  );

describe("a value nobody counted", () => {
  const weeks: Week[] = [
    { week: "1", new: 0, back: 3 },
    { week: "2", new: null, back: 4 },
    { week: "3", back: 2 },
  ];

  it("is no 0 in the table behind the chart, whether it is null or left out", () => {
    expect(table(draw(weeks))).toEqual([
      ["0", "3"],
      ["Kein Wert", "4"],
      ["Kein Wert", "2"],
    ]);
    expect(table(draw([{ week: "1", new: Number.NaN, back: 1 }]))).toEqual([["Kein Wert", "1"]]);
  });

  it("has a mark in the place of its column, and a 0 has none", () => {
    expect(count(draw(weeks), "bar-chart-no-value")).toBe(2);
    expect(count(draw(weeks.slice(0, 1)), "bar-chart-no-value")).toBe(0);
  });

  it("says so in English and in the caller's words", () => {
    const english = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <BarChart data={weeks} x="week" series={series} label="Orders" />
      </LocaleProvider>,
    );
    expect(table(english)[1]).toEqual(["No value", "4"]);
    expect(table(draw(weeks, { words: { quiet: "Not counted" } }))[1]).toEqual([
      "Not counted",
      "4",
    ]);
  });

  it("stays one where the figures are hidden", () => {
    expect(table(draw(weeks, { masked: true }))[1]).toEqual(["Kein Wert", "Ausgeblendet"]);
  });

  it("is in a stack only what is null, as rows made from a list lack the parts that were not there", () => {
    const markup = draw([...weeks, { week: "4" }], { layout: "stacked" });
    expect(table(markup)).toEqual([
      ["0", "3"],
      ["Kein Wert", "4"],
      ["0", "2"],
      ["Kein Wert", "Kein Wert"],
    ]);
    expect(count(markup, "bar-chart-no-value")).toBe(2);
  });

  it("has no column, or one of no height would show through its mark on an axis below zero", () => {
    expect(columns(draw([{ week: "1", new: null, back: -4 }]))).toHaveLength(1);
    expect(columns(draw([{ week: "1", new: 0, back: -4 }]))).toHaveLength(2);
    const stack = draw([{ week: "1", new: null, back: 4 }], { layout: "stacked" });
    expect(columns(stack)).toHaveLength(1);
  });

  it("leaves the words for no data where nothing was counted at all, and no axis behind them", () => {
    const markup = draw([{ week: "1", new: null }, { week: "2" }]);
    expect(markup).toContain("Für diesen Zeitraum gibt es noch keine Werte.");
    expect(count(markup, "bar-chart-no-value")).toBe(0);
    // Nobody counted from 0 to 1: neither the lines nor what the keys would walk.
    expect(markup).not.toContain("bg-hairline");
    expect(markup).not.toContain("tabindex");
    expect(draw([{ week: "1", new: 0 }])).toContain("bg-hairline");
    expect(table(markup)).toEqual([
      ["Kein Wert", "Kein Wert"],
      ["Kein Wert", "Kein Wert"],
    ]);
  });

  it("needs no word from a caller who wrote all of them before there was one", () => {
    const whole: BarChartWords = {
      chart: "Chart",
      hint: "Arrow keys walk the weeks.",
      total: "Sum",
      category: "Week",
      details: "More",
    };
    expect(table(draw(weeks, { words: whole }))[1]).toEqual(["Kein Wert", "4"]);
  });

  it("comes up over its stack once the columns have risen, and at once where they do not", () => {
    const week = [{ week: "1", new: null, back: 4 }];
    const mark = (markup: string) =>
      /data-slot="bar-chart-no-value"[^>]*class="([^"]*)"/.exec(markup)![1];
    expect(mark(draw(week, { layout: "stacked" }))).toContain("chart-risen");
    expect(mark(draw(week, { layout: "stacked", drawIn: false }))).not.toContain("chart-risen");
    // At the foot it stands in the line, which is there from the start.
    expect(mark(draw(week))).not.toContain("chart-risen");
  });
});

describe("the tops of a stack", () => {
  const [first, second] = ["var(--lf-series-1)", "var(--lf-series-2)"];
  const stack = (week: Omit<Week, "week">) =>
    columns(draw([{ week: "1", ...week }], { layout: "stacked", height: 200 }));
  const of = (color: string, drawn: ReturnType<typeof stack>) =>
    drawn.find((column) => column.color === color)!;

  it("are round at the end of the column, whichever part that is", () => {
    const both = stack({ new: 5, back: 5 });
    expect(of(first, both).round).toBe(false);
    expect(of(second, both).round).toBe(true);
    expect(of(first, stack({ new: 5, back: 0 })).round).toBe(true);
    expect(of(second, stack({ new: 0, back: 5 })).round).toBe(true);
  });

  it("have a gap only between two parts, so none cuts the line at the foot", () => {
    expect(of(first, stack({ new: 5, back: 5 })).gap).toBe(true);
    // The part of nought lies at the foot: its gap would stand on the line there.
    expect(of(first, stack({ new: 0, back: 5 })).gap).toBe(false);
    expect(of(first, stack({ new: 5, back: 0 })).gap).toBe(false);
  });

  it("have none over a part that is no higher than the gap, which would cut the line as well", () => {
    // The axis runs to 200, so 200px high a unit is 1px.
    expect(of(first, stack({ new: 0.3, back: 199 })).gap).toBe(false);
    expect(of(first, stack({ new: 2, back: 198 })).gap).toBe(false);
    expect(of(first, stack({ new: 3, back: 197 })).gap).toBe(true);
  });
});

describe("the end of a column", () => {
  it("is round over an axis that runs below zero", () => {
    const drawn = columns(draw([{ week: "1", new: 5, back: -3 }], { series: [series[0]] }));
    expect(drawn.map(({ round }) => round)).toEqual([true]);
    const beside = columns(draw([{ week: "1", new: 5, back: -3 }]));
    expect(beside.map(({ round }) => round)).toEqual([true, false]);
  });
});

describe("the legend", () => {
  it("can be left out", () => {
    expect(count(draw([{ week: "1", new: 1, back: 2 }]), "chart-legend")).toBe(1);
    expect(count(draw([{ week: "1", new: 1, back: 2 }], { legend: false }), "chart-legend")).toBe(
      0,
    );
  });
});
