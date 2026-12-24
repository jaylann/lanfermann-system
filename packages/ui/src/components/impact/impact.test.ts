import { describe, expect, it } from "vitest";

import { type ImpactDay, type ImpactEvent, readImpact } from "./impact";

const at = (day: number) => `2026-03-${String(day).padStart(2, "0")}`;
/** Days from the first of March on, each with what it brought beyond a usual of 100. */
const days = (...beyond: (number | null)[]): ImpactDay[] =>
  beyond.map((off, index) => ({
    at: at(index + 1),
    value: off === null ? null : 100 + off,
    usual: 100,
  }));
const read = (data: readonly ImpactDay[], events: readonly ImpactEvent[]) =>
  readImpact(data, events, { zone: "UTC" });
const moved = (from: number, to = from, more: Partial<ImpactEvent> = {}): ImpactEvent => ({
  ...{ at: at(from), from: at(from), to: at(to), result: "moved", label: `ab ${from}` },
  ...more,
});

describe("readImpact", () => {
  it("works out what an event brought from its own days", () => {
    const impact = read(days(5, 40, 20, -10, 7), [moved(2, 4)]);
    const [event] = impact.moved;
    expect(event).toMatchObject({ from: 1, to: 3, on: 1, amount: 50, sums: [0, 40, 60, 50] });
    // Days that are nobody's own don't count, however far they lie from the usual.
    expect(impact.sums).toEqual([0, 40, 60, 50, 50]);
    expect(impact.total).toBe(50);
  });

  it("adds up: the amounts come to the total, also where the days of two overlap", () => {
    const {
      moved: own,
      total,
      others,
    } = read(days(10, 20, 30, 40, 50), [moved(3, 5), moved(1, 3), moved(2)]);
    expect(own.map(({ from, to, amount }) => [from, to, amount])).toEqual([
      [0, 2, 60],
      [3, 4, 90],
    ]);
    expect(own.reduce((sum, { amount }) => sum + amount, 0)).toBe(total);
    // The one whose only day is another's already stands with that one.
    expect(others).toMatchObject([{ key: 2, result: "shared" }]);
  });

  it("doesn't count to one that moved nothing what another brought on its days", () => {
    const { others } = read(days(1, -2, 300, 400, 3), [
      { at: at(1), from: at(1), to: at(5), result: "chance", label: "Beitrag" },
      moved(3, 4),
    ]);
    expect(others).toMatchObject([{ amount: 2, sums: [0, 1, -1, -1, -1, 2] }]);
  });

  it("names each event by its key, else by its day and its words, and none like another", () => {
    const { others } = read(days(1, 2), [
      ...[{}, {}, { key: "own" }].map((more) => ({
        ...{ at: at(1), result: "chance" as const, label: "Post" },
        ...more,
      })),
      { at: at(2), result: "chance", label: "Post" },
    ]);
    const ids = others.map(({ id }) => id);
    expect(new Set(ids).size).toBe(4);
    expect(ids[2]).toBe("own");
    expect(ids[1]).toBe(`${ids[0]} 1`);
  });

  it("says that nobody knows where nothing was counted, and never nought", () => {
    const { moved: own, others } = read(days(1, null, null, 4), [moved(2, 3)]);
    expect(own).toEqual([]);
    expect(others).toMatchObject([{ result: "unknown" }]);
    const partly = read(days(1, 8, null, 4), [moved(2, 3)]);
    expect(partly.moved).toMatchObject([{ amount: 8, sums: [0, 8, 8] }]);
    const unknown = read([{ at: at(1), value: 5, usual: null }], [moved(1)]);
    expect(unknown.others).toMatchObject([{ result: "unknown" }]);
  });

  it("counts what was done, and how often nothing is noted", () => {
    const { events, told, unnoted } = read(days(9, 9, 9, 9), [
      moved(1),
      moved(2, 2, { label: undefined }),
      { at: at(3), result: "chance", label: "still" },
      { at: at(4), result: "measuring", label: "neu" },
    ]);
    expect({ events, told, unnoted }).toEqual({ events: 3, told: 1, unnoted: 1 });
  });

  it("leaves out of the count what the page doesn't show as an event, and keeps its name and amount", () => {
    const impact = read(days(9, 8, 7, 6), [
      moved(1),
      moved(2, 2, { uncounted: true }),
      { at: at(3), result: "chance", label: "still" },
      { at: at(4), result: "chance", label: "leise", uncounted: true },
    ]);
    const { events, told, unnoted, total } = impact;
    // It is named, so nobody says that nothing is noted for it.
    expect({ events, told, unnoted, total }).toEqual({ events: 2, told: 1, unnoted: 0, total: 17 });
    expect(impact.moved.map(({ own }) => own.label)).toEqual(["ab 1", "ab 2"]);
    // One that moved nothing is no step either: what is counted is what is listed.
    expect(impact.others.map(({ own }) => own.label)).toEqual(["still"]);
  });

  it("keeps an event outside the days, without a place on them", () => {
    const { others, events } = read(days(1, 2), [
      { at: "2026-05-01", result: "unknown", label: "später" },
      { at: "kein Datum", result: "unknown", label: "nie" },
    ]);
    expect(others).toMatchObject([{ on: null, sums: [0] }]);
    expect(events).toBe(1);
  });

  it("reads days in any order of an event's ends, and an event without days as its own", () => {
    const { moved: own } = read(days(1, 2, 3), [
      moved(3, 2),
      { at: at(1), result: "moved", label: "allein" },
    ]);
    expect(own.map(({ from, to }) => [from, to])).toEqual([
      [0, 0],
      [1, 2],
    ]);
  });

  it("counts up to the event's own day where only the first is given", () => {
    const { moved: own } = read(days(1, 2, 3, 4), [
      { at: at(3), from: at(2), result: "moved", label: "vorab gemerkt" },
    ]);
    expect(own).toMatchObject([{ from: 1, to: 2, amount: 5 }]);
  });

  it("leaves out what nobody noted and nobody counted", () => {
    const { others, events, unnoted } = read(days(1, null), [
      { at: at(2), result: "moved" },
      { at: at(1), result: "chance" },
    ]);
    expect({ others, events, unnoted }).toEqual({ others: [], events: 0, unnoted: 0 });
  });

  it("has nothing to say about no days", () => {
    expect(read([], [moved(1)])).toMatchObject({ moved: [], total: 0, sums: [] });
  });
});
