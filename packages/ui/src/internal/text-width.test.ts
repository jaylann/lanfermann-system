import { describe, expect, it } from "vitest";

import {
  lineCount,
  linesIn,
  roomFor,
  tabular,
  textWidth,
  textWidthAtMost,
  wrapped,
} from "./text-width";

/** Widths in thousandths of the font size, as Chromium measures Sofia Sans at 400. */
const measured: Record<string, number> = {
  a: 494,
  b: 536,
  c: 517,
  d: 543,
  e: 519,
  f: 367,
  g: 517,
  h: 556,
  i: 240,
  j: 235,
  k: 491,
  l: 236,
  m: 845,
  n: 556,
  o: 536,
  p: 537,
  q: 541,
  r: 356,
  s: 464,
  t: 385,
  u: 542,
  v: 496,
  w: 716,
  x: 477,
  y: 497,
  z: 464,
  ä: 494,
  ö: 536,
  ü: 542,
  ß: 538,
  é: 519,
  Ö: 642,
  A: 560,
  B: 573,
  C: 633,
  D: 641,
  E: 533,
  F: 504,
  G: 653,
  H: 661,
  I: 255,
  J: 265,
  K: 595,
  L: 476,
  M: 769,
  N: 662,
  O: 642,
  P: 545,
  Q: 642,
  R: 604,
  S: 568,
  T: 535,
  U: 644,
  V: 584,
  W: 847,
  X: 551,
  Y: 535,
  Z: 545,
  " ": 210,
  ".": 232,
  ",": 232,
  "-": 380,
  "−": 600,
  "+": 600,
  "&": 672,
  "%": 942,
  0: 600,
  1: 600,
  2: 600,
  3: 600,
  4: 600,
  5: 600,
  6: 600,
  7: 600,
  8: 600,
  9: 600,
};

describe("textWidthAtMost", () => {
  it.each(Object.entries(measured))("never takes %s for narrower than it is", (letter, width) => {
    expect(textWidthAtMost(letter, 1000)).toBeGreaterThanOrEqual(width);
  });

  it("stays near what a name really takes", () => {
    for (const name of ["Fotografieren mit dem Smartphone", "Wartung der Anlagen", "Öl & Filter"]) {
      const real = [...name].reduce((sum, letter) => sum + measured[letter]!, 0);
      expect(textWidthAtMost(name, 1000)).toBeLessThan(real * 1.25);
    }
  });

  it("knows letters it has no width for", () => {
    expect(textWidthAtMost("東京", 10)).toBeGreaterThanOrEqual(20);
    expect(textWidthAtMost("Ж", 10)).toBeGreaterThan(5);
    expect(textWidthAtMost("⚠\ufe0f", 10)).toBeGreaterThanOrEqual(11);
    expect(textWidthAtMost("", 10)).toBe(0);
  });

  it("is never less than what the typeface itself takes", () => {
    for (const text of [
      "Fotografieren mit dem Smartphone",
      "−1.180 Buchungen",
      "31,0 % statt 48,5 %",
    ]) {
      expect(textWidthAtMost(text, 1000)).toBeGreaterThan(textWidth(text, 1000));
    }
  });
});

describe("textWidth", () => {
  // Drawn: in Sofia Sans at 500 and 100px, as Chromium measures it.
  it.each([
    ["Neue Website mit Kalender", 1168, 1.02],
    ["Příští výstava šperků", 893, 1.15],
    ["Zażółć gęślą jaźń", 725, 1.25],
    ["Læseprøve på færgen", 923, 1.01],
    ["Жёлтые шторы", 762, 1.15],
    ["Выставка книжных иллюстраций", 1541, 1.2],
    ["Νέα ιστοσελίδα", 679, 1.35],
  ])("is not under what is drawn, and not far over it: %s", (text, drawn, most) => {
    expect(textWidth(text, 100)).toBeGreaterThanOrEqual(drawn);
    expect(textWidth(text, 100)).toBeLessThanOrEqual(drawn * most);
  });

  it("takes a sign it does not know for a wide one", () => {
    expect(textWidth("→", 100)).toBe(100);
    expect(textWidth("東", 100)).toBeGreaterThanOrEqual(100);
  });

  it("takes each digit of a tabular figure for as wide as the next", () => {
    expect(textWidth(tabular("1.111"), 100)).toBe(textWidth(tabular("8.888"), 100));
    expect(textWidth(tabular("1.111"), 100)).toBeGreaterThan(textWidth("1.111", 100));
    expect(tabular("Woche")).toBe("Woche");
  });
});

describe("lineCount", () => {
  const words = "fehlen mindestens, auch mit allen Schritten";

  it("breaks between words where a line is full", () => {
    const counts = [1000, 249, 120].map((room) => lineCount(words, 13.5, room));
    expect(counts).toEqual([1, 2, 3]);
    expect(lineCount(words, 13.5, 120)).toBe(wrapped(words, 13.5, 120)!.length);
    expect(lineCount("", 13.5, 120)).toBe(1);
  });

  it("keeps the other words apart where one is wider than the room", () => {
    // All of it would fill less than two lines, but the long word stands alone.
    expect(lineCount("auch Gutscheinverkauf bis", 13.5, 100)).toBe(4);
    expect(textWidth("auch Gutscheinverkauf bis", 13.5)).toBeLessThan(200);
  });

  it("goes on in the next line with a word that is wider than the room", () => {
    expect(wrapped("Donaudampfschifffahrt", 13.5, 60)).toBeNull();
    expect(lineCount("Donaudampfschifffahrt", 13.5, 60)).toBe(3);
  });
});

describe("an accent written apart and a hyphen that is not seen", () => {
  it.each([["textWidth", textWidth] as const, ["textWidthAtMost", textWidthAtMost] as const])(
    "take no room in %s",
    (_, width) => {
      expect(width("Gu\u0308rtel", 100)).toBe(width("Gurtel", 100));
      expect(width("Gurt\u00adband", 100)).toBe(width("Gurtband", 100));
    },
  );
});

describe("linesIn", () => {
  const name = "Fotografieren mit dem Smartphone";

  it("breaks between words", () => {
    expect(linesIn(name, 12, 1000)).toBe(1);
    expect(linesIn(name, 12, textWidthAtMost("Fotografieren mit dem", 12))).toBe(2);
    expect(linesIn(name, 12, textWidthAtMost("Fotografieren", 12))).toBe(3);
  });

  it("breaks after a hyphen", () => {
    expect(linesIn("Ulm-Söflingen", 12, textWidthAtMost("Söflingen", 12))).toBe(2);
  });

  it("breaks inside a word only where it is wider than the room", () => {
    expect(linesIn("Selbstverteidigung", 12, 60)).toBeGreaterThan(1);
    expect(linesIn("Selbstverteidigung", 12, 160)).toBe(1);
  });

  it("needs more lines the less room there is", () => {
    const lines = [40, 60, 80, 120, 200, 400].map((room) => linesIn(name, 12, room));
    expect(lines).toEqual([...lines].sort((a, b) => b - a));
    expect(linesIn(name, 12, 0)).toBe(Infinity);
  });
});

describe("roomFor", () => {
  it("is the least room for so many lines", () => {
    const name = "Schwimmen für Erwachsene";
    const room = roomFor(name, 12, 2, 400);
    expect(linesIn(name, 12, room)).toBeLessThanOrEqual(2);
    expect(linesIn(name, 12, room - 4)).toBeGreaterThan(2);
    expect(roomFor(name, 12, 1, 400)).toBe(Math.ceil(textWidthAtMost(name, 12)));
  });

  it("keeps every word whole", () => {
    const longest = Math.ceil(textWidthAtMost("Bewerbungsgespräche", 12));
    expect(roomFor("Bewerbungsgespräche", 12, 2, 400)).toBe(longest);
    expect(roomFor("Bewerbungsgespräche im Mai", 12, 2, 400)).toBeGreaterThanOrEqual(longest);
  });

  it("stops at the most there is", () => {
    expect(roomFor("Bewerbungsgespräche", 12, 2, 60)).toBe(60);
    expect(roomFor("Fotografieren mit dem Smartphone", 12, 1, 90)).toBe(90);
  });
});
