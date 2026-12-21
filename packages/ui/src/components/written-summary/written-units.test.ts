import { describe, expect, it } from "vitest";

import { PRESSED_SPAN, unitDelays, unitsOf, WORD_STEP, type WrittenUnit } from "./written-units";

describe("unitsOf", () => {
  it("keeps the space before a word with it, so the text reads the same", () => {
    const units = unitsOf(["Am stärksten war ", { text: "Dienstag" }, ", vor allem."], 0);
    const words = units.map((unit) => (unit.kind === "word" ? unit.text : "‹callout›"));
    expect(words).toEqual(["Am", " stärksten", " war", " ", "‹callout›", ",", " vor", " allem."]);
    expect(words.join("")).toBe("Am stärksten war ‹callout›, vor allem.");
  });

  it("gives a callout one unit that names its part, and an empty string none", () => {
    expect(unitsOf(["", { text: "a" }], 2)).toEqual([{ kind: "callout", key: "2-1", part: 1 }]);
  });

  it("gives every unit of a paragraph its own key", () => {
    const keys = unitsOf(["eins zwei ", {}, " drei"], 1).map((unit) => unit.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("unitDelays", () => {
  const words = (count: number): WrittenUnit[] =>
    Array.from({ length: count }, (_, n) => ({ kind: "word", key: String(n), text: "x" }));

  it("keeps one step between the words of a short text", () => {
    expect(unitDelays(words(4), "pressed")).toEqual([0, WORD_STEP, 2 * WORD_STEP, 3 * WORD_STEP]);
  });

  it("lets the words after a callout wait for its landing", () => {
    const units: WrittenUnit[] = [...words(1), { kind: "callout", key: "c", part: 0 }, ...words(1)];
    expect(unitDelays(units, "steady")).toEqual([0, WORD_STEP, 4 * WORD_STEP]);
  });

  it("presses a long text into the span, and leaves it alone when steady", () => {
    expect(unitDelays(words(400), "pressed").at(-1)).toBe(PRESSED_SPAN);
    expect(unitDelays(words(400), "steady").at(-1)).toBe(399 * WORD_STEP);
  });
});
