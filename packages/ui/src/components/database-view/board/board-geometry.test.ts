import { describe, expect, it } from "vitest";

import {
  columnAt,
  type ColumnBox,
  floorFor,
  indexAt,
  roomFor,
  slotBox,
  slotTops,
} from "./board-geometry";

/** A column 272 wide every 284px, its cards from 44 down with 8px between them. */
function column(key: string, at: number, heights: number[]): ColumnBox {
  let top = 44;
  const places = heights.map((height, index) => {
    const place = { key: `${key}${index + 1}`, top, height };
    top += height + 8;
    return place;
  });
  return {
    key,
    left: at * 284,
    width: 272,
    listTop: 44,
    gap: 8,
    places,
    tails: [{ key: `tail:${key}`, top, height: 32 }],
    bottom: top + 32 + 8,
  };
}

// Three columns: cards of mixed heights, two short cards, and none.
const A = column("a", 0, [80, 120, 60]);
const B = column("b", 1, [60, 60]);
const C = column("c", 2, []);
const BOARD = [A, B, C];

describe("slotTops", () => {
  it("gives a slot before every card and one after the last", () => {
    expect(slotTops(A, new Set())).toEqual({ keys: ["a1", "a2", "a3"], tops: [44, 132, 260, 328] });
  });

  it("closes the gap of a carried card", () => {
    expect(slotTops(A, new Set(["a2"]))).toEqual({ keys: ["a1", "a3"], tops: [44, 132, 200] });
  });

  it("gives an empty column one slot at its top", () => {
    expect(slotTops(C, new Set())).toEqual({ keys: [], tops: [44] });
  });
});

describe("columnAt", () => {
  it("takes the column the hand is over", () => {
    expect(columnAt(BOARD, 300, null)?.key).toBe("b");
  });

  it("takes the nearer edge in a gap, and the first or last past the ends", () => {
    expect(columnAt(BOARD, 274, null)?.key).toBe("a");
    expect(columnAt(BOARD, 282, null)?.key).toBe("b");
    expect(columnAt(BOARD, -50, null)?.key).toBe("a");
    expect(columnAt(BOARD, 2000, null)?.key).toBe("c");
  });

  it("keeps the current column while the other is not nearer by more than the slop", () => {
    expect(columnAt(BOARD, 286, "a")?.key).toBe("a");
    expect(columnAt(BOARD, 310, "a")?.key).toBe("b");
  });
});

describe("indexAt", () => {
  const { tops } = slotTops(A, new Set());

  it("takes the slot whose middle is nearest to the carried card's", () => {
    expect(indexAt(tops, 60, 70, null)).toBe(0);
    expect(indexAt(tops, 60, 170, null)).toBe(1);
    expect(indexAt(tops, 60, 400, null)).toBe(3);
  });

  it("keeps the current slot within the slop", () => {
    // Halfway between slot 0 (middle 74) and slot 1 (middle 162): 118 is nearer to 1 by 0.
    expect(indexAt(tops, 60, 121, 0)).toBe(0);
    expect(indexAt(tops, 60, 140, 0)).toBe(1);
  });

  it("gives an empty column its one slot", () => {
    expect(indexAt([44], 60, 600, null)).toBe(0);
  });
});

describe("roomFor", () => {
  it("moves nothing while the card is over its own place", () => {
    const room = roomFor(BOARD, new Set(["a2"]), { column: "a", index: 1 }, 120);
    expect([...room.values()].every((value) => value === 0)).toBe(true);
  });

  it("closes the gap it left and opens one where it goes", () => {
    const room = roomFor(BOARD, new Set(["a2"]), { column: "b", index: 1 }, 120);
    expect(room.get("a1")).toBe(0);
    expect(room.get("a3")).toBe(-128);
    expect(room.get("tail:a")).toBe(-128);
    expect(room.get("b1")).toBe(0);
    expect(room.get("b2")).toBe(128);
    expect(room.get("tail:b")).toBe(128);
    expect(room.get("tail:c")).toBe(0);
  });

  it("moves up within its own column", () => {
    const room = roomFor(BOARD, new Set(["a3"]), { column: "a", index: 0 }, 60);
    expect(room.get("a1")).toBe(68);
    expect(room.get("a2")).toBe(68);
    expect(room.get("tail:a")).toBe(0);
  });
});

describe("floorFor", () => {
  it("grows only where a column outgrows the lane, never below where it began", () => {
    // B ends at 220; with 120 + 8 more it ends at 348, still under where the lane began.
    expect(floorFor(BOARD, new Set(["a2"]), { column: "b", index: 0 }, 120, 376)).toBe(376);
    // A ends at 368; a card of 60 + 8 from B makes it 436, past the lane.
    expect(floorFor(BOARD, new Set(["b1"]), { column: "a", index: 3 }, 60, 376)).toBe(436);
  });
});

describe("slotBox", () => {
  it("stands where the slot's top is, across the column", () => {
    expect(slotBox(B, new Set(), 2)).toEqual({ x: 284, y: 180, width: 272 });
    expect(slotBox(C, new Set(), 0)).toEqual({ x: 568, y: 44, width: 272 });
  });
});
