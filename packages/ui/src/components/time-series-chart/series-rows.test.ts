import { describe, expect, it } from "vitest";

import { firstStop, holdsFigure } from "./series-rows";

const search = { key: "suche" };
const maps = { key: "karte" };
const before = { key: "vorjahr", kind: "comparison" as const };
const rate = { key: "quote", quiet: "still" };

/** Where the first arrow key stands on `rows`. */
const first = (rows: readonly object[], series: Parameters<typeof holdsFigure>[1]) =>
  firstStop(rows.length, (index, of) => holdsFigure(rows[index], series, of));

describe("where the first arrow key stands", () => {
  it("is the last point with a figure, with days ahead that hold nothing", () => {
    expect(first([{ suche: 4 }, { suche: 5 }, { suche: null }, {}], [search])).toBe(1);
  });

  it("is the last point where every point is measured, a nought too", () => {
    expect(first([{ suche: 4 }, { suche: 0 }], [search])).toBe(1);
  });

  it("is after a gap, not before it", () => {
    expect(first([{ suche: 4 }, { suche: null }, { suche: 6 }, { suche: null }], [search])).toBe(2);
  });

  it("is where the last of several series ends", () => {
    const rows = [{ suche: 4, karte: 2 }, { suche: null, karte: 3 }, { suche: null }];
    expect(first(rows, [search, maps])).toBe(1);
  });

  it("does not follow an estimate, what is usual or a period to compare with", () => {
    const rows = [
      { suche: 4, vorjahr: 3 },
      { vorjahr: 5, weiter: 6, sonst: 4 },
    ];
    expect(first(rows, [{ ...search, usual: "sonst" }, before])).toBe(0);
  });

  it("follows the period to compare with where that is all there is", () => {
    expect(first([{ vorjahr: 3 }, { vorjahr: 5 }, {}], [before])).toBe(1);
  });

  it("passes over a day known to have no value, today as well as days ahead", () => {
    const [open, closed] = [{ quote: 0.4 }, { quote: null, still: true }];
    expect(first([open, open, {}, closed, closed], [rate])).toBe(1);
    expect(first([open, closed, {}], [rate])).toBe(0);
    // Closed all along, it is the last day.
    expect(first([closed, closed, {}], [rate])).toBe(2);
  });

  it("is the last point where nothing is measured", () => {
    expect(first([{ suche: null }, {}, {}], [search])).toBe(2);
  });
});
