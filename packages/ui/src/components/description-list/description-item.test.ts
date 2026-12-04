import { describe, expect, it } from "vitest";

import { shownItems } from "./description-item";

const keys = (items: Parameters<typeof shownItems>[0]) => shownItems(items).map(({ key }) => key);

describe("the facts that are shown", () => {
  it("are keyed by the key they are given, or by their place", () => {
    expect(
      keys([
        { term: "Kunde", details: "Bäckerei Kornprobst", key: "kunde" },
        { term: "Betrag", details: "1.240,00 €" },
        { term: "Positionen", details: 12, key: 7 },
      ]),
    ).toEqual(["key:kunde", "at:1", "key:7"]);
  });

  it("keep the others' keys when a fact empties", () => {
    // `at:2` stays `at:2` whether or not the fact before it has a value.
    expect(
      keys([
        { term: "Kunde", details: "Bäckerei Kornprobst" },
        { term: "Bezahlt am", details: null },
        { term: "Betrag", details: "1.240,00 €" },
      ]),
    ).toEqual(["at:0", "at:2"]);
  });

  it("keep a given key apart from a place", () => {
    const [first, second] = keys([
      { term: "Kunde", details: "Bäckerei Kornprobst", key: 1 },
      { term: "Betrag", details: "1.240,00 €" },
    ]);
    expect(first).not.toBe(second);
  });
});
