import { describe, expect, it } from "vitest";

import { stackReading } from "./stack";

type Day = Record<"claude" | "cloudfront" | "s3" | "gemini", number>;
const services = ["claude", "cloudfront", "s3", "gemini"] as const;
const read = (day: Day) => stackReading(services, (service) => day[service]);

describe("the readout of a stack", () => {
  it("leaves out the parts at nought and keeps the sum", () => {
    expect(read({ claude: 0, cloudfront: 0, s3: 0, gemini: 5.91 })).toEqual({
      parts: ["gemini"],
      total: 5.91,
    });
  });

  it("names the parts that hold something in the order of the stack", () => {
    expect(read({ claude: 2.18, cloudfront: 0, s3: 0.03, gemini: 6.02 }).parts).toEqual([
      "claude",
      "s3",
      "gemini",
    ]);
  });

  it("is the sum alone where every part is nought", () => {
    expect(read({ claude: 0, cloudfront: 0, s3: 0, gemini: 0 })).toEqual({ parts: [], total: 0 });
  });

  it("names every part where none is nought", () => {
    const reading = read({ claude: 1, cloudfront: 2, s3: 3, gemini: 4 });
    expect(reading.parts).toEqual([...services]);
    expect(reading.total).toBe(10);
  });

  it("takes a negative nought for nought", () => {
    expect(read({ claude: -0, cloudfront: 0, s3: 0, gemini: 1 }).parts).toEqual(["gemini"]);
  });

  it("keeps a part that only its format would round to nought, and a part below it", () => {
    const reading = read({ claude: 0.004, cloudfront: -1.5, s3: 0, gemini: 0 });
    expect(reading.parts).toEqual(["claude", "cloudfront"]);
    expect(reading.total).toBeCloseTo(-1.496);
  });

  it("reads a stack of no parts as a sum of nought", () => {
    expect(stackReading([], () => 1)).toEqual({ parts: [], total: 0 });
  });
});
