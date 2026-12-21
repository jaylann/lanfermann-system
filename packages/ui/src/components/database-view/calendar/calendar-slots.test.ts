import { describe, expect, it } from "vitest";

import {
  drawnRow,
  FIRST_HOUR,
  firstHourOf,
  layoutDay,
  rowAtOffset,
  rowOfTime,
  SLOTS_PER_DAY,
  timeOfRow,
} from "./calendar-slots";

const at = (time: string) => time;
const week = { span: 3, maxLanes: 2 };

describe("rows", () => {
  it("turns a time into its quarter hour and back", () => {
    expect(rowOfTime("00:00")).toBe(0);
    expect(rowOfTime("09:29")).toBe(37);
    expect(rowOfTime("09:30")).toBe(38);
    expect(rowOfTime("23:59")).toBe(SLOTS_PER_DAY - 1);
    expect(timeOfRow(38)).toBe("09:30");
    expect(timeOfRow(-3)).toBe("00:00");
    expect(timeOfRow(500)).toBe("23:45");
  });

  it("turns a pointer's offset into a row, kept within the day", () => {
    expect(rowAtOffset(0, 1536)).toBe(0);
    expect(rowAtOffset(16 * 38 + 5, 1536)).toBe(38);
    expect(rowAtOffset(-20, 1536)).toBe(0);
    expect(rowAtOffset(9999, 1536)).toBe(SLOTS_PER_DAY - 1);
    expect(rowAtOffset(10, 0)).toBe(0);
  });

  it("draws a late card so that it ends at midnight", () => {
    expect(drawnRow(95, 3)).toBe(93);
    expect(drawnRow(10, 3)).toBe(10);
  });

  it("opens at seven, or an hour before now where today is in sight later", () => {
    expect(firstHourOf(false, 15 * 60)).toBe(FIRST_HOUR);
    expect(firstHourOf(true, null)).toBe(FIRST_HOUR);
    expect(firstHourOf(true, 5 * 60)).toBe(FIRST_HOUR);
    expect(firstHourOf(true, 10 * 60 + 40)).toBe(9);
  });
});

describe("layoutDay", () => {
  it("lets cards that do not overlap have the whole column", () => {
    const laid = layoutDay(["08:00", "09:00"], at, week);
    expect(laid.map(({ row, lane, lanes }) => ({ row, lane, lanes }))).toEqual([
      { row: 32, lane: 0, lanes: 1 },
      { row: 36, lane: 0, lanes: 1 },
    ]);
  });

  it("stands overlapping cards side by side", () => {
    const laid = layoutDay(["09:30", "10:00"], at, week);
    expect(laid.map(({ lane, lanes }) => ({ lane, lanes }))).toEqual([
      { lane: 0, lanes: 2 },
      { lane: 1, lanes: 2 },
    ]);
  });

  it("reuses a lane once its card has ended, within the same cluster", () => {
    const laid = layoutDay(["09:00", "09:30", "09:45"], at, week);
    expect(laid.map(({ row, lane, lanes }) => ({ row, lane, lanes }))).toEqual([
      { row: 36, lane: 0, lanes: 2 },
      { row: 38, lane: 1, lanes: 2 },
      { row: 39, lane: 0, lanes: 2 },
    ]);
  });

  it("gathers what the lanes have no room for in the last lane", () => {
    const laid = layoutDay(["09:00", "09:00", "09:15", "09:15"], at, week);
    expect(laid).toHaveLength(2);
    expect(laid[0]).toMatchObject({ kind: "item", lane: 0, lanes: 2 });
    expect(laid[1]).toMatchObject({ kind: "more", lane: 1, lanes: 2 });
    expect(laid[1]?.kind === "more" && laid[1].items).toEqual(["09:00", "09:15", "09:15"]);
  });

  it("orders by time whatever order it is given, equals as given", () => {
    const items = [
      { id: "b", time: "10:00" },
      { id: "a", time: "08:00" },
      { id: "c", time: "10:00" },
    ];
    const laid = layoutDay(items, (item) => item.time, { span: 3, maxLanes: 4 });
    expect(laid.map((one) => (one.kind === "item" ? one.item.id : "more"))).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});
