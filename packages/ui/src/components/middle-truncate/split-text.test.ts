import { describe, expect, it } from "vitest";

import { fitName } from "@/components/attachment/kinds";

import { cutParts, splitText } from "./split-text";

const partsOf = (text: string, keep = 3) => {
  const { start, end } = splitText(text, keep);
  return [start, end];
};

describe("splitText", () => {
  it("keeps the end the measured cut keeps", () => {
    const names = [
      "Angebot_Kowalski_Herbst.pdf",
      "https://muster.example/herbstkatalog/2026.pdf",
      "/kunden/muster/seite-14",
      "Protokoll der Besprechung im Haus am See",
      "Entwu\u0308rfe-Fru\u0308hjahr-Gru\u0308n.pdf",
      "Urlaub-📷👩‍👩‍👧📷📷.zip",
      "קובץ ארוך מאוד",
    ];
    for (const name of names) {
      for (const keep of [0, 1, 3, 8]) {
        const search = fitName(name, name.length - 1, keep);
        let step = search.next(0);
        while (!step.done) step = search.next(step.value.length);
        const [start, end] = partsOf(name, keep);
        expect(step.value.slice(step.value.indexOf("…") + 1)).toBe(end);
        expect(start! + end!).toBe(name);
      }
    }
  });

  it("leaves a letter in front, however short the text", () => {
    expect(partsOf("ab.pdf")).toEqual(["a", "b.pdf"]);
    expect(partsOf("a.pdf")).toEqual(["a", ".pdf"]);
    expect(partsOf("a")).toEqual(["a", ""]);
  });

  it("keeps a space at the seam, and draws white space as a line does", () => {
    expect(partsOf("Haus am See")).toEqual(["Haus am ", "See"]);
    expect(partsOf("Haus am See", 4)).toEqual(["Haus am", " See"]);
    expect(partsOf("  Zwei  Zeilen\nund a b ")).toEqual(["Zwei Zeilen und ", "a b"]);
    expect(partsOf("10\u00a0\u00a0kg")).toEqual(["10\u00a0", "\u00a0kg"]);
  });

  it("says the way a text of one way is written, whatever the page's", () => {
    expect(splitText("2026_Angebot.pdf", 3)).toMatchObject({ way: "ltr", startWay: "ltr" });
    expect(splitText("הצעת מחיר 2026", 3)).toMatchObject({ way: "rtl", startWay: "rtl" });
    expect(splitText("2026-12-24", 3)).toMatchObject({ way: undefined, startWay: undefined });
  });

  it("parts a text of both ways only where the way changes", () => {
    expect(splitText("הצעת מחיר.pdf", 3)).toEqual({
      start: "הצעת מחיר",
      end: ".pdf",
      way: undefined,
      startWay: "rtl",
    });
    expect(splitText("Angebot הצעת.pdf", 3)).toMatchObject({ end: ".pdf", startWay: undefined });
    // Digits go along with the letters before them, so ".123" stands inside the Hebrew.
    expect(splitText("Angebot הצעת.123", 3)).toMatchObject({ start: "Angebot הצעת.123", end: "" });
    // The Latin end stands in the middle of a line from right to left.
    expect(splitText("הצעת Angebot.pdf", 3)).toMatchObject({ start: "הצעת Angebot.pdf", end: "" });
  });
});

describe("cutParts", () => {
  it("says what a cut leaves out", () => {
    expect(cutParts("Haus am See", "Ha…See")).toEqual({ start: "Ha", left: "us am ", end: "See" });
    expect(cutParts("Angebot.pdf", "….pdf")).toEqual({ start: "", left: "Angebot", end: ".pdf" });
  });

  it("finds the ellipsis that was put in beside one of the text's own", () => {
    expect(cutParts("Und dann … kam der See", "Und dann … k…See")).toEqual({
      start: "Und dann … k",
      left: "am der ",
      end: "See",
    });
    expect(cutParts("Haus am See und … so", "Haus…… so")).toEqual({
      start: "Haus",
      left: " am See und ",
      end: "… so",
    });
  });

  it("has no parts for a text that stands whole, nor for a cut of another", () => {
    expect(cutParts("Angebot.pdf", "Angebot.pdf")).toBeNull();
    expect(cutParts("Und dann …", "Und dann …")).toBeNull();
    expect(cutParts("Rechnung.pdf", "Ang…bot.pdf")).toBeNull();
  });
});
