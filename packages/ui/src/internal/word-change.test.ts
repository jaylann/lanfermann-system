import { describe, expect, it } from "vitest";

import { graphemes, letterPairs, stayingPairs } from "./word-change";

/** Spaces weigh nothing, letters one, as `watchWords` weighs a label's glyphs. */
const weight = (key: string) => (key.trim() === "" ? 0 : 1);

/** The letters of `after` that stay, as a string with a dot for each that comes in new. */
function staying(before: string, after: string) {
  const a = graphemes(before);
  const b = graphemes(after);
  const kept = new Set(stayingPairs(a, b, weight).map(([, j]) => j));
  return b.map((letter, index) => (kept.has(index) ? letter : "·")).join("");
}

describe("graphemes", () => {
  it("counts a letter written with a combining mark as one", () => {
    expect(graphemes("Nähe")).toEqual(["N", "ä", "h", "e"]);
    expect(graphemes("Größe")).toEqual(["G", "r", "ö", "ß", "e"]);
  });
});

describe("letterPairs", () => {
  it("pairs the letters two labels share, in order", () => {
    const pairs = letterPairs(graphemes("Vorjahr zeigen"), graphemes("Dieses Jahr zeigen"));
    expect(pairs.map(([i]) => "Vorjahr zeigen"[i]).join("")).toBe("ahr zeigen");
    // In order on both sides: no two letters cross.
    for (let index = 1; index < pairs.length; index++) {
      expect(pairs[index]![0]).toBeGreaterThan(pairs[index - 1]![0]);
      expect(pairs[index]![1]).toBeGreaterThan(pairs[index - 1]![1]);
    }
  });

  it("keeps a run whole rather than lending a letter of it to another word", () => {
    // A longest common subsequence would pair the „l“ of „laden“ with the one of „Alle“.
    expect(staying("laden", "Alle laden")).toBe("·····laden");
    expect(staying("Alle laden", "laden")).toBe("laden");
    expect(letterPairs(graphemes("laden"), graphemes("Alle laden"))).toEqual([
      [0, 5],
      [1, 6],
      [2, 7],
      [3, 8],
      [4, 9],
    ]);
  });

  it("pairs nothing between labels with nothing in common", () => {
    expect(letterPairs(["a", "b"], ["c", "d"])).toEqual([]);
    expect(letterPairs([], ["c"])).toEqual([]);
  });
});

describe("stayingPairs", () => {
  it("keeps the part two labels share", () => {
    expect(staying("Vorjahr zeigen", "Dieses Jahr zeigen")).toBe("········ahr zeigen");
    expect(staying("Alle zeigen", "Nur offene Angebote zeigen")).toBe("··················· zeigen");
  });

  it("lets a letter the labels share only by chance fade instead of crossing the word", () => {
    // „s“ of „Dieses“ would travel into „Als“; only the ending „en“ is a run.
    expect(staying("Dieses Jahr zeigen", "Als CSV laden")).toBe("···········en");
  });

  it("keeps a symbol on its own", () => {
    const symbol = (key: string) => (key === "icon" ? 2 : weight(key));
    expect(stayingPairs(["icon", "a"], ["icon", "b"], symbol)).toEqual([[0, 0]]);
  });

  it("lets a single letter of a word the run leaves behind fade with its word", () => {
    // „e zeigen“ is the longest run, but its „e“ would tear „Alle“ apart.
    expect(staying("Alle zeigen", "Angebote zeigen")).toBe("········ zeigen");
    expect(staying("Daten laden", "Daten l")).toBe("Daten ·");
    // Two letters of a word are a run of their own and stay.
    expect(staying("Vorjahr zeigen", "Dieses Jahr zeigen")).toBe("········ahr zeigen");
  });

  it("does not count spaces towards a run", () => {
    // „ b“ is one letter and a space: not a run.
    expect(staying("a b", "x b a")).toBe("·····");
    expect(staying("ab", "x ab")).toBe("··ab");
  });
});
