import { describe, expect, it } from "vitest";

import {
  drawnRow,
  FIRST_HOUR,
  firstHourOf,
  type Laid,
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
  const none = () => false;
  it("lets cards that do not overlap have the whole column", () => {
    const laid = layoutDay(["08:00", "09:00"], at, week, none);
    expect(laid.map(({ row, lane, lanes }) => ({ row, lane, lanes }))).toEqual([
      { row: 32, lane: 0, lanes: 1 },
      { row: 36, lane: 0, lanes: 1 },
    ]);
  });

  it("stands overlapping cards side by side", () => {
    const laid = layoutDay(["09:30", "10:00"], at, week, none);
    expect(laid.map(({ lane, lanes }) => ({ lane, lanes }))).toEqual([
      { lane: 0, lanes: 2 },
      { lane: 1, lanes: 2 },
    ]);
  });

  it("reuses a lane once its card has ended, within the same cluster", () => {
    const laid = layoutDay(["09:00", "09:30", "09:45"], at, week, none);
    expect(laid.map(({ row, lane, lanes }) => ({ row, lane, lanes }))).toEqual([
      { row: 36, lane: 0, lanes: 2 },
      { row: 38, lane: 1, lanes: 2 },
      { row: 39, lane: 0, lanes: 2 },
    ]);
  });

  it("gathers what the lanes have no room for in the last lane", () => {
    const laid = layoutDay(["09:00", "09:00", "09:15", "09:15"], at, week, none);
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
    const laid = layoutDay(items, (item) => item.time, { span: 3, maxLanes: 4 }, none);
    expect(laid.map((one) => (one.kind === "item" ? one.item.id : "more"))).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});

describe("layoutDay with cards that are kept", () => {
  type Card = { id: string; time: string };
  /** A day written as „id 09:00“ per card, laid out and written again: „a|k@36 +2(c,d)“. */
  const cards = (...lines: string[]): Card[] =>
    lines.map((line) => {
      const [id = "", time = ""] = line.split(" ");
      return { id, time };
    });
  const room = { week, day: { span: 4, maxLanes: 4 } };
  function laid(day: readonly Card[], { span, maxLanes }: typeof week, kept: string) {
    return layoutDay(
      day,
      (card) => card.time,
      { span, maxLanes },
      ({ id }) => kept.includes(id),
    );
  }
  const said = (cells: readonly Laid<Card>[]) =>
    cells.map((cell) => {
      const what =
        cell.kind === "item" ? cell.item.id : `+${cell.items.map(({ id }) => id).join("")}`;
      return `${what} ${timeOfRow(cell.row)} ${cell.lane + 1}/${cell.lanes}`;
    });

  it("gives the kept card a lane beside the count, which counts the others", () => {
    const three = cards("a 09:00", "b 09:00", "k 09:00");
    expect(said(laid(three, room.week, ""))).toEqual(["a 09:00 1/2", "+bk 09:00 2/2"]);
    expect(said(laid(three, room.week, "k"))).toEqual(["k 09:00 1/2", "+ab 09:00 2/2"]);
    const five = cards("a 09:00", "b 09:00", "c 09:00", "d 09:00", "k 09:00");
    expect(said(laid(five, room.day, "k"))).toEqual([
      "a 09:00 1/4",
      "b 09:00 2/4",
      "k 09:00 3/4",
      "+cd 09:00 4/4",
    ]);
  });

  it("changes nothing where the kept card is drawn anyway", () => {
    const days = [
      cards("a 09:00", "k 09:30"),
      cards("k 09:00", "a 09:00"),
      cards("k 09:00", "a 09:00", "b 09:15", "c 09:30"),
      cards("a 08:00", "k 10:00", "b 12:00"),
    ];
    for (const day of days) {
      expect(laid(day, room.week, "k")).toEqual(laid(day, room.week, ""));
      expect(laid(day, room.day, "k")).toEqual(laid(day, room.day, ""));
    }
  });

  it("finds its lane where the lanes beside it end at different rows", () => {
    // By themselves: a (1), b (2), c (1), and k behind the count that d has opened in 2.
    const day = cards("a 08:00", "b 08:30", "c 08:45", "d 09:15", "k 09:15", "e 10:30");
    expect(said(laid(day, room.week, ""))).toEqual([
      "a 08:00 1/2",
      "b 08:30 2/2",
      "c 08:45 1/2",
      "+dk 09:15 2/2",
      "e 10:30 1/1",
    ]);
    expect(said(laid(day, room.week, "k"))).toEqual([
      "a 08:00 1/2",
      "+bcd 08:30 2/2",
      "k 09:15 1/2",
      "e 10:30 1/1",
    ]);
  });

  it("tells the count by its cluster, whatever row it begins at and what others do", () => {
    const counts = (cells: readonly Laid<Card>[]) =>
      cells.flatMap((cell) => (cell.kind === "more" ? [`${cell.id}: ${timeOfRow(cell.row)}`] : []));
    const day = cards("a 09:00", "b 09:15", "c 09:30", "d 09:45", "e 10:15", "f 10:15");
    const later = cards("u 14:00", "v 14:15", "w 14:30");
    // Two counts in the morning become one when c is kept; the afternoon's stays the same one.
    const both = [...day, ...later];
    expect(counts(laid(both, room.week, ""))).toEqual([
      "36 0: 09:15",
      "36 1: 10:15",
      "56 0: 14:15",
    ]);
    expect(counts(laid(both, room.week, "c"))).toEqual(["36 0: 09:00", "56 0: 14:15"]);
    expect(counts(laid(both, room.week, "w"))).toEqual([
      "36 0: 09:15",
      "36 1: 10:15",
      "56 0: 14:00",
    ]);
  });

  it("keeps the first of the day where more are kept than there are lanes", () => {
    const day = cards("a 09:00", "k 09:00", "l 09:00", "b 09:00");
    expect(said(laid(day, room.week, "kl"))).toEqual(["k 09:00 1/2", "+alb 09:00 2/2"]);
    // Two that are all there is stand side by side, as ever.
    expect(said(laid(cards("k 09:00", "l 09:00"), room.week, "kl"))).toEqual([
      "k 09:00 1/2",
      "l 09:00 2/2",
    ]);
  });

  it("holds for any day: every card once, by row and lane, the kept one in sight", () => {
    // Made up from a fixed seed, so a failure can be found again.
    let seed = 617;
    const random = (below: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % below;
    };
    for (let run = 0; run < 400; run += 1) {
      const size = run % 2 ? room.week : room.day;
      const day = Array.from({ length: 1 + random(14) }, (_, at): Card => ({
        id: String.fromCharCode(97 + at),
        time: timeOfRow(30 + random(24)),
      }));
      const kept = day[random(day.length)]!.id;
      const cells = laid(day, size, kept);
      const ids = cells.flatMap((cell) =>
        cell.kind === "item" ? [cell.item.id] : cell.items.map(({ id }) => id),
      );
      expect([...ids].sort()).toEqual(day.map(({ id }) => id).sort());
      expect(cells.some((cell) => cell.kind === "item" && cell.item.id === kept)).toBe(true);
      for (const [at, one] of cells.entries()) {
        const next = cells[at + 1];
        if (next) expect(one.row - next.row || one.lane - next.lane).toBeLessThan(0);
        expect(one.lane).toBeLessThan(one.lanes);
        expect(one.lanes).toBeLessThanOrEqual(size.maxLanes);
        for (const other of cells.slice(at + 1)) {
          const over = one.row < other.row + other.span && other.row < one.row + one.span;
          expect(over && one.lane === other.lane).toBe(false);
        }
      }
    }
  });
});
