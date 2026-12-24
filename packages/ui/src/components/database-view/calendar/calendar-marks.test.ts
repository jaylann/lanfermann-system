import { describe, expect, it } from "vitest";

import type { DatabaseOption } from "../types";
import { fitEntries, marksOf } from "./calendar-marks";

const OPTIONS: Record<string, DatabaseOption> = {
  p: { id: "geplant", label: "Geplant", color: "blue" },
  e: { id: "erledigt", label: "Erledigt", color: "green" },
  a: { id: "angefragt", label: "Angefragt", color: "gray" },
  "!": { id: "geplatzt", label: "Geplatzt", color: "red" },
};

/**
 * A day written as a letter per entry: which places keep their mark, and what „+n“ counts. The
 * entries at `kept`, counted from 1, are the page's to keep in sight.
 */
const day = (letters: string, ...kept: number[]) => named(letters, { kept });

/** The same with the places the page keeps, and those whose mark it says warns. */
function named(
  letters: string,
  { kept = [], warned = [] }: { kept?: number[]; warned?: number[] },
) {
  const entries = [...letters].map((letter, place) => ({ letter, place }));
  const { shown, more } = marksOf(
    entries,
    ({ letter }) => OPTIONS[letter],
    ({ place }) => kept.includes(place + 1),
    ({ place }) => warned.includes(place + 1),
  );
  return [...shown.map(({ letter, place }) => `${letter}${place + 1}`), `+${more}`].join(" ");
}

describe("marksOf", () => {
  it("shows up to three entries as they stand", () => {
    expect(day("")).toBe("+0");
    expect(day("p")).toBe("p1 +0");
    expect(day("pp!")).toBe("p1 p2 !3 +0");
  });

  it("keeps a red one in sight, however late in the day, and the first beside it", () => {
    expect(day("pea!p")).toBe("p1 !4 +3");
    expect(day("ppppp!")).toBe("p1 !6 +4");
    expect(day("!!ap")).toBe("!1 a3 +2");
  });

  it("shows two that differ where none is red", () => {
    expect(day("ppea")).toBe("p1 e3 +2");
    // An entry without an option is another one, too.
    expect(day("pp?p")).toBe("p1 ?3 +2");
  });

  it("shows the first two of a day of one kind", () => {
    expect(day("pppp")).toBe("p1 p2 +2");
    expect(day("!!!!!")).toBe("!1 !2 +3");
    expect(day("????")).toBe("?1 ?2 +2");
  });

  it("gives a count of two digits the room of a mark", () => {
    expect(day("ppppppppppp")).toBe("p1 p2 +9");
    expect(day("pppppppppp!p")).toBe("!11 +11");
    expect(day("pppppppppppppp")).toBe("p1 +13");
  });

  it("keeps the page's one in sight, and beside it what fell through or another state", () => {
    expect(day("ppppp", 5)).toBe("p1 p5 +3");
    expect(day("ppepp", 5)).toBe("e3 p5 +3");
    expect(day("pp!pp", 5)).toBe("!3 p5 +3");
    expect(day("!!app", 1)).toBe("!1 a3 +3");
    // Of two kept both stand; of three the first two of the day.
    expect(day("p!ppp", 4, 5)).toBe("p4 p5 +3");
    expect(day("p!ppp", 3, 4, 5)).toBe("p3 p4 +3");
    // One mark beside a count of two digits is the kept one's.
    expect(day("pppppppppp!p", 12)).toBe("p12 +11");
  });

  it("shows one that warns before the others of its option, and before a red one", () => {
    expect(named("ppppp", { warned: [5] })).toBe("p1 p5 +3");
    expect(named("ppepp", { warned: [5] })).toBe("e3 p5 +3");
    expect(named("pp!pp", { warned: [5] })).toBe("!3 p5 +3");
    expect(named("!pp!p", { warned: [4] })).toBe("p2 !4 +3");
    // The day warns once: a second one leaves its place to a red one, or to another option.
    expect(named("p!ppp", { warned: [3, 4, 5] })).toBe("!2 p3 +3");
    expect(named("ppepp", { warned: [1, 2] })).toBe("p1 e3 +3");
    expect(named("ppppp", { warned: [3, 4] })).toBe("p1 p3 +3");
    // Where neither is there it stands as any other does.
    expect(named("ppppp", { warned: [1, 2] })).toBe("p1 p2 +3");
    // One mark beside a count of two digits is its own.
    expect(named("pppppppppp!p", { warned: [12] })).toBe("p12 +11");
    // A day that shows all its marks shows them as they stand.
    expect(named("ppp", { warned: [3] })).toBe("p1 p2 p3 +0");
  });

  it("shows one that is kept and one that warns side by side", () => {
    expect(named("p!ppp", { kept: [5], warned: [3] })).toBe("p3 p5 +3");
    // Before a second one that is kept.
    expect(named("ppppp", { kept: [1, 2], warned: [5] })).toBe("p1 p5 +3");
    expect(named("ppppp", { kept: [5], warned: [1, 2] })).toBe("p1 p5 +3");
    // The kept one warns itself: there is room for what stands beside one that warns.
    expect(named("ppppp", { kept: [5], warned: [3, 5] })).toBe("p1 p5 +3");
    expect(named("ppppp", { kept: [4, 5], warned: [4] })).toBe("p4 p5 +3");
    expect(named("pp!pp", { kept: [5], warned: [5] })).toBe("!3 p5 +3");
    // Where one mark is left it is the kept one's.
    expect(named("pppppppppp!p", { kept: [12], warned: [1] })).toBe("p12 +11");
  });
});

describe("fitEntries", () => {
  /** A day's letters in a cell of `rows`, the capital ones kept: what it shows, and „+n“. */
  const cell = (letters: string, rows: number, drafting = false) => {
    const { shown, more } = fitEntries([...letters], rows, drafting, (one) => one < "a");
    return `${shown.join("")} +${more}`;
  };

  it("shows all where they fit, else as many as leave a row for the count", () => {
    expect(cell("abcd", 4)).toBe("abcd +0");
    expect(cell("abcde", 4)).toBe("abc +2");
    expect(cell("abcd", 4, true)).toBe("ab +2");
    expect(cell("abc", 1)).toBe(" +3");
  });

  it("gives a kept one a row in its place, and counts the others", () => {
    expect(cell("abcdefgH", 4)).toBe("abH +5");
    expect(cell("abcdeFgh", 4)).toBe("abF +5");
    // What is shown anyway changes nothing, wherever in the day it stands.
    expect(cell("aBcdefgh", 4)).toBe("aBc +5");
    expect(cell("Abcdefgh", 4)).toBe("Abc +5");
    expect(cell("abC", 4)).toBe("abC +0");
  });

  it("gives the draft its row as well", () => {
    expect(cell("abcdefgH", 4, true)).toBe("aH +6");
    expect(cell("abcdefgH", 3, true)).toBe("H +7");
    // Two rows: the title being typed and the count, which is never left out.
    expect(cell("abcdefgH", 2, true)).toBe(" +8");
  });

  it("shows the first of the kept ones where they have no room themselves", () => {
    expect(cell("aBcDeFgH", 5)).toBe("BDFH +4");
    expect(cell("aBcDeFgH", 4)).toBe("BDF +5");
    expect(cell("aBcDeFgH", 6)).toBe("aBDFH +3");
  });
});
