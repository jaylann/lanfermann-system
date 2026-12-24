import { describe, expect, it } from "vitest";

import { headWidths, leastNames, type SourceColumn } from "./heads";

const column = (head: string, more: Partial<SourceColumn> = {}): SourceColumn => ({
  head,
  figures: ["5 Std."],
  verdicts: [],
  missing: [],
  ...more,
});

/** The lengths in a piece of CSS, in their order. */
const lengths = (css: unknown, unit: "rem" | "em") =>
  [...String(css).matchAll(/([\d.]+)(r?em)\b/g)]
    .filter(([, , found]) => found === unit)
    .map(([, size]) => Number(size));

describe("the heads of a WithinLimits", () => {
  const [other] = headWidths([column("Durchschnitt im Vorjahr"), column("Nachher")]);

  it("break into two lines as wide as those need", () => {
    const [broken, whole] = lengths(other.maxWidth, "rem");
    // „Durchschnitt“ after its ring, against all of it; in px.
    expect(broken! * 16).toBeCloseTo(91, -1);
    expect(whole! * 16).toBeCloseTo(150, -1);
  });

  it("take one line where a single word leaves them no other", () => {
    const [style] = headWidths([column("Vorjahresdurchschnitt"), column("Nachher")]);
    const [broken, whole] = lengths(style.maxWidth, "rem");
    expect(broken).toBe(whole);
  });

  it("count on what stands in the column beside them, not on its head alone", () => {
    const room = (more: Partial<SourceColumn>) =>
      (headWidths([column("Geplant"), column("Nachher", more)])[0] as Record<string, string>)[
        "--room"
      ];
    const plain = room({});
    expect(room({ figures: ["5 €", "2.400.000 €"] })).not.toBe(plain);
    expect(room({ verdicts: ["schlecht", "viel zu hoch"] })).not.toBe(plain);
    expect(room({ missing: ["zu wenige Messungen"] })).not.toBe(plain);
    // A reason has its mark before it, as a verdict has, and breaks at a width of its own.
    const reasoned = room({ reasons: ["anders gemessen"] });
    expect(reasoned).toMatch(/min\(var\(--reason\), \d\.\d+rem\)/);
    expect(plain).not.toContain("--reason");
    // The widest of each kind is what counts.
    expect(room({ figures: ["8 Std.", "5 Std."] })).toBe(plain);
  });
});

describe("the names under them", () => {
  it("keep 7.5rem, or their longest word, or as little as they need", () => {
    const least = (...names: string[]) => {
      const [all, longest] = lengths(leastNames(names, []), "em");
      return [all! * 15, longest! * 15];
    };
    expect(leastNames(["Nut"], [])).toMatch(/^min\([\d.]+em, max\(7\.5rem, [\d.]+em\)\)$/);
    expect(least("Nut", "Welle")[0]).toBeLessThan(50);
    const [all, longest] = least("Durchschnittliche Wartezeit");
    expect(all).toBeGreaterThan(180);
    expect(longest).toBeCloseTo(123, -1);
  });

  it("count the limit that stands under them in a compact row", () => {
    expect(leastNames(["Nut"], ["gut 3,9 bis 4,1 mm"])).toMatch(
      /^max\(min\(.+\), min\(7\.5rem, 6\.\d+rem\)\)$/,
    );
  });
});
