import { describe, expect, it } from "vitest";

import { formatDuration } from "@/lib/format";

import { durationField, readDuration } from "./duration";

describe("durationField", () => {
  it("opens as the length is written", () => {
    expect(durationField(0.94, "de-DE", false)).toBe("940 ms");
    expect(durationField(754, "de-DE", false)).toBe("12 min 34 s");
  });

  it("has every digit under a minute where the column fixes its decimals", () => {
    expect(durationField(1.234, "de-DE", true)).toBe("1,234 s");
    expect(durationField(12.34, "en-GB", true)).toBe("12.34 s");
    for (const seconds of [0, 0.0004, 0.02, 1.234, 12.34, 59.96, 754]) {
      expect(readDuration(durationField(seconds, "de-DE", true))).toBeCloseTo(seconds, 9);
    }
  });
});

describe("readDuration", () => {
  it("reads what formatDuration writes", () => {
    for (const seconds of [0.85, 3, 42, 720, 754, 3900, 187_200]) {
      expect(readDuration(formatDuration(seconds))).toBeCloseTo(seconds, 6);
    }
    expect(readDuration(formatDuration(2.4))).toBeCloseTo(2.4, 6);
    expect(readDuration(formatDuration(2.4, { locale: "en-GB" }))).toBeCloseTo(2.4, 6);
  });

  it("reads a clock and the units' short forms", () => {
    expect(readDuration("12:34")).toBe(754);
    expect(readDuration("1:02:03")).toBe(3723);
    expect(readDuration("1 Std. 5 Min.")).toBe(3900);
    expect(readDuration("90sek")).toBe(90);
    expect(readDuration("2 hr 30 m")).toBe(9000);
    expect(readDuration("1h5min")).toBe(3900);
  });

  it("counts a bare number in the property's unit", () => {
    expect(readDuration("754")).toBe(754);
    expect(readDuration("1500", 0.001)).toBeCloseTo(1.5, 6);
    expect(readDuration("2,5")).toBe(2.5);
  });

  it("gives up on what is no length of time", () => {
    expect(readDuration("")).toBeNull();
    expect(readDuration("bald")).toBeNull();
    expect(readDuration("12 Äpfel")).toBeNull();
    expect(readDuration("5 min später")).toBeNull();
    expect(readDuration("-5 s")).toBeNull();
  });
});
