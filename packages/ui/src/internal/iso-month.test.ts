import { describe, expect, it } from "vitest";

import { de, en } from "@/locale/messages";

import { limitWords } from "./iso-date";
import {
  exampleMonth,
  exampleMonthRange,
  formatMonth,
  formatMonthRange,
  fromMonthNumber,
  monthNames,
  monthNumber,
  monthOf,
  monthOutside,
  monthsAsDays,
  monthsOf,
  outsideMonths,
  parseMonth,
  parseMonthRange,
  wholeMonths,
} from "./iso-month";

const TODAY = new Date(2026, 10, 14);
const nov = { year: 2026, month: 10 };

describe("months as days", () => {
  it("spans the first day of the first month to the last day of the last", () => {
    expect(monthsAsDays({ year: 2026, month: 8 }, nov)).toEqual({
      from: "2026-09-01",
      to: "2026-11-30",
    });
    expect(monthsAsDays(nov, { year: 2027, month: 1 })).toEqual({
      from: "2026-11-01",
      to: "2027-02-28",
    });
    // A leap year's February, and the ends the wrong way round.
    expect(monthsAsDays({ year: 2028, month: 1 }, { year: 2028, month: 0 })).toEqual({
      from: "2028-01-01",
      to: "2028-02-29",
    });
  });

  it("finds the months a range of days touches, times or not", () => {
    expect(monthsOf({ from: "2026-11-14", to: "2027-01-04T17:00" })).toEqual({
      from: nov,
      to: { year: 2027, month: 0 },
    });
    expect(monthsOf({ from: "", to: "" })).toBeUndefined();
  });

  it("counts months on through the years", () => {
    expect(monthNumber({ year: 2027, month: 0 }) - monthNumber({ year: 2026, month: 11 })).toBe(1);
    expect(fromMonthNumber(monthNumber(nov))).toEqual(nov);
    expect(fromMonthNumber(monthNumber(nov) + 3)).toEqual({ year: 2027, month: 1 });
  });
});

describe("months within limits", () => {
  it("leaves out only the months wholly outside, not the ones the limits cut", () => {
    expect(monthOutside({ year: 2026, month: 7 }, "2026-09-15")).toBe(true);
    expect(monthOutside({ year: 2026, month: 8 }, "2026-09-15")).toBe(false);
    expect(monthOutside({ year: 2026, month: 11 }, undefined, "2026-12-14")).toBe(false);
    expect(monthOutside({ year: 2027, month: 0 }, undefined, "2026-12-14")).toBe(true);
    expect(monthOutside(nov)).toBe(false);
  });

  it("says why in months, in the field's language", () => {
    const german = limitWords(undefined, de.dateRangeField.monthLimits);
    const english = limitWords(undefined, en.dateRangeField.monthLimits);
    const jan = { year: 2027, month: 0 };
    expect(outsideMonths(jan, "2026-09-15", "2026-12-14", german, "de")).toBe(
      "Wähle einen Monat zwischen Sept. 2026 und Dez. 2026.",
    );
    expect(outsideMonths(jan, undefined, "2026-12-14", english, "en")).toBe(
      "Choose a month up to Dec 2026.",
    );
    expect(outsideMonths({ year: 2026, month: 0 }, "2026-09-15", undefined, german, "de")).toBe(
      "Wähle einen Monat ab Sept. 2026.",
    );
    expect(outsideMonths(nov, "2026-09-15", "2026-12-14", german, "de")).toBeUndefined();
  });
});

describe("months written", () => {
  it("as the language writes them beside a year", () => {
    expect(monthNames("de")).toEqual([
      "Jan.",
      "Feb.",
      "März",
      "Apr.",
      "Mai",
      "Juni",
      "Juli",
      "Aug.",
      "Sept.",
      "Okt.",
      "Nov.",
      "Dez.",
    ]);
    expect(monthNames("en")[8]).toBe("Sep");
    expect(formatMonth(nov, "de")).toBe("Nov. 2026");
    expect(formatMonth(nov, "en")).toBe("Nov 2026");
  });

  it("one month once, a range in one year with its year once, across years both", () => {
    expect(formatMonthRange({ from: "2026-11-01", to: "2026-11-30" }, "de")).toBe("Nov. 2026");
    expect(formatMonthRange({ from: "2026-09-01", to: "2026-11-30" }, "de")).toBe(
      "Sept. – Nov. 2026",
    );
    expect(formatMonthRange({ from: "2026-11-01", to: "2027-01-31" }, "de")).toBe(
      "Nov. 2026 – Jan. 2027",
    );
    expect(formatMonthRange({ from: "2026-09-01", to: "2026-11-30" }, "en")).toBe("Sep – Nov 2026");
    expect(formatMonthRange({ from: "2026-12-01", to: "2027-02-28" }, "en")).toBe(
      "Dec 2026 – Feb 2027",
    );
    // Given the wrong way round, both years, so it is not read as starting a year earlier.
    expect(formatMonthRange({ from: "2026-11-01", to: "2026-09-30" }, "de")).toBe(
      "Nov. 2026 – Sept. 2026",
    );
    expect(formatMonthRange({ from: "", to: "" }, "de")).toBe("");
  });

  it.each([
    ["de", "2026-09-01", "2026-11-30"],
    ["de", "2026-11-01", "2027-01-31"],
    ["en", "2026-09-01", "2026-11-30"],
    ["en", "2026-11-01", "2027-01-31"],
  ] as const)("reads back the months it writes (%s, %s to %s)", (locale, from, to) => {
    expect(parseMonthRange(formatMonthRange({ from, to }, locale), locale, TODAY)).toEqual({
      from: monthOf(from),
      to: monthOf(to),
    });
  });

  it("gives examples the field reads back", () => {
    for (const locale of ["de", "en"] as const) {
      expect(parseMonth(exampleMonth(locale), locale, TODAY)).toEqual(nov);
      expect(parseMonthRange(exampleMonthRange(locale), locale, TODAY)).toEqual({
        from: { year: 2026, month: 8 },
        to: nov,
      });
    }
  });

  it("reads back every month it writes", () => {
    for (const locale of ["de", "en"] as const) {
      for (let month = 0; month < 12; month++) {
        const written = formatMonth({ year: 2027, month }, locale);
        expect(parseMonth(written, locale, TODAY), written).toEqual({ year: 2027, month });
      }
    }
  });
});

describe("months typed", () => {
  it.each([
    ["Nov. 2026", nov],
    ["November 2026", nov],
    ["nov 26", nov],
    ["NOV", nov],
    ["11.2026", nov],
    ["11/26", nov],
    ["2026-11", nov],
    ["März 2027", { year: 2027, month: 2 }],
    ["marz 27", { year: 2027, month: 2 }],
    ["Mär", { year: 2026, month: 2 }],
    ["Sept. 2026", { year: 2026, month: 8 }],
    ["sep 2026", { year: 2026, month: 8 }],
    ["Juni", { year: 2026, month: 5 }],
  ])("reads %s in German", (text, month) => {
    expect(parseMonth(text, "de", TODAY)).toEqual(month);
  });

  it.each([
    ["Nov 2026", nov],
    ["November 26", nov],
    ["Sept 2026", { year: 2026, month: 8 }],
    ["11/2026", nov],
  ])("reads %s in English", (text, month) => {
    expect(parseMonth(text, "en", TODAY)).toEqual(month);
  });

  it.each([
    "13.2026",
    "2026-13",
    "11.0026",
    "0026-11",
    "Movember",
    "14.11.2026",
    "",
    "Nov. 2026 Dez.",
  ])("does not read %s", (text) => {
    expect(parseMonth(text, "de", TODAY)).toBeUndefined();
  });

  it("does not read the other language's names", () => {
    expect(parseMonth("Mai 2026", "en", TODAY)).toBeUndefined();
    expect(parseMonth("May 2026", "de", TODAY)).toBeUndefined();
  });
});

describe("ranges of months typed", () => {
  const range = (text: string, locale: "de" | "en" = "de") => parseMonthRange(text, locale, TODAY);

  it("reads one month as a range of itself", () => {
    expect(range("Nov. 2026")).toEqual({ from: nov, to: nov });
  });

  it("reads a dash, a hyphen and bis, the start taking the end's year", () => {
    const fall = { from: { year: 2026, month: 8 }, to: nov };
    expect(range("Sept. – Nov. 2026")).toEqual(fall);
    expect(range("Sept.-Nov. 2026")).toEqual(fall);
    expect(range("September bis November 2026")).toEqual(fall);
    expect(range("9.2026 – 11.2026")).toEqual(fall);
    expect(range("2026-09 - 2026-11")).toEqual(fall);
    expect(range("Sep to Nov 2026", "en")).toEqual(fall);
  });

  it("takes the year before for a start without a year that would come after the end", () => {
    expect(range("Nov. – Feb. 2027")).toEqual({ from: nov, to: { year: 2027, month: 1 } });
  });

  it("gives an end without a year the start's, or the year after", () => {
    expect(range("Nov. 2026 – Feb.")).toEqual({ from: nov, to: { year: 2027, month: 1 } });
    expect(range("Feb. 2027 – Nov.")).toEqual({
      from: { year: 2027, month: 1 },
      to: { year: 2027, month: 10 },
    });
  });

  it("puts ends with years in order", () => {
    expect(range("Jan. 2027 – Nov. 2026")).toEqual({ from: nov, to: { year: 2027, month: 0 } });
  });

  it("does not read what is no range of months", () => {
    expect(range("14.11. – 30.11.2026")).toBeUndefined();
    expect(range("nächste Woche")).toBeUndefined();
    expect(range("Nov. –")).toBeUndefined();
  });
});

describe("whole months", () => {
  it("widens a range of days to the months it touches", () => {
    expect(wholeMonths({ from: "2026-12-01", to: "2026-12-14" })).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
    });
    expect(wholeMonths({ from: "2026-11-14T09:00", to: "2027-01-04" })).toEqual({
      from: "2026-11-01",
      to: "2027-01-31",
    });
    expect(wholeMonths({ from: "", to: "" })).toEqual({ from: "", to: "" });
  });
});
