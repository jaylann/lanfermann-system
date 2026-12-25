import { describe, expect, it } from "vitest";

import {
  dropWide,
  linesOf,
  longestIn,
  longestWord,
  lossWide,
  noteWide,
  stackedWide,
  stackHigh,
  textWide,
  TYPE,
  wordsHigh,
} from "./across-text";

describe("how much room words take", () => {
  it("goes by the letters, not by how many there are", () => {
    expect(textWide("wwww")).toBeGreaterThan(textWide("illi") * 2);
    expect(textWide("240", TYPE.count)).toBe(3 * 13);
    expect(textWide("111")).toBe(textWide("888"));
    expect(textWide(undefined)).toBe(0);
  });

  it("breaks a name between its words, and a word that is longer than the line", () => {
    expect(linesOf("Taxis", 184)).toBe(1);
    expect(linesOf("Empfehlung aus dem großen Kollegium", 184)).toBe(2);
    expect(linesOf("Donaudampfschifffahrtsgesellschaft", 100)).toBeGreaterThan(2);
    expect(linesOf("", 184)).toBe(1);
  });

  it("counts the lines beside a stream, the small ones on either side of it", () => {
    const door = { key: "", of: { name: "Taxis" }, count: "210", remark: undefined };
    expect([0, 1].map((under) => wordsHigh(door, 184, under))).toEqual([20, 36]);
    expect(wordsHigh({ ...door, remark: "nachts", apart: "nicht mitgez\u00e4hlt" }, 184, 1)).toBe(
      52,
    );
    // The sign of a fault takes room from the name.
    const fault = { ...door, of: { name: "Initiativbewerbung" }, tone: "warning" as const };
    expect(wordsHigh(fault, 120, 0)).toBe(20 * linesOf("Initiativbewerbung", 98));
  });

  it("gives a loss a column its longest word fits in", () => {
    const loss = { key: "", count: "\u221211", remark: undefined, tone: undefined };
    const of = { name: "nicht zustellbar" };
    for (const steps of [2, 4, 7]) {
      expect(lossWide({ ...loss, of }, steps)).toBeGreaterThan(longestWord(of.name));
    }
    expect(lossWide({ ...loss, of }, 7)).toBeLessThan(lossWide({ ...loss, of }, 2));
    expect(lossWide({ ...loss, of: null }, 4)).toBe(44);
  });

  it("has a closer form's words on more lines, and none of them broken", () => {
    const loss = { key: "", count: "\u2212236", remark: undefined, tone: undefined };
    const of = { name: "Instrument nicht im Angebot" };
    expect(dropWide({ ...loss, of })).toBeGreaterThan(longestWord(of.name));
    expect(dropWide({ ...loss, of }) * 2).toBeGreaterThan(textWide(`\u2212236 ${of.name}`));
    expect(dropWide({ ...loss, of: null })).toBe(44);
  });

  it("leaves none of a remark's words broken there either", () => {
    const remark = "auch Mehrfachbestellungen";
    const long = textWide("Mehrfachbestellungen", TYPE.small);
    const loss = { key: "", of: { name: "doppelt" }, count: "\u221238", remark };
    expect(dropWide(loss)).toBeGreaterThanOrEqual(long + 4);
    expect(longestIn(loss)).toBe(long);
    expect(longestIn({ of: loss.of, apart: remark })).toBe(long);
    expect(noteWide({ key: "remark", words: remark })).toBe(long);
    // A mark's label stands before what it says, with a colon.
    const mark = { step: "Bestellt", label: "Mehrfachbestellungen" };
    expect(noteWide({ key: "mark", words: "seit Mai", mark })).toBeGreaterThan(long);
  });

  it("stacks a name over its count there, and what it is worth beside that", () => {
    const end = { key: "", of: { name: "Taschen" }, count: "241", remark: undefined };
    expect(stackHigh(end, 92)).toBe(40);
    expect(stackHigh({ ...end, remark: "meist im Winter", apart: "nur blaue" }, 92)).toBe(72);
    expect(stackedWide({ ...end, figure: "3 Tage" })).toBeGreaterThan(stackedWide(end) + 30);
    expect(longestIn({ of: end.of, tone: "warning" })).toBeGreaterThan(longestIn(end));
  });
});
