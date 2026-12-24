import { describe, expect, it } from "vitest";

import { formatDuration } from "@/lib/format";

import { figureOf, type WithinLimitsFormat, writesOf } from "./amounts";
import { type Limits, limitsOf, standingOf } from "./limits";

const words = { above: "über", below: "unter" };
const plain = (text: string) => text.replaceAll(/[\u00a0\u202f]/g, " ");

const figure = (
  amount: number,
  limits: Limits,
  format?: WithinLimitsFormat,
  language = "de-DE",
): string => {
  const judged = limitsOf(limits)!;
  const stood = { value: amount, ...standingOf(amount, judged) };
  return plain(
    figureOf(amount, stood, judged, format, language, { ...words, ...writesOf(format, language) }),
  );
};

const seconds = {
  style: "unit",
  unit: "second",
  unitDisplay: "narrow",
  maximumFractionDigits: 1,
} as const;
const percent = { style: "percent", maximumFractionDigits: 1 } as const;
const whole = { maximumFractionDigits: 0 } as const;

describe("a figure beside its limits", () => {
  const upTo: Limits = { good: { to: 7.5 }, fair: { to: 12 } };
  const from: Limits = { good: { from: 0.94 }, fair: { from: 0.88 } };

  it("gets the decimals that tell it from the limit it is past, and only then", () => {
    expect(figure(7.504, upTo, seconds, "en-US")).toBe("7.504s");
    expect(figure(7.54, upTo, seconds, "en-US")).toBe("7.54s");
    expect(figure(7.56, upTo, seconds, "en-US")).toBe("7.6s");
    // On the limit or before it, it is rounded as it was asked for.
    expect(figure(7.5, upTo, seconds, "en-US")).toBe("7.5s");
    expect(figure(7.496, upTo, seconds, "en-US")).toBe("7.5s");
    expect(figure(3.14159, upTo, seconds, "en-US")).toBe("3.1s");
  });

  it("does so at either limit, and at one from below", () => {
    expect(figure(12.04, upTo, { maximumFractionDigits: 1 })).toBe("12,04");
    expect(figure(0.93996, from, percent)).toBe("93,996 %");
    expect(figure(0.8799, from, percent)).toBe("87,99 %");
    expect(figure(0.9, from, percent)).toBe("90 %");
    const range: Limits = { good: { from: 19, to: 23 }, fair: { from: 17, to: 26 } };
    expect(figure(18.96, range, { maximumFractionDigits: 1 })).toBe("18,96");
    expect(figure(16.98, range, { maximumFractionDigits: 1 })).toBe("16,98");
    expect(figure(-18.004, { good: { from: -18 } }, { maximumFractionDigits: 1 })).toBe("-18,004");
  });

  it("reads as the verdict it has, also where the limit is finer than the figures", () => {
    // Past 8,4 and written „8“, it would read as within.
    expect(figure(8.45, { good: { to: 8.4 } }, whole)).toBe("8,5");
    // On 7,5 and written „8“, it would read as past.
    expect(figure(7.5, upTo, whole)).toBe("7,5");
    expect(figure(7.7, upTo, whole)).toBe("8");
  });

  it("takes no float for a step past a limit", () => {
    expect(figure(0.1 + 0.2, { good: { to: 0.3 } }, whole)).toBe("0");
    expect(figure(0.1 + 0.2, { good: { to: 0.3 } }, { maximumFractionDigits: 1 })).toBe("0,3");
    expect(figure(1.1 * 3, { good: { to: 3.3 } }, percent)).toBe("330 %");
    // Rounded one way, a float would be a whole step.
    const down = { style: "percent", maximumFractionDigits: 0, roundingMode: "floor" };
    expect(figure(0.7 + 0.1, { good: { from: 0.8 } }, down as Intl.NumberFormatOptions)).toBe(
      "80 %",
    );
    const { full } = writesOf(down as Intl.NumberFormatOptions, "de-DE");
    expect(plain(full(0.7 + 0.1))).toBe("80 %");
  });

  it("counts digits where digits are what is counted, and drops the steps it was rounded in", () => {
    expect(figure(7.504, upTo, { maximumSignificantDigits: 2 })).toBe("7,504");
    expect(figure(120_400, { good: { to: 120_000 } }, { maximumSignificantDigits: 2 })).toBe(
      "120.400",
    );
    const steps = { minimumFractionDigits: 2, maximumFractionDigits: 2, roundingIncrement: 5 };
    expect(figure(7.51, upTo, steps as Intl.NumberFormatOptions)).toBe("7,51");
    expect(figure(7.61, upTo, steps as Intl.NumberFormatOptions)).toBe("7,60");
  });

  it("reads short amounts back in every language's digits", () => {
    const stock: Limits = { good: { to: 1_200_000 }, fair: { to: 1_500_000 } };
    const short = { notation: "compact" } as const;
    expect(figure(1_204_000, stock, short)).toBe("1,204 Mio.");
    expect(figure(1_100_000, stock, short)).toBe("1,1 Mio.");
    expect(figure(1_204_000, stock, short, "en-US")).toBe("1.204M");
    expect(figure(999_960, { good: { to: 999_000 } }, short, "en-US")).toBe("1M");
    // What is less than one is written as it is, and a percent in hundredths.
    const up = { ...short, maximumFractionDigits: 0, roundingMode: "ceil" };
    expect(figure(0.25, { good: { from: 0.7 } }, up as Intl.NumberFormatOptions)).toBe("0,3");
    expect(figure(0.5, from, { ...short, style: "percent" })).toBe("50 %");
    expect(figure(7.504, upTo, { maximumFractionDigits: 1 }, "ar-EG")).toBe("٧٫٥٠٤");
  });

  it("is said as a bound where three more decimals are not enough", () => {
    expect(figure(7.50001, upTo, { maximumFractionDigits: 1 })).toBe("über 7,5");
    expect(figure(0.93999999, from, percent)).toBe("unter 94 %");
    // Past the outer limit, the outer limit is the bound.
    expect(figure(12.0000001, upTo, whole)).toBe("über 12");
  });

  it("is said as a bound where a function writes it like the limit it is past", () => {
    expect(figure(7.504, upTo, formatDuration)).toBe("über 7,5 s");
    expect(figure(7.504, upTo, formatDuration, "en-GB")).toBe("über 7.5 s");
    expect(figure(7.5, upTo, formatDuration)).toBe("7,5 s");
    expect(figure(7.6, upTo, formatDuration)).toBe("7,6 s");
    expect(figure(41.8, { good: { from: 42 } }, (amount) => `${Math.round(amount)} Punkte`)).toBe(
      "unter 42 Punkte",
    );
  });

  it("is written as asked where nothing judges it", () => {
    const written = (format: WithinLimitsFormat, language: string) =>
      plain(
        figureOf(7.504, null, null, format, language, { ...words, ...writesOf(format, language) }),
      );
    expect(written(seconds, "en-US")).toBe("7.5s");
    expect(written(formatDuration, "de-DE")).toBe("7,5 s");
  });
});

describe("a limit", () => {
  const written = (format: WithinLimitsFormat | undefined, amount: number) => {
    const { full, bare, short } = writesOf(format, "de-DE");
    return [full, bare, short].map((write) => plain(write(amount)));
  };

  it("is written with its unit, without it, and short, never rounded", () => {
    const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
    expect(written(euro, 2_350_000)).toEqual(["2.350.000 €", "2.350.000", "2,35 Mio."]);
    expect(written(percent, 0.8755)).toEqual(["87,55 %", "87,55", "87,55"]);
    expect(written(undefined, 7.5)).toEqual(["7,5", "7,5", "7,5"]);
  });

  it("takes the options of its band", () => {
    const bands = [
      { below: 1, options: { minimumFractionDigits: 2 } },
      { options: { style: "unit", unit: "liter", maximumFractionDigits: 0 } },
    ] as const;
    expect(written(bands, 0.5)[0]).toBe("0,50");
    expect(written(bands, 12.5)).toEqual(["12,5 l", "12,5", "12,5"]);
    expect(figure(0.504, { good: { to: 0.5 } }, bands)).toBe("0,504");
  });

  it("is what a function says, whole, in the list's language", () => {
    expect(written(formatDuration, 5400)).toEqual(["1 h 30 min", "1 h 30 min", "1 h 30 min"]);
    expect(plain(writesOf(formatDuration, "en-GB").full(7.5))).toBe("7.5 s");
  });
});
