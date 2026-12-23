import { describe, expect, it } from "vitest";

import { MARK_TIERS } from "./mark-layout";
import { layNotches, type Notch } from "./mark-notches";
import type { MarkerFlag, MarkerSpan } from "./markers";

const POINTS = 365;
const xs = Array.from({ length: POINTS }, (_, index) => index / (POINTS - 1));
/** Days of a year something happened on, and how much. */
const on = (...days: (number | [number, number])[]): MarkerFlag<string>[] =>
  days.map((day) => {
    const [index, count] = typeof day === "number" ? [day, 1] : day;
    const markers = Array.from({ length: count }, (_, at) => `${index}/${at}`);
    return { index, markers, moments: markers };
  });
const lasting = (from: number, to: number, endsAfter = false): MarkerSpan<string> => ({
  ...{ from, to, endsAfter, startsBefore: false, marker: `${from}/0` },
});
const lay = (
  {
    flags,
    told = [],
    spans = [],
  }: {
    flags: MarkerFlag<string>[];
    told?: MarkerFlag<string>[];
    spans?: MarkerSpan<string>[];
  },
  width: number,
) => {
  const tier = MARK_TIERS.findLastIndex((from) => from <= width);
  return layNotches(flags, told, spans, xs).find(({ tiers }) => tiers.includes(tier))!.notches;
};
const daysOf = (notches: readonly Notch[]) => notches.map(({ days }) => days);
const pxOf = ({ x, shift }: Notch, width: number) => x * width + shift;

describe("the notches of a strip", () => {
  it("stand each on its own day where a day can be told from the next", () => {
    const flags = on(4, 5, [6, 3], 200);
    const notches = lay({ flags }, 1200);
    expect(daysOf(notches)).toEqual([[4], [5], [6], [200]]);
    expect(notches.map(({ x, shift }) => [x, shift])).toEqual(
      [4, 5, 6, 200].map((day) => [xs[day], 0]),
    );
    expect(notches[2]!.count).toBe(3);
  });

  it("are one for neighbours on a phone, as high as all of them, in their middle", () => {
    const [near, far] = lay({ flags: on(4, 5, [6, 3], 200) }, 280);
    expect(near).toMatchObject({ days: [4, 5, 6], count: 5, x: xs[5], shift: 0 });
    expect(far).toMatchObject({ days: [200], count: 1 });
  });

  it("never touch, at any width, nor the line of a chip", () => {
    const told = on(28, 64, 126, 333, 338);
    const flags = on(...Array.from({ length: 180 }, (_, at) => at * 2), 333).toSorted(
      (a, b) => a.index - b.index,
    );
    MARK_TIERS.forEach((width) => {
      const places = lay({ flags, told }, width).map((notch) => pxOf(notch, width));
      for (const [at, place] of places.entries()) {
        if (at > 0) expect(place - places[at - 1]!).toBeGreaterThanOrEqual(2 - 1e-9);
        // Between 333 and 338 a narrow plot has room for one, in the middle.
        const [one, next] = [xs[333]! * width, xs[338]! * width];
        if (next - one < 6 && place > one && place < next) {
          expect(place).toBeCloseTo((one + next) / 2);
          continue;
        }
        for (const { index } of told)
          expect(Math.abs(place - xs[index]! * width)).toBeGreaterThanOrEqual(2 - 1e-9);
      }
    });
  });

  it("lose no day between the lines of two chips", () => {
    const notches = lay({ flags: on(296), told: on(295, 297) }, 560);
    expect(daysOf(notches)).toEqual([[296]]);
    expect(pxOf(notches[0]!, 560)).toBeCloseTo(xs[296]! * 560);
  });

  it("stand beside the line of a chip they would touch, on the side they happened", () => {
    const [before, after] = lay({ flags: on(99, 100, 101), told: on(100) }, 280);
    expect(pxOf(before!, 280)).toBeCloseTo(xs[100]! * 280 - 3);
    expect(pxOf(after!, 280)).toBeCloseTo(xs[100]! * 280 + 3);
  });

  it("stay in the plot where a chip's line stands at its very end", () => {
    const [last] = lay({ flags: on(364), told: on(363) }, 280);
    expect(pxOf(last!, 280)).toBe(280);
    const [first] = lay({ flags: on(0), told: on(1) }, 280);
    expect(pxOf(first!, 280)).toBe(0);
  });

  it("have a layout for every width, each once, and one in all where nothing is near", () => {
    const tiers = MARK_TIERS.map((_, tier) => tier);
    const all = layNotches(on(4, 5, 6, 200), [], [], xs).flatMap((layout) => layout.tiers);
    expect(all.toSorted((a, b) => a - b)).toEqual(tiers);
    expect(layNotches(on(4, 200), [], [], xs)).toHaveLength(1);
  });

  it("close what lasted on its last day, unless it goes on", () => {
    const flags = on(40);
    expect(lay({ flags, spans: [lasting(40, 60)] }, 1200)).toEqual([
      expect.objectContaining({ days: [40], closes: [] }),
      { x: xs[60], shift: 0, days: [], closes: [0], count: 0 },
    ]);
    expect(lay({ flags, spans: [lasting(40, 364, true)] }, 1200)).toHaveLength(1);
    // Too short to be seen on a phone, and one with what happened as it ended.
    expect(lay({ flags: on(40, 41), spans: [lasting(40, 41)] }, 280)).toEqual([
      expect.objectContaining({ days: [40, 41], closes: [0], count: 2 }),
    ]);
  });

  it("close each of two that began on one day on its own last day", () => {
    const spans = [lasting(40, 90), lasting(40, 60), lasting(40, 364, true)];
    const closes = lay({ flags: on([40, 3]), spans }, 1200).map((notch) => [
      ...[notch.x, notch.closes],
    ]);
    expect(closes).toEqual([
      [xs[40], []],
      [xs[60], [1]],
      [xs[90], [0]],
    ]);
  });
});
