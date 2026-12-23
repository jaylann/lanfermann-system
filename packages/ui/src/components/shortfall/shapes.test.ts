import { describe, expect, it } from "vitest";

import { band, bends, css, loose, px, stretch } from "./shapes";

/** The middle of the curve of an edge, by the points `band` gives it: where it stands and how steep. */
function halfway(from: number, to: number, late: number, reach: number) {
  const [out, back] = [reach * 0.55 + late, reach * 0.45 + late];
  return {
    along: (from + to) / 2,
    across: (3 * out + 3 * back + reach) / 8,
    steep: [3 * (to - from) * 0.5, 3 * (reach - out + back) * 0.25] as const,
  };
}

/** How wide a band is at its middle, square to the way it runs. */
function widthOf(band: { start: number; end: number; to: number }, late: [number, number]) {
  const wide = band.end - band.start;
  const first = halfway(band.start, band.to - wide / 2, late[0], 30);
  const second = halfway(band.end, band.to + wide / 2, late[1], 30);
  const [along, across] = first.steep;
  const length = Math.hypot(along, across);
  return Math.abs(
    ((second.along - first.along) * across - (second.across - first.across) * along) / length,
  );
}

describe("a place", () => {
  it("is always a share and px, so that it moves evenly to any other", () => {
    expect(loose({ share: 0.25, px: 0 })).toBe("calc(25% + 0px)");
    expect(loose(px(12))).toBe("calc(0% + 12px)");
  });

  it("stands on the screen's pixel, and never says minus nought", () => {
    expect(css(px(-0.001))).toBe("round(calc(0% + 0px), var(--shortfall-pixel))");
  });
});

describe("a stretch of the bar", () => {
  it("is cut from the left lying, and from the foot standing", () => {
    expect(stretch(px(4), px(20), "along")).toMatch(/^inset\(0px calc\(100% - max.*\) 0px round/);
    expect(stretch(px(4), px(20), "up")).toMatch(/^inset\(calc\(100% - max.*\) 0px round.* 0px /);
  });

  it("is never thinner than it was asked for", () => {
    expect(stretch(px(4), px(4.2), "along", { least: 2 })).toContain(
      `max(${css(px(4.2))}, ${css(px(6))})`,
    );
  });
});

describe("a band", () => {
  const edge = (bar: string, chip: string) => ({ bar, chip, late: 0 });
  const drawn = band(edge("0px", "40px"), edge("10px", "50px"), {
    reach: 30,
    past: 8,
    way: "along",
  });

  it("runs from the bar to under the chip and back, in the same commands however it is given", () => {
    expect(drawn.bent.match(/from|curve|line|close/g)).toEqual([
      "from",
      "curve",
      "line",
      "line",
      "line",
      "curve",
      "close",
    ]);
    expect(drawn.bent).toContain("line to 40px 38px");
  });

  it("is a straight one where a browser does not know curves", () => {
    expect(drawn.straight).toBe(
      "polygon(0px 0px, 40px 30px, 40px 38px, 50px 38px, 50px 30px, 10px 0px)",
    );
  });

  it("keeps about its width on the way, however far it runs", () => {
    for (const to of [20, 60, 100, 140]) {
      const only = { start: 0, end: 10, to };
      const plain = widthOf(only, [0, 0]);
      const bent = widthOf(only, bends([only], 30)[0]!);
      expect(bent).toBeGreaterThan(plain);
      // The further it runs, the more it takes to turn; it never comes near drying up.
      expect(bent).toBeGreaterThan(to > 100 ? 4 : 6);
    }
  });

  it("bends after the ones inside its turn, so that no two meet", () => {
    const fan = [
      { start: 0, end: 20, to: 40 },
      { start: 21, end: 34, to: 110 },
      { start: 35, end: 43, to: 180 },
    ];
    const late = bends(fan, 40);
    // All turn the same way: the last one stands inside and sets off first.
    expect(late[2]![1]).toBeLessThan(late[2]![0]);
    expect(late[2]![0]).toBeLessThan(late[1]![1]);
    expect(late[1]![0]).toBeLessThan(late[0]![1]);
    // About as much before the middle as after it, and never past the way there is.
    const all = late.flat();
    expect(Math.abs(Math.min(...all) + Math.max(...all))).toBeLessThan(1);
    expect(Math.max(...all)).toBeLessThanOrEqual(0.3 * 40 + 1e-9);
  });
});
