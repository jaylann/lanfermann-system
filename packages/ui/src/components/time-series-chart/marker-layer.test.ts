import { describe, expect, it } from "vitest";

import { keyMarkers } from "@/internal/chart/group";
import { type ChartMarker, placeMarkers } from "@/internal/chart/markers";
import { chartClock } from "@/internal/chart/time";

import { listNotes, noteOf, notesAt } from "./marker-layer";

const others = (count: number) => `${count} weitere`;
const notes = (counts: readonly number[]) =>
  keyMarkers(
    Array.from({ length: 9 }, (_, key) => ({
      at: "2026-05-08",
      label: `Ereignis ${key}`,
      ...(counts.length > 0 && { minor: !counts.includes(key) }),
    })),
  ).map(noteOf);
const keysOf = (counts: readonly number[], above: boolean) => {
  const listed = listNotes(notes(counts), above, others);
  return [listed.notes!.map(({ key }) => Number(key)), listed.more];
};

describe("what a readout lists of a day on which more happened than it has room for", () => {
  it("is the caller's first ones", () => {
    expect(keysOf([], true)).toEqual([[0, 1, 2], "6 weitere"]);
    expect(keysOf([], false)).toEqual([[0, 1, 2, 3, 4], "4 weitere"]);
  });

  it("is what counts before that, in its place", () => {
    expect(keysOf([8], true)).toEqual([[0, 1, 8], "6 weitere"]);
    expect(keysOf([3, 5, 8], true)).toEqual([[3, 5, 8], "6 weitere"]);
  });
});

describe("a period without a flag, on a day something happened on", () => {
  const days = Array.from({ length: 5 }, (_, day) => Date.UTC(2026, 4, 6 + day));
  const period = (label: string): ChartMarker => ({
    ...{ at: "2026-05-07", until: "2026-05-09", label, flag: false },
  });
  const events = (count: number): ChartMarker[] =>
    Array.from({ length: count }, (_, key) => ({ at: "2026-05-08", label: `Ereignis ${key + 1}` }));
  /** What the readout of 8 May lists and counts. */
  const said = (markers: readonly ChartMarker[], above = true) => {
    const clock = chartClock(days, { zone: "UTC" });
    const places = placeMarkers(keyMarkers(markers), days, clock);
    const { notes = [], more } = listNotes(notesAt(2, places), above, others);
    return [notes.map(({ label }) => label), more];
  };
  const names = (count: number) => events(count).map(({ label }) => label);

  it("takes no event's place: four are named, as on a day outside it, and it after them", () => {
    expect(said(events(4))).toEqual([names(4), undefined]);
    expect(said([...events(4), period("Mai")])).toEqual([[...names(4), "Mai"], undefined]);
  });

  it("is not counted among those left out, wherever the caller gives it", () => {
    expect(said([period("Mai"), ...events(5)])).toEqual([[...names(3), "Mai"], "2 weitere"]);
    expect(said([...events(7), period("Mai")], false)).toEqual([[...names(5), "Mai"], "2 weitere"]);
  });

  it("is what is said of a day on which nothing happened", () => {
    expect(said([period("Mai")])).toEqual([["Mai"], undefined]);
    const five = ["A", "B", "C", "D", "E"];
    expect(said(five.map(period))).toEqual([five.slice(0, 3), "2 weitere"]);
  });

  it("stands after what happened where the days are written, each of the two by its day", () => {
    const places = placeMarkers(
      keyMarkers([period("Mai"), { ...period("April"), at: "2026-05-06" }, ...events(2)]),
      days,
      chartClock(days, { zone: "UTC" }),
    );
    const turned = notesAt(2, places, undefined, (markers) => markers.toReversed());
    expect(turned.map(({ label }) => label)).toEqual(["Ereignis 2", "Ereignis 1", "April", "Mai"]);
  });
});
