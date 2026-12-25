import { describe, expect, it } from "vitest";

import { overflows, type TabRoom, winsLines } from "./stat-tabs-fit";

const room = (column: number, value: number, change = 0): TabRoom => ({ column, value, change });

describe("whether a row of stat tabs has room", () => {
  it("has room where every figure and change fits its column", () => {
    expect(overflows([room(120, 70, 96), room(120, 66, 52)])).toBe(false);
  });

  it("has none where one figure is wider than its column", () => {
    expect(overflows([room(120, 70), room(60, 66), room(120, 40)])).toBe(true);
  });

  it("has none where a change is wider than its column, the figure fitting", () => {
    expect(overflows([room(80, 48, 96)])).toBe(true);
  });

  it("takes a figure exactly as wide as its column, and half a pixel over it, for room", () => {
    expect(overflows([room(66, 66)])).toBe(false);
    expect(overflows([room(66, 66.5)])).toBe(false);
    expect(overflows([room(66, 66.6)])).toBe(true);
  });

  it("has none on a card whose longest word is wider than its column", () => {
    expect(overflows([{ ...room(120, 70, 40), word: 118 }])).toBe(false);
    expect(overflows([room(120, 70), { ...room(120, 70, 40), word: 131 }])).toBe(true);
  });

  it("has room without tabs, and for tabs that are not drawn", () => {
    expect(overflows([])).toBe(false);
    expect(overflows([room(0, 0, 0)])).toBe(false);
  });
});

describe("whether a change goes under its figure", () => {
  it("does where the names win more than the list grows", () => {
    // Four of five names get a line back, and the list is even lower for it.
    expect(winsLines({ cards: 394, names: 275 }, { cards: 374, names: 195 })).toBe(true);
    expect(winsLines({ cards: 355, names: 235 }, { cards: 374, names: 195 })).toBe(true);
  });

  it("does not where one name's line costs every card one", () => {
    expect(winsLines({ cards: 274, names: 118 }, { cards: 374, names: 98 })).toBe(false);
  });

  it("does not where no name wins, be the list as high as before", () => {
    expect(winsLines({ cards: 374, names: 275 }, { cards: 374, names: 275 })).toBe(false);
  });
});
