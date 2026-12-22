import { describe, expect, it } from "vitest";

import { placesWithNotes } from "./row-note";

describe("placesWithNotes", () => {
  const places = [{ key: "a" }, { key: "b" }];

  it("changes as a note comes, goes or moves to another record", () => {
    const seen = [
      placesWithNotes(places, new Map()),
      placesWithNotes(places, new Map([["a", "Fällig"]])),
      placesWithNotes(places, new Map([["b", "Fällig"]])),
    ];
    expect(new Set(seen).size).toBe(3);
  });

  it("stays the same where only a note's words change", () => {
    expect(placesWithNotes(places, new Map([["a", "Fällig"]]))).toBe(
      placesWithNotes(places, new Map([["a", "Bald fällig"]])),
    );
  });
});
