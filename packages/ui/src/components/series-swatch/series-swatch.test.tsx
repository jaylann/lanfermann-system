import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SegmentedBar } from "@/components/segmented-bar/segmented-bar";
import { ChartLegend } from "@/internal/chart/legend";
import { type SeriesColor, seriesPaint } from "@/internal/chart/series-color";

import { SeriesSwatch } from "./series-swatch";

const COLOURS: readonly SeriesColor[] = [1, 2, 3, 4, 5, 6, "muted"];

/** The classes of the first tag with such an attribute in a piece of markup. */
const classesOf = (html: string, attribute: string) =>
  new RegExp(`<span[^>]*${attribute}[^>]*>`)
    .exec(html)?.[0]
    .match(/class="([^"]*)"/)?.[1]
    ?.split(" ") ?? [];

describe("the swatch of a series", () => {
  it.each(COLOURS)("wears series colour %s and is hidden from assistive tech", (color) => {
    const html = renderToStaticMarkup(<SeriesSwatch color={color} />);
    expect(html).toContain(`background-color:${seriesPaint(color).fill}`);
    expect(html).toContain('data-slot="series-swatch"');
    expect(html).toContain('aria-hidden="true"');
  });

  it("merges the caller's classes and hands on the rest", () => {
    const html = renderToStaticMarkup(
      <SeriesSwatch color={1} className="mt-1 size-3" id="offen" />,
    );
    const classes = classesOf(html, "data-slot");
    expect(classes).toEqual(expect.arrayContaining(["mt-1", "size-3"]));
    expect(classes).not.toContain("size-2.5");
    expect(html).toContain('id="offen"');
  });

  it("is what the legend of a SegmentedBar draws, in the part's own colour or its place's", () => {
    const legend = (color?: SeriesColor) =>
      renderToStaticMarkup(
        <SegmentedBar label="Akten" data={[{ name: "Offen", value: 1, color }]} />,
      );
    expect(legend(5)).toContain(renderToStaticMarkup(<SeriesSwatch color={5} />));
    expect(legend()).toContain(renderToStaticMarkup(<SeriesSwatch color={1} />));
  });

  it("takes the step of an ordered bar, as that bar's legend draws it", () => {
    const names = ["Bald", "Später", "Viel später"];
    const bar = renderToStaticMarkup(
      <SegmentedBar
        label="Akten"
        scale="ordered"
        data={names.map((name) => ({ name, value: 1 }))}
      />,
    );
    const swatches = names.map((_, index) =>
      renderToStaticMarkup(<SeriesSwatch step={index + 1} of={3} />),
    );
    expect(new Set(swatches).size).toBe(3);
    for (const swatch of swatches) expect(bar).toContain(swatch);
    expect(swatches[0]).toBe(renderToStaticMarkup(<SeriesSwatch color={1} />));
  });

  it("has the shape, the colour and the edge in forced colours of a chart's legend", () => {
    const legend = renderToStaticMarkup(
      <ChartLegend
        items={[{ key: "a", label: "Offen", color: seriesPaint(2).fill, mark: "swatch" }]}
      />,
    );
    const own = classesOf(renderToStaticMarkup(<SeriesSwatch color={2} />), "data-slot");
    expect(classesOf(legend, "aria-hidden")).toEqual(
      expect.arrayContaining(own.filter((name) => name !== "inline-block")),
    );
    expect(legend).toContain(`background-color:${seriesPaint(2).fill}`);
  });
});
