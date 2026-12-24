import { describe, expect, it } from "vitest";

import {
  extensionOf,
  fitName,
  kindOf,
  lettersOf,
  mayBeTransparent,
  splitName,
  typeWord,
} from "./kinds";

describe("mayBeTransparent", () => {
  it("says yes for the formats that can hold see-through pixels", () => {
    expect(mayBeTransparent({ name: "logo.svg", type: "image/svg+xml" })).toBe(true);
    expect(mayBeTransparent({ name: "badge.png", type: "image/png" })).toBe(true);
    expect(mayBeTransparent({ name: "hero.webp", type: "image/webp" })).toBe(true);
    expect(mayBeTransparent({ name: "lade.gif", type: "image/gif" })).toBe(true);
    expect(mayBeTransparent({ name: "titelbild.avif", type: "image/avif" })).toBe(true);
    expect(mayBeTransparent({ name: "favicon.ico", type: "image/x-icon" })).toBe(true);
    expect(mayBeTransparent({ name: "favicon.ico", type: "image/vnd.microsoft.icon" })).toBe(true);
  });

  it("says no for photos that cannot", () => {
    expect(mayBeTransparent({ name: "ofen.jpg", type: "image/jpeg" })).toBe(false);
    expect(mayBeTransparent({ name: "IMG_2041.HEIC", type: "image/heic" })).toBe(false);
    expect(mayBeTransparent({ name: "ofen.jpeg" })).toBe(false);
  });

  it("lets an image type decide over the extension", () => {
    expect(mayBeTransparent({ name: "logo.png", type: "image/jpeg" })).toBe(false);
    expect(mayBeTransparent({ name: "logo", type: "Image/SVG+XML; charset=utf-8" })).toBe(true);
  });

  it("reads the extension where the type says nothing about the picture", () => {
    expect(mayBeTransparent({ name: "Logo_Dark.SVG" })).toBe(true);
    expect(mayBeTransparent({ name: "favicon.ico", type: "application/octet-stream" })).toBe(true);
    expect(mayBeTransparent({ name: "Angebot.pdf", type: "application/pdf" })).toBe(false);
    expect(mayBeTransparent({ name: "LIESMICH" })).toBe(false);
  });
});

describe("kindOf", () => {
  it("reads the MIME type first", () => {
    expect(kindOf({ name: "scan", type: "application/pdf" })).toBe("pdf");
    expect(kindOf({ name: "IMG_2041.HEIC", type: "image/heic" })).toBe("image");
    expect(
      kindOf({
        name: "Preise",
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    ).toBe("sheet");
  });

  it("falls back to the extension", () => {
    expect(kindOf({ name: "Leistungsverzeichnis.xlsx" })).toBe("sheet");
    expect(kindOf({ name: "Fotos-Baustelle.ZIP" })).toBe("archive");
    expect(kindOf({ name: "notiz.txt", type: "text/plain" })).toBe("document");
  });

  it("calls the rest a file", () => {
    expect(kindOf({ name: "export.bin", type: "application/octet-stream" })).toBe("file");
    expect(kindOf({ name: "LIESMICH" })).toBe("file");
  });
});

describe("extensionOf and splitName", () => {
  it("keeps the extension apart, as it was written", () => {
    expect(extensionOf("Angebot.PDF")).toBe("pdf");
    expect(splitName("Q3 Deck — FINAL v12.pdf")).toEqual({
      stem: "Q3 Deck — FINAL v12",
      end: ".pdf",
    });
  });

  it("leaves names without an extension whole", () => {
    expect(splitName(".env")).toEqual({ stem: ".env", end: "" });
    expect(splitName("Version 2.0.1-final")).toEqual({ stem: "Version 2.0.1-final", end: "" });
  });
});

describe("fitName", () => {
  // One unit per letter: the width a text is drawn at is its length.
  const fit = (name: string, width: number, keep?: number) => {
    const search = fitName(name, width, keep);
    let step = search.next(0);
    while (!step.done) step = search.next(step.value.length);
    return step.value;
  };

  it("leaves a name that fits as it is", () => {
    expect(fit("Angebot.pdf", 11)).toBe("Angebot.pdf");
  });

  it("cuts in the middle, keeping the extension and the last letters before it", () => {
    expect(fit("Angebot-Kornprobst.pdf", 18)).toBe("Angebot-Ko…bst.pdf");
    expect(fit("Angebot-Kornprobst.pdf", 18).length).toBeLessThanOrEqual(18);
  });

  it("cuts at the end of the name, before the extension, when nothing is kept", () => {
    expect(fit("Angebot-Kornprobst.pdf", 18, 0)).toBe("Angebot-Kornp….pdf");
  });

  it("gives up the kept letters before the last letter of the head", () => {
    expect(fit("Angebot-Kornprobst.pdf", 7)).toBe("A…t.pdf");
    expect(fit("Angebot-Kornprobst.pdf", 3)).toBe("….pdf");
  });

  it("leaves no space before the ellipsis", () => {
    expect(fit("Fotos Backstube.zip", 14)).toBe("Fotos…ube.zip");
  });

  it("never cuts through a letter written in two parts", () => {
    // A Mac names its files with the dots apart from the letter: „ü“ is „u“ and U+0308.
    expect(fit("Entwu\u0308rfe-Fru\u0308hjahr.pdf", 13)).toBe("Entw…ahr.pdf");
    expect(fit("Angebot-Gru\u0308n.pdf", 12, 2)).toBe("Ange…u\u0308n.pdf");
  });

  it("never cuts through an emoji", () => {
    expect(fit("Urlaub-📷📷📷📷.zip", 14)).toBe("Url…📷📷📷.zip");
  });
});

describe("fitName's tries", () => {
  // Letters as uneven as a font draws them: an „i“ is a quarter of a „W“.
  const drawn = (text: string) =>
    Array.from(text).reduce(
      (sum, letter) => sum + (/[il.]/.test(letter) ? 3 : /[MW]/.test(letter) ? 12 : 7),
      0,
    );
  const search = (name: string, width: number) => {
    const tries = fitName(name, width);
    let step = tries.next(0);
    let count = 0;
    while (!step.done) {
      count++;
      step = tries.next(drawn(step.value));
    }
    return { cut: step.value, count };
  };

  it("finds the longest cut that fits, in every width", () => {
    for (const name of [
      "ilililililililWMWMWMWMWMWM.pdf",
      "WMWMWMWMWMilililililililil.pdf",
      "Angebot-Will.pdf",
    ]) {
      const head = name.slice(0, -4 - 3);
      for (let width = drawn("W…bst.pdf"); width < drawn(name); width++) {
        const cuts = Array.from(head, (_, i) => `${head.slice(0, i + 1)}…${name.slice(-7)}`);
        const longest = cuts.findLast((cut) => drawn(cut) <= width);
        if (longest) expect(search(name, width).cut).toBe(longest);
      }
    }
  });

  it("asks for few widths, since each is a layout of the page", () => {
    const name = `https://muster.example/${"herbst-".repeat(8)}seite-14.html`;
    const counts = Array.from({ length: 200 }, (_, i) => search(name, 150 + i).count);
    // The whole name, then the tries: halving the letters took six or seven.
    expect(counts.reduce((sum, count) => sum + count) / counts.length).toBeLessThan(5);
    expect(Math.max(...counts)).toBeLessThan(9);
  });
});

describe("lettersOf", () => {
  it("takes a plain text apart as the segmenter does", () => {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    for (const text of [
      "Grüße_10\u00a0%.pdf",
      "Fru\u0308hjahr",
      "a\r\nb",
      "📷👩‍👩‍👧👋🏽",
      "©\ufe0f",
      "",
    ]) {
      expect(lettersOf(text)).toEqual(Array.from(segmenter.segment(text), (part) => part.segment));
    }
  });
});

describe("typeWord", () => {
  it("names the extension, or the kind", () => {
    expect(typeWord({ name: "Angebot.pdf" })).toBe("PDF");
    expect(typeWord({ name: "Backstube", type: "image/png" })).toBe("Bild");
  });
});
