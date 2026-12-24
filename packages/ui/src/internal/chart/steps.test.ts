import { describe, expect, it } from "vitest";

import { formatDuration } from "@/lib/format";

import { relativeChange, signedFormat, waterfallBars } from "./steps";

describe("the columns of a waterfall", () => {
  it("floats each step from the running sum and stands a total on zero", () => {
    const bars = waterfallBars([
      { name: "Einnahmen", value: 48_200 },
      { name: "Material", value: -14_800 },
      { name: "Fremdleistung", value: -6_300 },
      { name: "Ergebnis", value: 0, kind: "total" },
    ]);
    expect(bars.map((bar) => [bar.start, bar.end])).toEqual([
      [0, 48_200],
      [48_200, 33_400],
      [33_400, 27_100],
      [0, 27_100],
    ]);
    expect(bars[3]).toMatchObject({ total: true, change: 27_100, running: 27_100 });
  });

  it("keeps counting after a total in the middle", () => {
    const bars = waterfallBars([
      { name: "Monat 1", value: 5_000 },
      { name: "Bis Monat 1", value: 0, kind: "total" },
      { name: "Monat 2", value: -2_000 },
      { name: "Bis Monat 2", value: 999, kind: "total" },
    ]);
    expect(bars[2]).toMatchObject({ start: 5_000, end: 3_000 });
    // A total's own value is ignored: it shows the sum so far.
    expect(bars[3]).toMatchObject({ start: 0, end: 3_000 });
  });

  it("goes below zero for a loss", () => {
    const bars = waterfallBars([
      { name: "Einnahmen", value: 2_000 },
      { name: "Ausgaben", value: -5_000 },
      { name: "Ergebnis", value: 0, kind: "total" },
    ]);
    expect(bars[1]).toMatchObject({ start: 2_000, end: -3_000, change: -5_000 });
    expect(bars[2]).toMatchObject({ start: 0, end: -3_000 });
  });

  it("adds nothing for a value that is not a number", () => {
    const bars = waterfallBars([
      { name: "A", value: 10 },
      { name: "B", value: Number.NaN },
    ]);
    expect(bars[1]).toMatchObject({ start: 10, end: 10, change: 0 });
  });

  it("opens with a start: its own value, from zero, and the steps go on from there", () => {
    const bars = waterfallBars([
      { name: "Oktober", value: 420, kind: "start" },
      { name: "Empfehlungen", value: 65 },
      { name: "Website", value: -90 },
      { name: "November", value: 0, kind: "total" },
    ]);
    expect(bars.map((bar) => [bar.start, bar.end, bar.total])).toEqual([
      [0, 420, true],
      [420, 485, false],
      [485, 395, false],
      [0, 395, true],
    ]);
    expect(bars.map((bar) => bar.carried)).toEqual([false, true, true, true]);
  });

  it("opens below zero", () => {
    const bars = waterfallBars([
      { name: "Kontostand am 1.", value: -1_200, kind: "start" },
      { name: "Eingänge", value: 3_000 },
      { name: "Kontostand am 30.", value: 0, kind: "total" },
    ]);
    expect(bars.map((bar) => [bar.start, bar.end])).toEqual([
      [0, -1_200],
      [-1_200, 1_800],
      [0, 1_800],
    ]);
  });

  it("opens the sum anew at a second start, which nothing is carried to", () => {
    const bars = waterfallBars([
      { name: "2025", value: 100, kind: "start" },
      { name: "Neu", value: 20 },
      { name: "2026", value: 50, kind: "start" },
      { name: "Neu", value: 5 },
      { name: "Heute", value: 0, kind: "total" },
    ]);
    expect(bars[2]).toMatchObject({ start: 0, end: 50, carried: false });
    expect(bars[3]).toMatchObject({ start: 50, end: 55, carried: true });
    expect(bars[4]).toMatchObject({ end: 55, running: 55 });
  });

  it("keeps an unknown start unknown, and every sum after it up to the next start", () => {
    for (const unknown of [Number.NaN, Infinity, null as unknown as number]) {
      const bars = waterfallBars([
        { name: "Oktober", value: unknown, kind: "start" },
        { name: "Empfehlungen", value: 65 },
        { name: "November", value: 0, kind: "total" },
        { name: "Dezember", value: 80, kind: "start" },
        { name: "Website", value: -10 },
      ]);
      expect(bars.map((bar) => bar.running)).toEqual([null, null, null, 80, 70]);
      expect(bars[1]).toMatchObject({ start: null, end: null, change: 65 });
      expect(bars[2]).toMatchObject({ start: null, end: null, change: null });
    }
  });

  it("takes a start of zero for zero", () => {
    expect(waterfallBars([{ name: "Oktober", value: 0, kind: "start" }])[0]).toMatchObject({
      start: 0,
      end: 0,
      running: 0,
    });
  });

  it("is empty without steps, and a lone total stands at zero", () => {
    expect(waterfallBars([])).toEqual([]);
    expect(waterfallBars([{ name: "Summe", value: 0, kind: "total" }])[0]).toMatchObject({
      start: 0,
      end: 0,
    });
  });
});

describe("a change before and after", () => {
  it("is a share of the value before", () => {
    expect(relativeChange(95, 105)).toBeCloseTo(0.10526, 4);
    expect(relativeChange(40, 30)).toBeCloseTo(-0.25);
  });

  it("is nothing when nothing changed, also at zero", () => {
    expect(relativeChange(12, 12)).toBe(0);
    expect(relativeChange(0, 0)).toBe(0);
  });

  it("has no share from zero", () => {
    expect(relativeChange(0, 5)).toBeNull();
  });

  it("rises from a negative value towards zero", () => {
    expect(relativeChange(-10, -5)).toBeCloseTo(0.5);
  });
});

describe("a signed figure", () => {
  const euro = signedFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
  const percent = signedFormat("de-DE", { style: "percent", maximumFractionDigits: 0 });

  it("writes the sign of a gain and the typographic minus of a loss", () => {
    expect(euro(12_400)).toMatch(/^\+12\.400\s€$/u);
    expect(euro(-3_100)).toMatch(/^−3\.100\s€$/u);
    expect(percent(0.105)).toMatch(/^\+11\s%$/u);
    expect(percent(-0.08)).toMatch(/^−8\s%$/u);
  });

  it("says ±0 for what rounds to nothing", () => {
    expect(euro(0)).toMatch(/^±0\s€$/u);
    expect(percent(0.001)).toMatch(/^±0\s%$/u);
    expect(percent(-0.001)).toMatch(/^±0\s%$/u);
  });

  it("keeps a loss that an accounting format writes in brackets", () => {
    const dollar = signedFormat("en-US", {
      style: "currency",
      currency: "USD",
      currencySign: "accounting",
      maximumFractionDigits: 0,
    });
    expect(dollar(-3_100)).toBe("($3,100)");
    expect(dollar(3_100)).toBe("+$3,100");
    expect(dollar(0)).toBe("±$0");
  });
});

describe("a signed figure by a function", () => {
  const signed = signedFormat("de-DE", formatDuration);

  it("has its sign before what the function writes of its size", () => {
    expect([12, -12, 754].map((value) => signed(value).replace(/\u00a0/g, " "))).toEqual([
      "+12 s",
      "−12 s",
      "+12 min 34 s",
    ]);
  });

  it("says that what is written as nothing is neither way", () => {
    expect(signed(0)).toBe("±0\u00a0s");
    expect(signedFormat("de-DE", (amount) => `${Math.round(amount)} Tage`)(-0.2)).toBe("±0 Tage");
    // Nought in another unit, and a bound: a sign before either says more than is known.
    expect([0.0001, -0.0001].map(signed)).toEqual(["±0\u00a0s", "±0\u00a0s"]);
    const exact = signedFormat("de-DE", (amount, { locale }) =>
      formatDuration(amount, { locale, decimals: 2 }),
    );
    expect([0.001, -0.001].map(exact)).toEqual(["±0,00\u00a0s", "±0,00\u00a0s"]);
  });
});
