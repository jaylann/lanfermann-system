import { describe, expect, it } from "vitest";

import { keyMarkers } from "@/internal/chart/group";

import { listNotes, noteOf } from "./marker-layer";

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
