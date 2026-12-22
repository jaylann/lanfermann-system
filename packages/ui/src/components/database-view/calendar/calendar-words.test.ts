import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The words of the calendar where another ICU writes them: Node puts thin spaces (U+2009) around
 * the dash of a range, Chromium plain ones, and React then found two texts (#531).
 */
const spaces = { thin: "\u2009", plain: " ", "narrow no-break": "\u202f" };
const week = (number: number) => `W${number}`;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe.each(Object.entries(spaces))("with %s spaces from ICU", (_name, space) => {
  /** What this runtime writes, with every space beside a dash or before „AM“ as `space`. */
  class OtherFormat extends Intl.DateTimeFormat {
    override format(date?: Date | number) {
      return super.format(date).replace(/\s(?=[AP]M\b)/g, space);
    }
    override formatRange(...ends: Parameters<Intl.DateTimeFormat["formatRange"]>) {
      return super.formatRange(...ends).replace(/\s–\s/g, `${space}–${space}`);
    }
  }

  /** The words as another ICU writes them, loaded anew so that no format is left from this one. */
  async function words() {
    vi.stubGlobal("Intl", Object.create(Intl, { DateTimeFormat: { value: OtherFormat } }));
    vi.resetModules();
    return import("./calendar-words");
  }

  it("names a week the same", async () => {
    const { periodTitle } = await words();
    expect(periodTitle("week", "2026-12-22", "en-US", week)).toBe("Dec 21 – 27, 2026 · W52");
    expect(periodTitle("week", "2026-12-22", "en-US", week, true)).toBe("Dec 21 – 27 · W52");
    expect(periodTitle("week", "2026-12-30", "en-US", week)).toBe(
      "Dec 28, 2026 – Jan 3, 2027 · W53",
    );
    expect(periodTitle("week", "2026-12-22", "de-DE", week)).toBe("21.–27. Dez. 2026 · W52");
    expect(periodTitle("week", "2026-12-30", "de-DE", week)).toBe(
      "28. Dez. 2026 – 3. Jan. 2027 · W53",
    );
  });

  it("writes a time of day the same", async () => {
    const { clockTime, hourLabel } = await words();
    expect(clockTime("09:30", "en-US")).toBe("09:30 AM");
    expect(hourLabel(9, "en-US")).toBe("9 AM");
    expect(clockTime("09:30", "de-DE")).toBe("09:30");
  });
});
