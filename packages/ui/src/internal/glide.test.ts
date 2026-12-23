import { describe, expect, it } from "vitest";

import { laidWidth, movesBetween, placesChange, turnedRound } from "./glide";

const at = (entries: [string, number, number][]) =>
  new Map(entries.map(([key, x, y]) => [key, { x, y }]));

describe("movesBetween", () => {
  it("puts a part that moved back where it was seen", () => {
    expect(movesBetween(at([["a", 180, 0]]), at([["a", 0, 0]]))).toEqual([
      { key: "a", x: 180, y: 0 },
    ]);
  });

  it("moves the tiles after a removed one back by a column and up a row", () => {
    // Three columns of 180: b closes up into a's place, c wraps up from the next row.
    const before = at([
      ["b", 180, 0],
      ["c", 0, 220],
    ]);
    const after = at([
      ["b", 0, 0],
      ["c", 360, 0],
    ]);
    expect(movesBetween(before, after)).toEqual([
      { key: "b", x: 180, y: 0 },
      { key: "c", x: -360, y: 220 },
    ]);
  });

  it("lets a new part fade in where it stands", () => {
    expect(movesBetween(at([]), at([["new", 40, 40]]))).toEqual([]);
  });

  it("leaves what stayed in place, to within half a pixel", () => {
    expect(
      movesBetween(
        at([
          ["a", 10, 10],
          ["b", 20.3, 0],
        ]),
        at([
          ["a", 10, 10],
          ["b", 20, 0],
        ]),
      ),
    ).toEqual([]);
  });

  it("moves a part by half a pixel or more", () => {
    expect(movesBetween(at([["a", 0, 0.5]]), at([["a", 0, 0]]))).toEqual([
      { key: "a", x: 0, y: 0.5 },
    ]);
  });
});

describe("turnedRound", () => {
  it("sees groups that change places", () => {
    expect(turnedRound(["5", "4", "1", "none"], ["1", "4", "5", "none"])).toBe(true);
    expect(turnedRound(["5", "4"], ["4", "5"])).toBe(true);
  });

  it("sees none where a group only comes or goes", () => {
    expect(turnedRound(["5", "4", "1"], ["5", "4", "1"])).toBe(false);
    expect(turnedRound(["5", "1"], ["5", "4", "1"])).toBe(false);
    expect(turnedRound(["5", "4", "1"], ["5", "1"])).toBe(false);
    expect(turnedRound([], ["5", "4"])).toBe(false);
  });

  it("sees it past one that comes at the same time", () => {
    expect(turnedRound(["5", "1"], ["0", "1", "5"])).toBe(true);
  });
});

describe("placesChange", () => {
  const place = (key: string, leaving = false) => ({ item: key, key, leaving, joining: false });

  it("is the order of the places", () => {
    expect(placesChange([place("a"), place("b")])).toBe("a\nb");
  });

  it("sees a place that starts to leave only where leaving parts free their place", () => {
    const staying = [place("a"), place("b"), place("c")];
    const leaving = [place("a"), place("b", true), place("c")];
    // A grid holds the place while it fades: nothing glides until it has gone.
    expect(placesChange(leaving)).toBe(placesChange(staying));
    // A row of chips frees it at once: the rest glide the moment it starts to leave.
    expect(placesChange(leaving, { leaving: true })).not.toBe(
      placesChange(staying, { leaving: true }),
    );
  });

  it("tells a key that leaves from a key that is named so", () => {
    expect(placesChange([place("b", true)], { leaving: true })).not.toBe(
      placesChange([place("-b")], { leaving: true }),
    );
  });
});

describe("laidWidth", () => {
  const style = (width: string, boxSizing: string) => ({
    width,
    boxSizing,
    paddingLeft: "10px",
    paddingRight: "10.5px",
    borderLeftWidth: "1px",
    borderRightWidth: "0.8px",
  });

  it("is the computed width of a border box, to the fraction", () => {
    expect(laidWidth(style("873.25px", "border-box"))).toBe(873.25);
  });

  it("adds padding and borders to the width of a content box", () => {
    expect(laidWidth(style("873.25px", "content-box"))).toBeCloseTo(895.55);
  });

  it("is not a number where the box has no width", () => {
    expect(laidWidth(style("auto", "border-box"))).toBeNaN();
  });
});
