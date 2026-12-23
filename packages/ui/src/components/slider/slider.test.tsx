import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { Slider, SliderControl, type SliderProps, SliderThumb, SliderValue } from "./slider";
import { SLIDER_MARK_TIERS } from "./slider-marks-layout";
import type { SliderMark } from "./use-slider-marks";

const marks: readonly SliderMark[] = [
  { value: 31_000, label: "heute", origin: true },
  { value: 74_000, label: "reicht", goal: true },
];

const slider = (props: SliderProps<number>) => (
  <Slider
    max={90_000}
    format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
    {...props}
  >
    <SliderValue />
    <SliderControl>
      <SliderThumb aria-label="Eigenkapital" />
    </SliderControl>
  </Slider>
);
/** Every slider gets ids of its own. */
const markup = (element: React.ReactElement) =>
  renderToStaticMarkup(element).replace(/base-ui-[^" ]+/g, "id");

describe("a slider without marks", () => {
  it("draws nothing under its trough", () => {
    expect(markup(slider({ defaultValue: 31_000 }))).not.toContain("slider-mark");
  });

  it("is the one with an empty list, while the marks are loading", () => {
    const plain = markup(slider({ defaultValue: 31_000, locale: "de-DE" }));
    expect(markup(slider({ defaultValue: 31_000, locale: "de-DE", marks: [] }))).toBe(plain);
  });
});

describe("a slider's marks from a server, which measures nothing", () => {
  it("are all there for every width", () => {
    const html = markup(slider({ defaultValue: 31_000, marks }));
    const layouts = html.split("data-tiers=").slice(1);
    expect(layouts.length).toBeGreaterThan(1);
    const tiers = [...html.matchAll(/data-tiers="([^"]+)"/g)].flatMap(([, list]) =>
      list!.split(" "),
    );
    expect(tiers.map(Number).toSorted((a, b) => a - b)).toEqual([...SLIDER_MARK_TIERS.keys()]);
    for (const layout of layouts)
      for (const text of ["31.000\u00a0€", "heute", "74.000\u00a0€", "reicht"])
        expect(layout).toContain(text);
  });

  it("speak German without a provider and the page's language under one, as the value does", () => {
    const html = markup(slider({ defaultValue: 31_000, marks }));
    expect(html).toContain('aria-valuetext="31.000\u00a0€, heute"');
    expect(html).not.toContain("€31,000");
    const english = markup(
      <LocaleProvider locale="en">{slider({ defaultValue: 31_000, marks })}</LocaleProvider>,
    );
    expect(english).toContain('aria-valuetext="€31,000, heute"');
    expect(english).toContain("€74,000");
    expect(english).not.toContain("31.000");
  });

  it("take the slider's own locale over the page's", () => {
    const html = markup(slider({ defaultValue: 31_000, marks, locale: "en-US" }));
    expect(html).toContain("€74,000");
  });

  it("are written in their own words where they have some", () => {
    const html = markup(
      slider({ defaultValue: 31_000, marks: [{ value: 74_000, text: "•••", label: "reicht" }] }),
    );
    expect(html).toContain("•••");
    expect(html).not.toContain("74.000");
  });

  it("are written once where their own words are long enough to wrap", () => {
    const text = "hundertzwanzigtausend Fahrgäste";
    const html = markup(slider({ defaultValue: 31_000, marks: [{ value: 74_000, text }] }));
    const buttons = [...html.matchAll(/<button.*?<\/button>/g)].map(([button]) =>
      button
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    );
    expect(new Set(buttons)).toEqual(new Set([text]));
  });

  it("stand in the order of their values, also one past the end and one on it", () => {
    const html = markup(
      slider({ defaultValue: 0, marks: [{ value: 95_000, goal: true }, { value: 90_000 }] }),
    );
    const [layout] = html.split("data-tiers=").slice(1);
    expect(layout!.indexOf("90.000")).toBeLessThan(layout!.indexOf("95.000"));
  });

  it("begin at a value that is given from outside, within the scale", () => {
    expect(markup(slider({ value: 74_000, marks }))).toContain(
      'aria-valuetext="74.000\u00a0€, reicht"',
    );
    expect(markup(slider({ value: 95_000, marks }))).toContain('aria-valuenow="90000"');
  });
});
