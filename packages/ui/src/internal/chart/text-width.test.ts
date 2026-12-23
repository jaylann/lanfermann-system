import { describe, expect, it } from "vitest";

import { textLines, textWidth } from "./text-width";

describe("the estimate of a text's width", () => {
  it("grows with the text and with its size, and leaves a narrow sign less room", () => {
    expect(textWidth("")).toBe(0);
    expect(textWidth("4.020 €")).toBeGreaterThan(textWidth("148 €"));
    expect(textWidth("148 €", 24)).toBeCloseTo(2 * textWidth("148 €", 12));
    expect(textWidth("....")).toBeLessThan(textWidth("4444"));
  });

  it("breaks between words where a line is full", () => {
    const words = "fehlen mindestens, auch mit allen Schritten";
    expect(textLines(words, 1000, 14)).toBe(1);
    expect(textLines(words, 249, 14)).toBe(2);
    expect(textLines(words, 120, 14)).toBe(3);
    expect(textLines("Donaudampfschifffahrt", 10)).toBe(1);
  });
});
