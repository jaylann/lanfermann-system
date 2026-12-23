import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Sparkline, type SparklineProps } from "./sparkline";
import { entries } from "./story-data";

const html = (props: SparklineProps) => renderToStaticMarkup(<Sparkline {...props} />);

const count = (markup: string, part: string) => markup.split(part).length - 1;

/** The paths of a drawing that have something to draw. */
const paths = (markup: string) => [...markup.matchAll(/ d="([^"]+)"/g)].map(([, d]) => d!);

/** Every height a path names, from 0 at the head to 1000 at the foot. */
const heights = (path: string) => [...path.matchAll(/,(-?[\d.]+)/g)].map(([, y]) => Number(y));

const rise: SparklineProps = {
  data: [60, 58, 63, 160, 240, 130, 71, 60, 61],
  usual: 60,
  stretch: { from: 3, to: 5 },
};

describe("a Sparkline without a usual", () => {
  it("draws what it drew before there was one", () => {
    expect(html({ data: [1, null, 3, 5, 4], variant: "area" })).toMatchInlineSnapshot(
      `"<span data-slot="sparkline" aria-hidden="true" class="relative block w-full min-w-12" style="height:32px"><span class="absolute inset-0 chart-draw"><svg aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none" class="absolute inset-0 size-full overflow-visible" style="mask-image:linear-gradient(to bottom, rgb(0 0 0 / 0.2), rgb(0 0 0 / 0));-webkit-mask-image:linear-gradient(to bottom, rgb(0 0 0 / 0.2), rgb(0 0 0 / 0))"><path d="M0,931.03L0,931.03L0,1000L0,1000ZM500,500C583.33,284.48 666.67,68.97 750,68.97C833.33,68.97 916.67,176.72 1000,284.48L1000,1000L500,1000Z" class="forced-colors:fill-[CanvasText]!" style="fill:var(--lf-text)"></path></svg><svg aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none" class="absolute inset-0 size-full overflow-visible"><path d="M0,931.03L0,931.03M500,500C583.33,284.48 666.67,68.97 750,68.97C833.33,68.97 916.67,176.72 1000,284.48" fill="none" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" class="forced-colors:stroke-[CanvasText]!" style="stroke:var(--lf-text)"></path></svg></span><span aria-hidden="true" class="pointer-events-none absolute inset-0" style="translate:0% -71.552%"><span class="absolute right-0 bottom-0 size-1.5 translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-(--surface-below) forced-colors:bg-[CanvasText]!" style="background-color:var(--lf-text)"></span></span></span>"`,
    );
  });

  it("dots what is still being counted, out of the same curve", () => {
    const data = [1, 4, 2, 5, 3];
    expect(html({ data, incomplete: false })).toBe(html({ data }));
    const open = html({ data, incomplete: true });
    expect(count(open, "stroke-dasharray")).toBe(1);
    expect(html({ data, incomplete: { last: 1 } })).toBe(open);
    // The solid part ends where the dotted one, written back from the last day, ends too.
    const [solid, dotted] = paths(open);
    expect(solid!.split(" ").at(-1)).toBe(dotted!.split(" ").at(-1));
  });

  it("keeps a value alone between two gaps while others are being counted", () => {
    expect(paths(html({ data: [1, null, 3, 5, 4], incomplete: true }))[0]).toMatch(
      /M0,931.03L0,931.03$/,
    );
    expect(paths(html({ data: [5], usual: null, incomplete: true }))).toHaveLength(1);
  });
});

describe("a Sparkline against its usual", () => {
  it("is green where it is more and red where it is less, unless less is good news", () => {
    expect(html(rise)).toContain("stroke:var(--lf-success)");
    expect(html({ ...rise, better: "less" })).toContain("stroke:var(--lf-danger)");
    expect(html({ ...rise, colors: "accent" })).toContain("stroke:var(--lf-accent)");
    expect(html({ ...rise, colors: "accent", better: "less" })).toContain(
      "stroke:var(--lf-danger)",
    );
    expect(html({ ...rise, better: "neither" })).toContain("stroke:var(--lf-text)");
  });

  it("colours nothing without a stretch: it judges nothing", () => {
    const quiet = html({ ...rise, stretch: undefined });
    expect(quiet).not.toMatch(/success|danger|accent/);
    expect(html({ ...rise, stretch: [] })).toBe(quiet);
  });

  it("takes one number, or each day's own", () => {
    expect(html({ ...rise, usual: rise.data.map(() => 60) })).toBe(html(rise));
  });

  it("takes one stretch or several", () => {
    expect(html({ ...rise, stretch: [{ from: 3, to: 5 }] })).toBe(html(rise));
    const two = html({
      data: [60, 120, 60, 60, 20, 60],
      usual: 60,
      stretch: [
        { from: 1, to: 1 },
        { from: 4, to: 4 },
      ],
    });
    expect(two).toContain("stroke:var(--lf-success)");
    expect(two).toContain("stroke:var(--lf-danger)");
  });

  it("marks no latest value unless asked to, in the colour of the line there", () => {
    expect(html(rise)).not.toContain("ring-2");
    expect(html({ ...rise, end: true })).toMatch(/bg-line[^"]*"/);
    expect(html({ ...rise, stretch: { from: 3, to: 8 }, end: true })).toContain(
      "background-color:var(--lf-success)",
    );
    // A last day as usual, though the line comes back to its level just there.
    const back = html({
      data: [10, 20, 20, 10],
      usual: 10,
      stretch: { from: 1, to: 2 },
      end: true,
    });
    expect(back).not.toContain("background-color");
  });

  it("marks a day alone between two gaps with a dot, in its colour", () => {
    const alone = html({ data: [null, 90, null], usual: 60, stretch: { from: 1, to: 1 } });
    expect(alone).toContain("size-1 ");
    expect(alone).toContain("background-color:var(--lf-success)");
  });

  it("fills its height at the reach it is given, half a stroke from the edges", () => {
    const top = (props: Partial<SparklineProps>) =>
      Math.min(...paths(html({ ...rise, ...props })).flatMap(heights));
    expect(top({})).toBe(0);
    expect(top({ reach: 180 })).toBe(0);
    expect(top({ reach: 360 })).toBe(500);
    // Not a reach at all.
    for (const reach of [0, -5, Infinity, Number.NaN]) {
      expect(html({ ...rise, reach })).toBe(html(rise));
    }
    expect(html(rise)).toContain('viewBox="0 0 1000 32"');
    expect(html(rise)).toContain('transform="translate(0 0.75) scale(1 0.0305)"');
  });

  it("dots the days still being counted", () => {
    const open = html({ ...rise, stretch: { from: 3, to: 8 }, incomplete: { last: 2 } });
    expect(count(open, "stroke-dasharray")).toBe(1);
    expect(count(html(rise), "stroke-dasharray")).toBe(0);
  });

  it("is the line without a usual where nobody knows it, from zero and without a dot", () => {
    const { data } = rise;
    const plain = html({ data, zero: true, end: false });
    // Nor where the only day whose usual is known has no value.
    for (const usual of [null, data.map(() => null), [], [...data.map(() => null), 60]]) {
      expect(html({ ...rise, usual })).toBe(plain);
    }
  });

  it("is a height at the least and never leaves it", () => {
    for (const { data, usual, stretch } of entries) {
      for (const curve of ["smooth", "linear"] as const) {
        const markup = html({ data, usual, stretch, curve, height: 37 });
        expect(markup).not.toMatch(/NaN|Infinity/);
        for (const path of paths(markup)) {
          // What is under half a pixel may lie outside, so that the level keeps to the edge.
          expect(Math.min(...heights(path))).toBeGreaterThanOrEqual(-15);
          expect(Math.max(...heights(path))).toBeLessThanOrEqual(1015);
        }
      }
    }
  });

  it("draws nothing of nothing", () => {
    expect(paths(html({ data: [], usual: 60, stretch: { from: 0, to: 2 } }))).toEqual([]);
    expect(paths(html({ data: [null, null], usual: 60, stretch: { from: 0, to: 1 } }))).toEqual([]);
  });
});

describe("what assistive tech hears of a Sparkline", () => {
  it("is its label, or nothing: it is decoration then", () => {
    expect(html(rise)).toContain('aria-hidden="true"');
    const named = html({ ...rise, label: "Drei Tage weit über dem Üblichen" });
    expect(named).toContain('role="img" aria-label="Drei Tage weit über dem Üblichen"');
  });
});
