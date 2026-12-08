import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, expectTypeOf, it } from "vitest";

import { SegmentedControl, type SegmentedControlOption } from "./segmented-control";

type Range = "7t" | "30t" | "90t";

const RANGES: ReadonlyArray<SegmentedControlOption<Range>> = [
  { value: "7t", label: "7 Tage" },
  { value: "30t", label: "30 Tage" },
  { value: "90t", label: "90 Tage", disabled: true },
];

const render = () =>
  renderToStaticMarkup(
    <SegmentedControl aria-label="Zeitraum" items={RANGES} defaultValue="30t" />,
  );

/** The segments' buttons, in order; the copies the thumb shows are not buttons. */
const segmentsOf = (html: string) => html.match(/<button[^>]*>/g) ?? [];

const attribute = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

describe("a segmented control filled from `items`", () => {
  it("writes a segment per entry, in order, with the entry's value", () => {
    const segments = segmentsOf(render());
    expect(segments.map((tag) => attribute(tag, "data-value"))).toEqual(["7t", "30t", "90t"]);
    expect(segments.map((tag) => attribute(tag, "aria-pressed"))).toEqual([
      "false",
      "true",
      "false",
    ]);
  });

  it("draws each label twice, on the trough and in the thumb", () => {
    const html = render();
    for (const label of ["7 Tage", "30 Tage", "90 Tage"]) {
      expect(html.split(label).length - 1, label).toBe(2);
    }
  });

  it("makes an entry marked `disabled` a disabled segment", () => {
    const segments = segmentsOf(render());
    expect(segments.map((tag) => tag.includes('data-disabled=""'))).toEqual([false, false, true]);
  });

  it("tells the chosen value as the entries' own type", () => {
    // Checked by the type checker: a page's `Range` comes back as a `Range`, not a string.
    const control = (
      <SegmentedControl
        aria-label="Zeitraum"
        items={RANGES}
        onValueChange={(next) => expectTypeOf(next).toEqualTypeOf<Range>()}
      />
    );
    expect(renderToStaticMarkup(control)).toContain('data-value="7t"');
  });

  it("refuses a value that is no entry's, instead of widening the type to take it", () => {
    const typo = (
      // @ts-expect-error: "60t" is no entry's value; `Value` is read from `items` alone.
      <SegmentedControl aria-label="Zeitraum" items={RANGES} defaultValue="60t" />
    );
    // At run time it chooses nothing.
    expect(renderToStaticMarkup(typo)).not.toContain('aria-pressed="true"');
  });
});
