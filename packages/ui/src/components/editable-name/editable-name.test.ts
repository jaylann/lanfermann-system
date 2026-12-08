import { describe, expect, it } from "vitest";

import {
  baseNameEnd,
  collapseSpaces,
  flattenLines,
  nameToTake,
  selectionEnd,
} from "./editable-name";

describe("baseNameEnd", () => {
  it("ends the base name before the extension", () => {
    expect(baseNameEnd("hero.webp")).toBe(4);
    expect(baseNameEnd("Angebot_Kowalski_Herbst.pdf")).toBe(23);
  });

  it("takes the whole name where there is no extension", () => {
    expect(baseNameEnd("entwürfe")).toBe(8);
    expect(baseNameEnd("README")).toBe(6);
  });

  it("keeps a dotted version in the base name", () => {
    expect(baseNameEnd("release-1.2.3456789")).toBe(19);
  });

  it("keeps the last extension of a double one apart", () => {
    expect(baseNameEnd("backup.tar.gz")).toBe(10);
  });

  it("treats a leading dot as part of the name", () => {
    expect(baseNameEnd(".env")).toBe(4);
  });
});

describe("flattenLines", () => {
  it("leaves one line as it is, with the spaces it was typed with", () => {
    expect(flattenLines("Herbstfest  der Schreinerei ")).toBe("Herbstfest  der Schreinerei ");
    expect(flattenLines("")).toBe("");
  });

  it("makes one space of a line break and the spaces around it", () => {
    expect(flattenLines("Herbstfest\nder Schreinerei")).toBe("Herbstfest der Schreinerei");
    expect(flattenLines("Herbstfest \r\n  der Schreinerei")).toBe("Herbstfest der Schreinerei");
    expect(flattenLines("eins\n\n\nzwei\u2028drei\u2029vier")).toBe("eins zwei drei vier");
  });

  it("turns a break at either end into a space, which taking the name trims", () => {
    expect(flattenLines("\nHerbstfest\n")).toBe(" Herbstfest ");
  });
});

describe("nameToTake", () => {
  it("is the typed name without the spaces around it", () => {
    expect(nameToTake("  titel.webp ", "hero.webp", false)).toBe("titel.webp");
  });

  it("is nothing where the name is as it was", () => {
    expect(nameToTake("hero.webp", "hero.webp", false)).toBeUndefined();
    expect(nameToTake(" hero.webp ", "hero.webp", true)).toBeUndefined();
  });

  it("keeps the old name over an empty field unless the value may be empty", () => {
    expect(nameToTake("", "hero.webp", false)).toBeUndefined();
    expect(nameToTake("   ", "hero.webp", false)).toBeUndefined();
    expect(nameToTake("", "Herbstfest", true)).toBe("");
    expect(nameToTake("  \n ", "Herbstfest", true)).toBe("");
  });

  it("is nothing for a value that was empty and stays empty", () => {
    expect(nameToTake(" ", "", true)).toBeUndefined();
  });

  it("takes a pasted break as a space", () => {
    expect(nameToTake("Herbstfest\nder Schreinerei\n", "Herbstfest", false)).toBe(
      "Herbstfest der Schreinerei",
    );
  });
});

describe("selectionEnd", () => {
  it("selects a file's base name, so what is typed keeps the extension", () => {
    expect(selectionEnd("hero.webp", "base")).toBe(4);
    expect(selectionEnd("entwürfe", "base")).toBe(8);
  });

  it("selects the whole of a title, which has no extension", () => {
    // As a file name, „.2“ would be its extension and stay out of the selection.
    expect(selectionEnd("Vortrag v1.2", "base")).toBe(10);
    expect(selectionEnd("Vortrag v1.2", "all")).toBe(12);
    expect(selectionEnd("hero.webp", "all")).toBe(9);
  });

  it("selects nothing in an empty value", () => {
    expect(selectionEnd("", "all")).toBe(0);
    expect(selectionEnd("", "base")).toBe(0);
  });
});

describe("collapseSpaces", () => {
  it("makes one space of every run of spaces", () => {
    expect(collapseSpaces("Herbstfest   der  Schreinerei")).toBe("Herbstfest der Schreinerei");
    expect(collapseSpaces("eins \u2009 zwei")).toBe("eins zwei");
  });

  it("keeps the no-break space of a run, which holds a number to its unit", () => {
    expect(collapseSpaces("Umsatz 68 \u202f%")).toBe("Umsatz 68\u202f%");
    expect(collapseSpaces("1.900\u00a0 € im Monat")).toBe("1.900\u00a0€ im Monat");
    expect(collapseSpaces("Seite  \u2007 7")).toBe("Seite\u20077");
  });

  it("makes a space of a tab", () => {
    expect(collapseSpaces("Herbstfest\tder Schreinerei")).toBe("Herbstfest der Schreinerei");
  });

  it("keeps a single space and a single no-break space as they are", () => {
    expect(collapseSpaces("Umsatz 68\u202f%")).toBe("Umsatz 68\u202f%");
    expect(collapseSpaces("1.900\u00a0€ im Monat")).toBe("1.900\u00a0€ im Monat");
    expect(collapseSpaces("Herbst\u2009fest")).toBe("Herbst\u2009fest");
    expect(collapseSpaces("")).toBe("");
  });
});

describe("nameToTake for a name that wraps", () => {
  it("collapses runs of spaces, where a file name keeps them as typed", () => {
    expect(nameToTake("Herbstfest  der   Schreinerei", "Herbstfest", false, true)).toBe(
      "Herbstfest der Schreinerei",
    );
    expect(nameToTake("Angebot  Kowalski.pdf", "Angebot.pdf", false)).toBe("Angebot  Kowalski.pdf");
  });

  it("collapses the spaces a pasted break leaves beside other spaces", () => {
    expect(nameToTake("Herbstfest \n der  Schreinerei ", "Herbstfest", false, true)).toBe(
      "Herbstfest der Schreinerei",
    );
  });

  it("is nothing where the title, its spaces collapsed, is the one stored", () => {
    expect(
      nameToTake("Herbstfest  der Schreinerei", "Herbstfest der Schreinerei", false, true),
    ).toBeUndefined();
  });

  it("is nothing for a title stored with runs of spaces, opened and left as it was", () => {
    const stored = "Herbstfest  der   Schreinerei";
    expect(nameToTake(stored, stored, false, true)).toBeUndefined();
    expect(nameToTake(` ${stored} `, stored, true, true)).toBeUndefined();
    expect(nameToTake("Umsatz 68 \u202f%", "Umsatz 68 \u202f%", false, true)).toBeUndefined();
  });

  it("still takes a title whose words changed, its spaces collapsed", () => {
    expect(nameToTake("Herbstfest  im Hof", "Herbstfest  der Schreinerei", false, true)).toBe(
      "Herbstfest im Hof",
    );
  });

  it("keeps the old title over a field of spaces unless the value may be empty", () => {
    expect(nameToTake("   ", "Herbstfest", false, true)).toBeUndefined();
    expect(nameToTake("   ", "Herbstfest", true, true)).toBe("");
  });
});
