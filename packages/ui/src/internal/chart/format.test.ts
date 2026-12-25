import { describe, expect, it, vi } from "vitest";

import { formatDuration, formatNumber } from "@/lib/format";

import {
  axisDigits,
  axisOptions,
  chartFormat,
  type ChartFormatFunction,
  type ChartNumberFormat,
  farApart,
  writesWhole,
} from "./format";
import { valueAxis } from "./scale";
import { stackReading } from "./stack";

const euro = { style: "currency", currency: "EUR" } as const;
const dollar = { style: "currency", currency: "USD" } as const;
const percent = { style: "percent" } as const;

/** The labels of an axis as a reader sees them: the no-break spaces of a format as plain ones. */
function labels(ticks: readonly number[], locale: string, options?: ChartNumberFormat): string[] {
  const label = chartFormat(locale, options).axisFor(ticks);
  return ticks.map((tick) => label(tick).replace(/[\u00a0\u202f]/g, " "));
}

describe("the decimals of an axis", () => {
  it.each([
    ["a quarter step", [0, 0.25, 0.5, 0.75, 1], 2],
    ["a step of two and a half", [0, 2.5, 5, 7.5, 10], 1],
    ["a step of twenty-five", [0, 25, 50, 75, 100], 0],
    ["a step of a tenth", [0, 0.1, 0.2, 0.3], 1],
    ["a step of 0.025", [0, 0.025, 0.05, 0.075, 0.1], 3],
    ["quarters of a million, compact", [0, 250_000, 500_000, 750_000, 1_000_000, 1_250_000], 2],
    ["halves of a million, compact", [0, 500_000, 1_000_000, 1_500_000], 1],
    ["whole thousands", [0, 5000, 10_000, 15_000], 0],
    ["no line at all", [], 0],
  ])("%s", (_name, ticks, digits) => {
    expect(axisDigits(ticks)).toBe(digits);
  });

  it("counts the written label, so a share counts in percent", () => {
    expect(axisDigits([0, 0.25, 0.5, 0.75, 1], "de-DE", percent)).toBe(0);
    expect(axisDigits([0, 0.025, 0.05, 0.075, 0.1], "de-DE", percent)).toBe(1);
    expect(axisDigits([0, 0.0025, 0.005, 0.0075, 0.01], "de-DE", percent)).toBe(2);
  });

  it("counts the compact unit of the locale", () => {
    // English shortens thousands („2.5K“), German does not („2.500“).
    expect(axisDigits([0, 2500, 5000], "en-US")).toBe(1);
    expect(axisDigits([0, 2500, 5000], "de-DE")).toBe(0);
  });

  it("is not misled by float noise", () => {
    expect(axisDigits([0, 0.1, 0.2, 0.1 + 0.2])).toBe(1);
    expect(axisDigits([0.30000000000000004, 0.7999999999999999])).toBe(1);
  });

  it("skips what is not a number", () => {
    expect(axisDigits([0, Number.NaN, 0.5, Infinity])).toBe(1);
  });

  it("is not raised by the caller's own decimals", () => {
    expect(axisDigits([0, 25, 50], "de-DE", { ...euro, minimumFractionDigits: 2 })).toBe(0);
  });
});

describe("the options of an axis", () => {
  it("stay compact and grouped, with the decimals of its lines", () => {
    expect(axisOptions(euro, [0, 0.25, 0.5])).toEqual({
      ...euro,
      notation: "compact",
      useGrouping: "always",
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    });
  });

  it("override the caller's decimals, which are for a value read alone", () => {
    const options = axisOptions({ ...euro, maximumFractionDigits: 0 }, [0, 0.25, 0.5]);
    expect(options.maximumFractionDigits).toBe(2);
    expect(axisOptions({ ...euro, maximumFractionDigits: 2 }, [0, 5, 10])).toMatchObject({
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    });
  });

  it("drop the caller's significant digits, which would round the lines", () => {
    const options = axisOptions(
      {
        ...dollar,
        minimumSignificantDigits: 1,
        maximumSignificantDigits: 2,
        roundingPriority: "lessPrecision",
      },
      [0, 1.25, 2.5],
    );
    expect(options).not.toHaveProperty("minimumSignificantDigits");
    expect(options).not.toHaveProperty("maximumSignificantDigits");
    expect(options).not.toHaveProperty("roundingPriority");
    expect(options.maximumFractionDigits).toBe(2);
    expect(labels([0, 1.25, 2.5], "en-US", { ...dollar, maximumSignificantDigits: 2 })).toEqual([
      "$0",
      "$1.25",
      "$2.5",
    ]);
  });
});

describe("a format in bands", () => {
  const bands = [
    { below: 0.01, options: { ...dollar, maximumSignificantDigits: 2 } },
    { options: { ...dollar, minimumFractionDigits: 2 } },
  ] as const;

  it("writes each value in the first band above its size", () => {
    const { value } = chartFormat("en-US", bands);
    expect([0.000001, 0.05, 0.3, 1.5].map(value)).toEqual(["$0.000001", "$0.05", "$0.30", "$1.50"]);
    expect(value(0.0042)).toBe("$0.0042");
    expect(value(0.01)).toBe("$0.01");
    // By its size: below zero as above it, and nought in the first band.
    expect(value(-0.0042)).toBe("-$0.0042");
    expect(value(-2)).toBe("-$2.00");
    expect(value(0)).toBe("$0");
  });

  it("writes a value past every band in the last one", () => {
    const { value } = chartFormat("de-DE", [
      { below: 1, options: { maximumFractionDigits: 2 } },
      { below: 1000, options: { maximumFractionDigits: 0 } },
    ]);
    expect(value(0.123)).toBe("0,12");
    expect(value(12.6)).toBe("13");
    expect(value(123_456.7)).toBe("123.457");
  });

  it("writes the axis in the last band's options, with the decimals its lines need", () => {
    expect(labels([0, 1, 2], "en-US", bands)).toEqual(["$0", "$1", "$2"]);
    expect(labels([0, 0.25, 0.5], "en-US", bands)).toEqual(["$0", "$0.25", "$0.5"]);
  });

  it("is one set of options when it has no band", () => {
    expect(chartFormat("en-US", []).value(1.5)).toBe(chartFormat("en-US").value(1.5));
  });

  it("names a part of a stack that its band writes as more than nought", () => {
    const { value } = chartFormat("en-US", bands);
    const reading = stackReading([0.000001, 0, 1.5], (part) => part, value);
    expect(reading.parts).toEqual([0.000001, 1.5]);
    expect(reading.summed).toBe(true);
    const plain = chartFormat("en-US", { ...dollar, minimumFractionDigits: 2 });
    expect(stackReading([0.000001, 0, 1.5], (part) => part, plain.value).parts).toEqual([1.5]);
  });

  it("counts as whole numbers only where every band writes them", () => {
    const whole = { maximumFractionDigits: 0 };
    expect(writesWhole([{ below: 10, options: whole }, { options: whole }])).toBe(true);
    expect(writesWhole(bands)).toBe(false);
    expect(writesWhole([{ options: { ...percent, maximumFractionDigits: 0 } }])).toBe(false);
  });
});

describe("the labels of an axis", () => {
  it("say quarter steps in full, in dollars and euros, German and English", () => {
    const quarters = [0, 0.25, 0.5, 0.75, 1];
    expect(labels(quarters, "de-DE", dollar)).toEqual(["0 $", "0,25 $", "0,5 $", "0,75 $", "1 $"]);
    expect(labels(quarters, "de-DE", euro)).toEqual(["0 €", "0,25 €", "0,5 €", "0,75 €", "1 €"]);
    expect(labels(quarters, "en-US", dollar)).toEqual(["$0", "$0.25", "$0.5", "$0.75", "$1"]);
    expect(labels(quarters, "en-US", euro)).toEqual(["€0", "€0.25", "€0.5", "€0.75", "€1"]);
  });

  it("say the axis `valueAxis` gives a month almost without costs", () => {
    const { ticks } = valueAxis([0, 0.83]);
    expect(labels(ticks, "de-DE", dollar)).toEqual(["0 $", "0,25 $", "0,5 $", "0,75 $", "1 $"]);
  });

  it("keep one decimal for a step of two and a half", () => {
    expect(labels([0, 2.5, 5, 7.5, 10], "de-DE")).toEqual(["0", "2,5", "5", "7,5", "10"]);
  });

  it("keep whole numbers whole, whatever the caller's decimals are", () => {
    const ticks = [0, 5000, 10_000, 15_000];
    expect(labels(ticks, "de-DE", euro)).toEqual(["0 €", "5.000 €", "10.000 €", "15.000 €"]);
    expect(labels(ticks, "de-DE", { ...euro, minimumFractionDigits: 2 })).toEqual(
      labels(ticks, "de-DE", euro),
    );
  });

  it("stay compact for millions, with the quarter of a million", () => {
    const ticks = [0, 250_000, 500_000, 750_000, 1_000_000, 1_250_000];
    expect(labels(ticks, "de-DE", euro)).toEqual([
      "0 €",
      "250.000 €",
      "500.000 €",
      "750.000 €",
      "1 Mio. €",
      "1,25 Mio. €",
    ]);
    expect(labels(ticks, "en-US")).toEqual(["0", "250K", "500K", "750K", "1M", "1.25M"]);
  });

  it("say shares in percent", () => {
    expect(labels([0, 0.25, 0.5, 0.75, 1], "de-DE", percent)).toEqual([
      "0 %",
      "25 %",
      "50 %",
      "75 %",
      "100 %",
    ]);
    expect(labels([0, 0.025, 0.05, 0.075, 0.1], "de-DE", percent)).toEqual([
      "0 %",
      "2,5 %",
      "5 %",
      "7,5 %",
      "10 %",
    ]);
  });

  it("say a range below zero, and never a minus before zero", () => {
    const { ticks } = valueAxis([-0.45, 0.5]);
    expect(ticks).toEqual([-0.5, -0.25, 0, 0.25, 0.5]);
    expect(labels(ticks, "de-DE", euro)).toEqual(["-0,5 €", "-0,25 €", "0 €", "0,25 €", "0,5 €"]);
    expect(labels([-1, -0.75, -0.5, -0.25, -0], "en-US", dollar)).toEqual([
      "-$1",
      "-$0.75",
      "-$0.5",
      "-$0.25",
      "$0",
    ]);
  });

  it("leave float noise out", () => {
    expect(labels([0, 0.1, 0.2, 0.30000000000000004], "de-DE")).toEqual(["0", "0,1", "0,2", "0,3"]);
  });

  it("are one format per set of lines, and the same one for the same lines", () => {
    const numbers = chartFormat("de-DE", dollar);
    expect(chartFormat("de-DE", { ...dollar })).toBe(numbers);
    // A coarser axis after a finer one must not inherit its decimals, nor the other way round.
    expect(numbers.axisFor([0, 0.25, 0.5])(0.25)).toMatch(/^0,25/);
    expect(numbers.axisFor([0, 25, 50])(25)).toMatch(/^25\s/);
    expect(numbers.axisFor([0, 0.25, 0.5])(0.25)).toMatch(/^0,25/);
  });

  it("leave a value read on its own as the caller wrote it", () => {
    expect(
      chartFormat("de-DE", euro)
        .value(0.25)
        .replace(/\u00a0/g, " "),
    ).toBe("0,25 €");
    expect(chartFormat("de-DE", { ...euro, maximumFractionDigits: 0 }).value(1234.5)).toMatch(
      /^1\.235/,
    );
  });
});

describe("whole numbers by their format", () => {
  it("are what a format without decimals writes", () => {
    expect(writesWhole({ maximumFractionDigits: 0 })).toBe(true);
    expect(writesWhole({ ...euro, maximumFractionDigits: 0 })).toBe(true);
  });

  it("are not asked for by a format with decimals, or by none", () => {
    expect(writesWhole(undefined)).toBe(false);
    expect(writesWhole(euro)).toBe(false);
    expect(writesWhole({ maximumFractionDigits: 1 })).toBe(false);
  });

  it("are not whole percents, which are hundredths", () => {
    expect(writesWhole({ ...percent, maximumFractionDigits: 0 })).toBe(false);
  });
});

describe("a value read back", () => {
  const read = (value: number, format?: Parameters<typeof chartFormat>[1], locale = "de-DE") =>
    chartFormat(locale, format).written(value);

  it("is the number that was written", () => {
    expect(read(127.6, { maximumFractionDigits: 0 })).toBe(128);
    expect(read(-1234.5678)).toBe(-1234.568);
    expect(read(19.999, { style: "currency", currency: "EUR" })).toBe(20);
    expect(read(1234.4, { style: "currency", currency: "JPY" }, "ja-JP")).toBe(1234);
    expect(read(0.12345, { style: "percent", maximumFractionDigits: 1 })).toBeCloseTo(0.123, 10);
    expect(read(1234.5, { maximumSignificantDigits: 2 })).toBe(1200);
    expect(read(12.34, { style: "unit", unit: "hour", maximumFractionDigits: 1 })).toBe(12.3);
  });

  it("does not depend on the language, nor on how a loss is written", () => {
    const loss = { style: "currency", currency: "USD", currencySign: "accounting" } as const;
    expect(read(-3100.004, loss, "en-US")).toBe(-3100);
    expect(read(1234.56, { maximumFractionDigits: 1 }, "ar-EG")).toBe(1234.6);
  });

  it("is the value itself where a short form is written, or none", () => {
    expect(read(1_234_567, { notation: "compact" })).toBe(1_234_567);
    expect(read(Number.NaN)).toBeNaN();
  });

  it("takes the band the value is written in", () => {
    const bands = [
      { below: 1, options: { maximumFractionDigits: 2 } },
      { options: { maximumFractionDigits: 0 } },
    ];
    expect([read(0.456, bands), read(12.4, bands)]).toEqual([0.46, 12]);
  });
});

describe("a format that is a function", () => {
  /** Two decimals for a value, and as many as it is told for a line of the axis. */
  const exact: ChartFormatFunction = (seconds, { locale, decimals = 2 }) =>
    formatDuration(seconds, { locale, decimals });
  const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");
  const lines = (ticks: readonly number[], format: ChartFormatFunction, locale = "de-DE") => {
    const label = chartFormat(locale, format).axisFor(ticks);
    return ticks.map((tick) => plain(label(tick)));
  };

  it("writes a value as it is called, in the chart's language", () => {
    const write = vi.fn(() => "so");
    expect(chartFormat("en-US", write).value(2.48)).toBe("so");
    expect(write.mock.calls).toEqual([[2.48, { locale: "en-US" }]]);
    expect(plain(chartFormat("de-DE", formatDuration).value(2.48))).toBe("2,5 s");
    expect(plain(chartFormat("en-US", formatDuration).value(754))).toBe("12 min 34 s");
    expect(plain(chartFormat("de-DE", exact).value(2.48))).toBe("2,48 s");
  });

  it("is told on an axis how many decimals the number of a line has", () => {
    expect(lines([0, 0.5, 1, 1.5], formatDuration)).toEqual(["0 s", "0,5 s", "1 s", "1,5 s"]);
    expect(lines([0, 0.25, 0.5], formatDuration, "en-US")).toEqual(["0 s", "0.25 s", "0.5 s"]);
    expect(lines([0, 2, 4], exact)).toEqual(["0 s", "2 s", "4 s"]);
    expect(lines([0, 0.1, 0.2, 0.1 + 0.2], exact)).toEqual(["0 s", "0,1 s", "0,2 s", "0,3 s"]);
    expect(lines([0, 60, 120, 180], formatDuration)).toEqual(["0 s", "1 min", "2 min", "3 min"]);
  });

  it("tells the lines of a function that counts in another unit apart", () => {
    const ms: ChartFormatFunction = (amount, options) => formatDuration(amount / 1000, options);
    expect(lines([0, 500, 1000, 1500, 2000], ms)).toEqual(["0 s", "0,5 s", "1 s", "1,5 s", "2 s"]);
    const megabytes: ChartFormatFunction = (bytes, { decimals = 1 }) =>
      `${(bytes / 1e6).toFixed(decimals)} MB`;
    expect(lines([0, 500_000, 1_000_000, 1_500_000], megabytes)).toEqual([
      "0 MB",
      "0.5 MB",
      "1 MB",
      "1.5 MB",
    ]);
    // Apart, but not where they stand: three seconds after five, and two after three.
    expect(lines([0, 2500, 5000, 7500], ms)).toEqual(["0 s", "2,5 s", "5 s", "7,5 s"]);
    expect(lines([2000, 2020, 2040], ms)).toEqual(["2 s", "2,02 s", "2,04 s"]);
    expect(lines([-1500, 0, 1500], ms)).toEqual(["-1,5 s", "0 s", "1,5 s"]);
    // With a digit in its unit as well.
    const rate: ChartFormatFunction = (ml, { decimals = 1 }) =>
      `${(ml / 1000).toFixed(decimals)} l/100 km`;
    expect(lines([0, 2500, 5000], rate)).toEqual(["0 l/100 km", "2.5 l/100 km", "5 l/100 km"]);
  });

  it("writes no decimals a smaller unit has no use for", () => {
    const minutes: ChartFormatFunction = (amount, options) => formatDuration(amount * 60, options);
    expect(lines([0, 0.5, 1], minutes)).toEqual(["0 s", "30 s", "1 min"]);
    const percent: ChartFormatFunction = (share, { decimals }) =>
      `${(share * 100).toFixed(decimals).replace(".", ",")} %`;
    expect(lines([0, 0.25, 0.5, 0.75, 1], percent)).toEqual([
      "0 %",
      "25 %",
      "50 %",
      "75 %",
      "100 %",
    ]);
  });

  it("writes lines no decimals end with one, or as many as keep them apart", () => {
    const inMinutes: ChartFormatFunction = (seconds, { decimals = 1 }) =>
      `${(seconds / 60).toFixed(decimals)} min`;
    expect(lines([0, 20, 40, 60], inMinutes)).toEqual(["0 min", "0.3 min", "0.7 min", "1 min"]);
    expect(lines([0, 1, 2, 3], inMinutes)).toEqual(["0 min", "0.02 min", "0.03 min", "0.05 min"]);
    // One that rounds as it likes writes the same whatever it is told, and is not asked without end.
    const write = vi.fn(() => "1 h");
    expect(lines([3601, 3602, 3603], write)).toEqual(["1 h", "1 h", "1 h"]);
    expect(write.mock.calls.length).toBeLessThan(30);
  });

  it("writes a line that is a value's own as that value", () => {
    const label = chartFormat("de-DE", exact).axisFor([0, 1, 12.3476], 12.3476);
    expect([0, 1, 12.3476].map((tick) => plain(label(tick)))).toEqual(["0 s", "1 s", "12,35 s"]);
  });

  it("is handed no float noise, no minus before nought and nothing that is no number", () => {
    const write = vi.fn((amount: number) => String(amount));
    const { value } = chartFormat("de-DE", write);
    expect([value(0.1 + 0.2), value(-0), value(Number.NaN)]).toEqual(["0.3", "0", "NaN"]);
    expect(write.mock.calls.map(([amount]) => amount)).toEqual([0.3, 0]);
  });

  it("does not write an amount below nought as nought", () => {
    // A span of time has none, and the function says „0 s“ for it.
    expect(formatDuration(-3)).toBe(formatDuration(0));
    expect(plain(chartFormat("de-DE", formatDuration).value(-3))).toBe("-3 s");
    expect(lines([-2, -1, 0, 1], formatDuration)).toEqual(["-2 s", "-1 s", "0 s", "1 s"]);
    // One that knows them says them itself, a size that rounds to nought too.
    const degrees: ChartFormatFunction = (celsius) => `${Math.round(celsius * 1.8 + 32)} °F`;
    expect(chartFormat("de-DE", degrees).value(-10)).toBe("14 °F");
    const whole: ChartFormatFunction = (amount) => `${Math.trunc(amount) + 0} Std.`;
    expect(chartFormat("de-DE", whole).value(-0.4)).toBe("0 Std.");
    // So little that it has no size in another unit either, or only a bound.
    expect(plain(chartFormat("de-DE", formatDuration).value(-0.0001))).toBe("0 s");
    expect(plain(chartFormat("de-DE", exact).value(-0.001))).toBe("0,00 s");
  });

  it("is not read back: a figure is worked out from the values themselves", () => {
    const { written } = chartFormat("de-DE", formatDuration);
    expect(written(2.4837)).toBe(2.4837);
    // Without what adding floats leaves, or two sums that are the same would lie apart.
    expect(written(0.1 + 0.2) - written(0.15 + 0.15)).toBe(0);
  });

  it("is one writer per function and language, and never another one's", () => {
    const own = chartFormat("de-DE", exact);
    expect(chartFormat("de-DE", exact)).toBe(own);
    expect(chartFormat("en-US", exact)).not.toBe(own);
    // Neither has a key of its own as text.
    expect(plain(chartFormat("de-DE", formatDuration).value(2.48))).toBe("2,5 s");
    expect(plain(chartFormat("de-DE", (amount) => `${amount}!`).value(2.48))).toBe("2.48!");
  });

  it("counts whole numbers where it writes no other", () => {
    expect(writesWhole((amount) => `${Math.round(amount)} Paar`)).toBe(true);
    expect(
      writesWhole((amount, { locale }) =>
        formatNumber(amount, { locale, maximumFractionDigits: 0 }),
      ),
    ).toBe(true);
    expect(writesWhole(formatDuration)).toBe(false);
    expect(writesWhole(exact)).toBe(false);
    expect(writesWhole((share) => `${Math.round(share * 100)} %`)).toBe(false);
  });

  it("is asked for that in the chart's language", () => {
    const words: Record<string, string> = { "en-US": "pairs" };
    const pairs: ChartFormatFunction = (amount, { locale }) =>
      `${Math.round(amount)} ${words[locale]!.toLowerCase()}`;
    expect(writesWhole(pairs, "en-US")).toBe(true);
  });
});

describe("how far a value is from its goal to who reads both", () => {
  const one = chartFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const euros = chartFormat("en-US", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });

  it("is nothing where both are written the same, on either side", () => {
    expect(farApart(one, 4.97, 5)).toBe(0);
    expect(farApart(one, 5.03, 5)).toBe(0);
    // Between them lies what would be written as €1.
    expect(farApart(euros, 779.6, 780.4)).toBe(0);
  });

  it("is what lies between them where that is written as something", () => {
    expect(farApart(one, 7.5, 3)).toBe(4.5);
    expect(farApart(euros, 4380, 8400)).toBe(4020);
    expect(farApart(euros, -20, 20)).toBe(40);
  });

  it("is the least there are words for where the two read apart and the rest would be nothing", () => {
    expect(one.value(farApart(one, 4.94, 4.96))).toBe("0,1");
    expect(euros.value(farApart(euros, 779.4, 779.8))).toBe("€1");
    const share = chartFormat("de-DE", { style: "percent", maximumFractionDigits: 0 });
    expect(share.value(farApart(share, 0.494, 0.496))).toBe("1\u00a0%");
    const short = chartFormat("de-DE", { notation: "compact", maximumFractionDigits: 0 });
    expect([4.4, 4.6, farApart(short, 4.4, 4.6)].map(short.value)).toEqual(["4", "5", "1"]);
  });

  it("goes by the text of a function, and never calls two that read apart the same", () => {
    const hours = chartFormat("de-DE", (minutes) => `${Math.floor(minutes / 60)} h`);
    expect(farApart(hours, 100, 70)).toBe(0);
    expect(hours.value(farApart(hours, 125, 115))).toBe("1 h");
    expect(farApart(hours, 300, 70)).toBe(230);
    // It has no words for any amount.
    const words = chartFormat("de-DE", (amount) => (amount === 5 ? "da" : "0"));
    expect(farApart(words, 4, 5)).toBe(1);
  });

  it("is nothing where only the adding of floats lies between them, also at an edge of rounding", () => {
    const whole = chartFormat("de-DE", { maximumFractionDigits: 0 });
    // „3“ and „4“, and the same amount.
    expect([3.4999999999999996, 3.5].map(whole.value)).toEqual(["3", "4"]);
    expect(farApart(whole, 3.4999999999999996, 3.5)).toBe(0);
    expect(farApart(whole, 3.4999, 3.5)).toBeGreaterThan(0);
  });

  it("is what is missing where the format writes that finer than the two", () => {
    const short = chartFormat("de-DE", {
      ...{ style: "currency", currency: "EUR" },
      notation: "compact",
    });
    const million = (amount: number) => short.value(amount);
    expect(million(1_460_000)).toBe(million(1_540_000));
    expect(farApart(short, 1_460_000, 1_540_000)).toBe(80_000);
    const rough = chartFormat("de-DE", { maximumSignificantDigits: 2 });
    expect(farApart(rough, 1_210, 1_240)).toBe(30);
    // Not where nothing would be written of that either, or no more than the least: „3“ of „3“.
    const whole = chartFormat("de-DE", { notation: "compact", maximumFractionDigits: 0 });
    expect(farApart(whole, 4.1, 4.4)).toBe(0);
    expect(farApart(whole, 2.58, 3.15)).toBe(0);
    // Of bands the one of small amounts may be finer, and is not always asked.
    const bands = chartFormat("de-DE", [
      { below: 1, options: { maximumSignificantDigits: 2 } },
      { options: { maximumFractionDigits: 0 } },
    ]);
    expect(farApart(bands, 22.9, 23.2)).toBeCloseTo(0.3);
    expect(farApart(bands, 220.6, 221.9)).toBeCloseTo(1.3);
    expect(farApart(bands, 219.6, 220.4)).toBeCloseTo(0.8);
  });

  it("never is nothing of what is no number", () => {
    for (const [a, b] of [
      [NaN, 5],
      [5, NaN],
      [NaN, NaN],
    ] as const)
      expect(farApart(one, a, b)).toBeNaN();
    expect(farApart(one, 5, Infinity)).toBe(Infinity);
  });
});
