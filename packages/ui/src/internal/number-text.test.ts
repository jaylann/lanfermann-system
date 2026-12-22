import { describe, expect, it } from "vitest";

import { type NumberMarks, numberMarks, readMarks, takeEdit } from "./number-text";

const de = numberMarks("de-DE", undefined) as NumberMarks;
const en = numberMarks("en-US", undefined) as NumberMarks;

describe("the marks of a locale", () => {
  it("are the point and the comma, whichever groups", () => {
    expect(de).toEqual({ group: ".", decimal: ",", between: 3 });
    expect(en).toEqual({ group: ",", decimal: ".", between: 3 });
    expect(numberMarks("en-IN", undefined)).toEqual({ group: ",", decimal: ".", between: 2 });
  });

  it("are found whatever the format hides", () => {
    for (const format of [
      { useGrouping: false },
      { maximumFractionDigits: 0 },
      { notation: "compact" },
      { style: "currency", currency: "EUR" },
      { style: "percent" },
      { style: "unit", unit: "hour" },
    ] satisfies Intl.NumberFormatOptions[]) {
      expect(numberMarks("de-DE", format)).toEqual(de);
    }
  });

  it("are the runtime's where the field names no locale, as Base UI writes its number", () => {
    const runtime = new Intl.NumberFormat().resolvedOptions().locale;
    expect(numberMarks(undefined, undefined)).toEqual(numberMarks(runtime, undefined));
  });

  it("are left alone where one of the two is not in use", () => {
    expect(numberMarks("fr-FR", undefined)).toBeNull();
    expect(numberMarks("de-CH", undefined)).toBeNull();
  });
});

describe("a typed number", () => {
  it.each([
    ["1.5", "1,5"],
    ["1.50", "1,50"],
    ["1.500", "1.500"],
    ["1.5000", "1,5000"],
    ["1.", "1."],
    ["1500.5", "1500,5"],
    // Three digits follow, but what stands before the mark cannot lead a group.
    ["0.125", "0,125"],
    ["-0.125", "-0,125"],
    ["00.125", "00,125"],
    ["012.500", "012,500"],
    ["1234.567", "1234,567"],
    ["12.500", "12.500"],
    ["123.500", "123.500"],
    ["-1.5 %", "-1,5 %"],
    [".5", ",5"],
    [".500", ",500"],
    ["1,5", "1,5"],
    ["1,234", "1,234"],
    ["1.500,25", "1.500,25"],
    ["1.500.000", "1.500.000"],
    ["1.500.5", "1.500,5"],
    // Written the English way.
    ["1,234.56", "1.234,56"],
    ["1,234.567", "1.234,567"],
    ["1,234,567", "1.234.567"],
    // The point of a unit is no mark of the number.
    ["1.5 Std.", "1,5 Std."],
    ["12 Std.", "12 Std."],
    ["2.780,00 €", "2.780,00 €"],
  ])("in German, %s is read as %s", (text, read) => {
    expect(readMarks(text, de)).toBe(read);
  });

  it.each([
    ["1,5", "1.5"],
    ["1,500", "1,500"],
    ["0,125", "0.125"],
    ["1500,500", "1500.500"],
    ["1.234,56", "1,234.56"],
    ["1.500", "1.500"],
    [",5", ".5"],
  ])("in English, %s is read as %s", (text, read) => {
    expect(readMarks(text, en)).toBe(read);
  });

  it.each(["1.5.0", "01.02.2026", "1,5.0", "1.5,0", "1,234.567,8"])("%s is none", (text) => {
    expect(readMarks(text, de)).toBeNull();
  });

  it("groups by two in India", () => {
    const india = numberMarks("en-IN", undefined) as NumberMarks;
    expect(readMarks("12,34,567", india)).toBe("12,34,567");
    expect(readMarks("1,5", india)).toBe("1.5");
  });
});

describe("a change of the text", () => {
  /** `|` marks the caret after the change. */
  const edit = (after: string, inserted: string | null, formatted = true) => {
    const caret = after.indexOf("|");
    const reading = takeEdit({ after: after.replace("|", ""), caret, inserted, formatted }, de);
    return (
      reading && [
        `${reading.shown.slice(0, reading.caret)}|${reading.shown.slice(reading.caret)}`,
        reading.read,
      ]
    );
  };

  it("takes the group marks the field wrote with it, so it never shows one it reads otherwise", () => {
    expect(edit("1.50|", "")).toEqual(["150|", "150"]);
    expect(edit("1.5000|", "0")).toEqual(["15000|", "15000"]);
    expect(edit("21|.500", "2")).toEqual(["21|500", "21500"]);
    expect(edit("|.500", "")).toEqual(["|500", "500"]);
    expect(edit("1.234|567,5", "")).toEqual(["1234|567,5", "1234567,5"]);
    expect(edit("1.50| Std.", "")).toEqual(["150| Std.", "150 Std."]);
  });

  it("keeps the marks someone types", () => {
    expect(edit("1500.|", ".", false)).toEqual(["1500.|", "1500."]);
    expect(edit("1.5|", "1.5")).toEqual(["1.5|", "1,5"]);
    expect(edit("1.500|", "0", false)).toEqual(["1.500|", "1.500"]);
    expect(edit("1.5|", null)).toEqual(["1.5|", "1,5"]);
  });

  it("does not take a mark that leaves no number", () => {
    expect(edit("1.5.|", ".", false)).toBeNull();
    expect(edit("01.02.2026|", "01.02.2026", false)).toBeNull();
    expect(edit("1.5.0|", null)).toBeNull();
  });

  it("lets a digit go from among typed marks", () => {
    expect(edit("1.50|.000", "", false)).toEqual(["150|000", "150000"]);
  });
});
