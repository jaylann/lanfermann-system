import { describe, expect, it } from "vitest";

import { cellAfter, cellIn, sameCell } from "./cell-reading";

const size = { rows: 3, columns: 4 };
const press = (key: string, ctrlKey = false) => ({ key, ctrlKey });
const middle = { row: 1, column: 2 };

describe("where a key leads in a chart of cells", () => {
  it.each([
    ["ArrowUp", { row: 0, column: 2 }],
    ["ArrowDown", { row: 2, column: 2 }],
    ["ArrowLeft", { row: 1, column: 1 }],
    ["ArrowRight", { row: 1, column: 3 }],
    ["Home", { row: 1, column: 0 }],
    ["End", { row: 1, column: 3 }],
  ])("%s goes on from a cell", (key, to) => {
    expect(cellAfter(press(key), middle, size)).toEqual(to);
  });

  it("goes to the first and the last cell of all with Ctrl", () => {
    expect(cellAfter(press("Home", true), middle, size)).toEqual({ row: 0, column: 0 });
    expect(cellAfter(press("End", true), middle, size)).toEqual({ row: 2, column: 3 });
  });

  it("stays at the edges", () => {
    const [first, last] = [
      { row: 0, column: 0 },
      { row: 2, column: 3 },
    ];
    expect(cellAfter(press("ArrowUp"), first, size)).toEqual(first);
    expect(cellAfter(press("ArrowLeft"), first, size)).toEqual(first);
    expect(cellAfter(press("ArrowDown"), last, size)).toEqual(last);
    expect(cellAfter(press("ArrowRight"), last, size)).toEqual(last);
  });

  it("stands on the first cell from none", () => {
    for (const key of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home"]) {
      expect(cellAfter(press(key), null, size)).toEqual({ row: 0, column: 0 });
    }
  });

  it("leaves every other key and an empty grid alone", () => {
    expect(cellAfter(press("Enter"), middle, size)).toBeNull();
    expect(cellAfter(press("ArrowDown"), null, { rows: 0, columns: 4 })).toBeNull();
    expect(cellAfter(press("ArrowDown"), null, { rows: 3, columns: 0 })).toBeNull();
  });

  it("tells two places apart, and no place from every other", () => {
    expect(sameCell(middle, { ...middle })).toBe(true);
    expect(sameCell(middle, { row: 1, column: 1 })).toBe(false);
    expect(sameCell(null, null)).toBe(false);
  });

  it("loses a cell that is gone", () => {
    expect(cellIn(middle, size)).toBe(middle);
    expect(cellIn(middle, { rows: 1, columns: 4 })).toBeNull();
    expect(cellIn(middle, { rows: 3, columns: 2 })).toBeNull();
    expect(cellIn(null, size)).toBeNull();
  });
});
