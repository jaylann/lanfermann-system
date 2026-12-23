import { describe, expect, it } from "vitest";

import {
  CALLOUT_STEPS,
  PRESSED_SPAN,
  unitDelays,
  unitsOf,
  washEnd,
  WHOLE_CHARACTERS,
  WORD_STEP,
  type WrittenUnit,
} from "./written-units";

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

  it("ties the punctuation right behind a callout to it, and nothing else", () => {
    const tied = (after: string) =>
      unitsOf([{ text: "Dienstag" }, after], 0).flatMap((unit) =>
        unit.kind === "word" && unit.tied ? [unit.text] : [],
      );
    expect(tied(", vor allem")).toEqual([","]);
    expect(tied(".")).toEqual(["."]);
    expect(tied("“, sagt sie")).toEqual(["“,"]);
    expect(tied("). Danach")).toEqual([")."]);
    expect(tied("’s Beitrag")).toEqual(["’"]);
    for (const mark of ["”", "’", "»", '"']) expect(tied(`${mark} und`)).toEqual([mark]);
    expect(tied(" am besten.")).toEqual([]);
    expect(tied("s Beitrag, dann")).toEqual([]);
    // Only behind a callout: a paragraph that begins with one has nothing to hold it to.
    expect(unitsOf(["… und so weiter"], 0)[0]).not.toHaveProperty("tied");
  });

  it("tells a mark that closes from one the word goes on behind", () => {
    const tied = (...after: string[]) =>
      unitsOf([{ text: "Mara" }, ...after], 0).flatMap((unit) =>
        unit.kind === "word" && unit.tied ? [unit.tied] : [],
      );
    for (const after of [", vor allem", ".", "“, sagt sie", ")."]) {
      expect(tied(after)).toEqual(["closing"]);
    }
    expect(tied("’s Beitrag")).toEqual(["joined"]);
    expect(tied(",5 Prozent")).toEqual(["joined"]);
    expect(tied(",", "5 Prozent")).toEqual(["joined"]);
    expect(tied(",", " vor allem")).toEqual(["closing"]);
  });

  it("cuts a callout into words from 25 characters on, and keeps its text", () => {
    const words = (text: string) => {
      const [unit] = unitsOf([{ text }], 0);
      return unit?.kind === "callout" ? unit.words : undefined;
    };
    const whole = "Karussells mit 5 Bildern";
    expect(whole).toHaveLength(WHOLE_CHARACTERS);
    expect(words(whole)).toBeUndefined();
    expect(words("")).toBeUndefined();
    const long = "Karussells mit 12 Bildern";
    expect(words(long)).toEqual(["Karussells", " mit", " 12", " Bildern"]);
    expect(words(long)?.join("")).toBe(long);
  });
});

describe("unitDelays", () => {
  const words = (count: number): WrittenUnit[] =>
    Array.from({ length: count }, (_, n) => ({ kind: "word", key: String(n), text: "x" }));

  it("keeps one step between the words of a short text", () => {
    expect(unitDelays(words(4))).toEqual([0, WORD_STEP, 2 * WORD_STEP, 3 * WORD_STEP]);
  });

  it("lets the words after a callout wait for its landing", () => {
    const units: WrittenUnit[] = [...words(1), { kind: "callout", key: "c", part: 0 }, ...words(1)];
    expect(unitDelays(units)).toEqual([0, WORD_STEP, 4 * WORD_STEP]);
  });

  it("gives every word of a callout that runs on its own time, the wash the last one's", () => {
    const long: WrittenUnit = { kind: "callout", key: "c", part: 0, words: ["a", " b", " c"] };
    const steps = [0, 1, 2, 3, 3 + CALLOUT_STEPS];
    expect(unitDelays([...words(1), long, ...words(1)])).toEqual(steps.map((n) => n * WORD_STEP));
  });

  it("presses a long text into the span", () => {
    expect(unitDelays(words(400)).at(-1)).toBe(PRESSED_SPAN);
  });
});

describe("washEnd", () => {
  it("leaves the wash as it is where a mark fits its own end", () => {
    for (const mark of [",", ".", ":", ";", "!", "’"]) expect(washEnd(mark)).toBeUndefined();
  });

  it("goes on as far behind a wider mark, or several, as behind a comma", () => {
    expect(washEnd("?")).toBe(0.6);
    expect(washEnd(").")).toBe(0.63);
    expect(washEnd("“;")).toBe(0.75);
  });

  it("knows that a comma slips under a quote", () => {
    expect(washEnd("“,")).toBe(0.64);
    expect(washEnd(").“")).toBe(0.91);
  });
});
