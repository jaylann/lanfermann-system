import { describe, expect, it } from "vitest";

import { pieceAt } from "./use-sheet-place";

describe("pieceAt", () => {
  // Three lines, 3px apart.
  const pieces = [
    { top: 10, bottom: 38 },
    { top: 41, bottom: 69 },
    { top: 72, bottom: 100 },
  ];

  it("is the piece the pointer is on, or the nearest one between two lines", () => {
    expect(pieceAt(pieces, 12)).toBe(0);
    expect(pieceAt(pieces, 55)).toBe(1);
    expect(pieceAt(pieces, 100)).toBe(2);
    expect(pieceAt(pieces, 39)).toBe(0);
    expect(pieceAt(pieces, 71)).toBe(2);
    expect(pieceAt(pieces, 400)).toBe(2);
  });

  it("is the first without a pointer, and where there is nothing to choose from", () => {
    expect(pieceAt(pieces, undefined)).toBe(0);
    expect(pieceAt([], 20)).toBe(0);
  });
});
