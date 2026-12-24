import { describe, expect, it } from "vitest";

import { chartFormat } from "./format";
import { stackReading } from "./stack";

type Day = Record<"claude" | "cloudfront" | "s3" | "gemini", number>;
const services = ["claude", "cloudfront", "s3", "gemini"] as const;
const dollars = chartFormat("de-DE", { style: "currency", currency: "USD" }).value;
const read = (day: Day, write = dollars) =>
  stackReading(services, (service) => day[service], write);

describe("the readout of a stack", () => {
  it("names the one part that holds something, without the sum", () => {
    expect(read({ claude: 0, cloudfront: 0, s3: 0, gemini: 5.91 })).toEqual({
      parts: ["gemini"],
      total: 5.91,
      summed: false,
    });
  });

  it("names two or more parts in the order of the stack, with the sum", () => {
    const reading = read({ claude: 2.18, cloudfront: 0, s3: 0.03, gemini: 6.02 });
    expect(reading.parts).toEqual(["claude", "s3", "gemini"]);
    expect(reading.summed).toBe(true);
    expect(reading.total).toBeCloseTo(8.23);
  });

  it("is the sum alone where every part is nought", () => {
    expect(read({ claude: 0, cloudfront: 0, s3: 0, gemini: 0 })).toEqual({
      parts: [],
      total: 0,
      summed: true,
    });
  });

  it("names every part where none is nought", () => {
    const reading = read({ claude: 1, cloudfront: 2, s3: 3, gemini: 4 });
    expect(reading.parts).toEqual([...services]);
    expect(reading.total).toBe(10);
    expect(reading.summed).toBe(true);
  });

  it("takes a negative nought for nought", () => {
    expect(read({ claude: -0, cloudfront: 0, s3: 0, gemini: 1 }).parts).toEqual(["gemini"]);
  });

  it("leaves out a part that is written as nought, above it or below", () => {
    const reading = read({ claude: 0.004, cloudfront: -0.004, s3: 0.005, gemini: 4.37 });
    // 0.005 is written „0,01 $“: it holds something, so two parts and their sum.
    expect(reading.parts).toEqual(["s3", "gemini"]);
    expect(reading.summed).toBe(true);
  });

  it("keeps the parts left out in the sum, which can be a step above the lines", () => {
    const reading = read({ claude: 0.004, cloudfront: 0.004, s3: 0, gemini: 1 });
    expect(reading.parts).toEqual(["gemini"]);
    expect(reading.summed).toBe(false);
    expect(dollars(reading.total!)).toBe(dollars(1.01));

    const none = read({ claude: 0.004, cloudfront: 0.004, s3: 0.004, gemini: 0 });
    expect(none.parts).toEqual([]);
    expect(none.summed).toBe(true);
    expect(dollars(none.total!)).toBe(dollars(0.01));
  });

  it("goes by the chart's own format, whatever its unit", () => {
    const day = { claude: 0.4, cloudfront: 0.004, s3: 0, gemini: 12 };
    const whole = chartFormat("de-DE", { maximumFractionDigits: 0 }).value;
    expect(read(day, whole).parts).toEqual(["gemini"]);
    const percent = chartFormat("de-DE", { style: "percent", maximumFractionDigits: 0 }).value;
    expect(read(day, percent).parts).toEqual(["claude", "gemini"]);
    const plain = chartFormat("de-DE").value;
    expect(read(day, plain).parts).toEqual(["claude", "cloudfront", "gemini"]);
  });

  it("keeps a part below nought", () => {
    const reading = read({ claude: -1.5, cloudfront: 0, s3: 0, gemini: 0 });
    expect(reading.parts).toEqual(["claude"]);
    expect(reading.total).toBe(-1.5);
  });

  it("names a part nobody counted, and then no sum, which nobody knows", () => {
    const amounts = { claude: 2, cloudfront: 0, s3: null, gemini: 5 };
    expect(stackReading(services, (service) => amounts[service], dollars)).toEqual({
      parts: ["claude", "s3", "gemini"],
      total: 7,
      summed: false,
    });
  });

  it("is the sum alone, without a figure, where nobody counted any part", () => {
    expect(stackReading(services, () => null, dollars)).toEqual({
      parts: [],
      total: null,
      summed: true,
    });
  });

  it("reads a stack of no parts as a sum of nought", () => {
    expect(stackReading([], () => 1, dollars)).toEqual({ parts: [], total: 0, summed: true });
  });
});
