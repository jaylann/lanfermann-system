import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";

import { WithinLimits, type WithinLimitsItem, type WithinLimitsProps } from "./within-limits";

const sources = ["Geplant", "Gemessen"] as const;
const time: WithinLimitsItem = {
  name: "Wartezeit",
  other: 20,
  value: 70,
  limits: { good: { to: 45 }, fair: { to: 90 } },
};

const drawn = (item: Partial<WithinLimitsItem>, props: Partial<WithinLimitsProps> = {}) =>
  renderToStaticMarkup(
    <WithinLimits aria-label="Aufzug" sources={sources} data={[{ ...time, ...item }]} {...props} />,
  );

/** What assistive tech is given: everything but what is hidden from it, tags away. */
function heard(html: string): string {
  let [text, hidden] = ["", 0];
  const open: boolean[] = [];
  for (const [part] of html.matchAll(/<[^>]+>|[^<]+/g)) {
    if (part.startsWith("</")) hidden -= open.pop() ? 1 : 0;
    else if (part.startsWith("<")) {
      if (part.endsWith("/>")) continue;
      const isHidden = part.includes('aria-hidden="true"');
      open.push(isHidden);
      hidden += isHidden ? 1 : 0;
    } else if (hidden === 0) text += part;
  }
  return text.replaceAll("\u00a0", " ");
}

const marks = (html: string) => (html.match(/translate:calc\(/g) ?? []).length;

describe("a WithinLimits", () => {
  it("says a row as one sentence: its limits, both figures and what they are", () => {
    expect(heard(drawn({}))).toBe(
      "Wartezeit, gut bis 45, schlecht über 90. Geplant: 20, gut; Gemessen: 70, mittel",
    );
  });

  it("names the end a value left where one can be too low and too high", () => {
    const limits = { good: { from: 19, to: 23 }, fair: { from: 17, to: 26 } };
    expect(heard(drawn({ limits, other: 18, value: 40 }))).toBe(
      "Wartezeit, gut 19 bis 23, zu niedrig unter 17, zu hoch über 26. " +
        "Geplant: 18, etwas zu niedrig; Gemessen: 40, viel zu hoch",
    );
  });

  it("draws a nought, and says a value nobody has without drawing it", () => {
    expect(marks(drawn({ value: 0 }))).toBe(2);
    expect(heard(drawn({ value: 0 }))).toContain("Gemessen: 0, gut");
    expect(marks(drawn({ value: null }))).toBe(1);
    expect(heard(drawn({ value: null }))).toContain("Gemessen: nicht bekannt");
    expect(marks(drawn({ value: Number.NaN, other: undefined }))).toBe(0);
    expect(heard(drawn({ value: null, missing: "zu wenige Fahrten" }))).toContain(
      "Gemessen: zu wenige Fahrten",
    );
  });

  it("judges nothing that is still being counted", () => {
    const html = drawn({ value: 95, counting: true });
    expect(heard(html)).toContain("Gemessen: 95, läuft noch");
    expect(html).not.toContain("text-danger");
    expect(html).toContain("border-dashed");
    expect(marks(html)).toBe(2);
  });

  it("draws no band and no mark in a row without limits", () => {
    for (const limits of [undefined, { good: {} }, { good: { to: Number.NaN } }]) {
      const html = drawn({ limits });
      expect(heard(html)).toBe("Wartezeit, ohne Grenzen. Geplant: 20; Gemessen: 70");
      expect(html).not.toContain('data-slot="within-limits-band"');
      expect(marks(html)).toBe(0);
    }
  });

  it("never writes a limit rounded, however its figures are written", () => {
    const limits = { good: { to: 37.5 }, fair: { to: 2_350_000 } };
    const whole = { maximumFractionDigits: 0 };
    expect(heard(drawn({ limits, value: 37.7, format: whole }))).toBe(
      "Wartezeit, gut bis 37,5, schlecht über 2.350.000. Geplant: 20, gut; Gemessen: 38, mittel",
    );
    const compact = { style: "currency", currency: "EUR", notation: "compact" } as const;
    expect(heard(drawn({ limits, format: compact }))).toContain("schlecht über 2,35 Mio. €");
    const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
    expect(heard(drawn({ format: euro }))).toContain("gut bis 45 €, schlecht über 90 €");
    const share = { good: { to: 0.1 + 0.2 } };
    expect(heard(drawn({ limits: share, format: { style: "percent" } }))).toContain(
      "gut bis 30 %.",
    );
  });

  it("writes its limits whatever its figures are rounded to", () => {
    const steps = { minimumFractionDigits: 2, maximumFractionDigits: 2, roundingIncrement: 5 };
    const format = steps as Intl.NumberFormatOptions;
    expect(heard(drawn({ value: 20.03, limits: { good: { to: 40.02 } }, format }))).toBe(
      "Wartezeit, gut bis 40,02. Geplant: 20,00, gut; Gemessen: 20,05, gut",
    );
    expect(() => drawn({ format: { minimumFractionDigits: 15 } })).not.toThrow();
  });

  it("groups the digits of a limit said short as those of a figure", () => {
    const limits = { good: { from: 4000, to: 8000 }, fair: { from: 3000, to: 9000 } };
    const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
    expect(drawn({ limits, value: 7000, format: euro })).not.toMatch(/[3489]000/);
  });

  it("has one figure and no name for it without sources", () => {
    const html = drawn({}, { sources: undefined });
    expect(heard(html)).toBe("Wartezeit, gut bis 45, schlecht über 90. 70, mittel");
    expect(marks(html)).toBe(1);
  });

  it("points past its end only for a value that lies there, and says how far", () => {
    const arrow = "M1 1.5 4.5 5 1 8.5";
    expect(drawn({ value: 135 })).not.toContain(arrow);
    expect(drawn({ value: 136 })).toContain(arrow);
  });

  it("joins two sources only where they differ and how far is drawn", () => {
    expect(drawn({})).toContain("clip-path");
    expect(drawn({ value: 20 })).not.toContain("clip-path");
    expect(drawn({ value: null })).not.toContain("clip-path");
    // Both past the same end: one arrow for the two, one each past either.
    const arrows = (html: string) => html.split("M1 1.5 4.5 5 1 8.5").length - 1;
    expect(drawn({ other: 260, value: 1900 })).not.toContain("clip-path");
    expect(arrows(drawn({ other: 260, value: 1900 }))).toBe(1);
    const limits = { good: { from: 19, to: 23 }, fair: { from: 17, to: 26 } };
    expect(arrows(drawn({ limits, other: 2, value: 60 }))).toBe(2);
  });

  it("gives neither a figure nor a limit away while it is masked", () => {
    const html = drawn({ value: 71 }, { masked: true });
    expect(html).not.toMatch(/>[^<]*(?:71|45|90|20)[^<]*</);
    expect(heard(html)).toBe(
      "Wartezeit. Geplant: Ausgeblendet, gut; Gemessen: Ausgeblendet, mittel",
    );
    const provided = renderToStaticMarkup(
      <MaskProvider masked>
        <WithinLimits data={[time]} />
      </MaskProvider>,
    );
    expect(heard(provided)).toContain("Ausgeblendet");
  });

  it("speaks the provider's language and writes its figures, and the list's own words win", () => {
    const share: Partial<WithinLimitsItem> = {
      other: null,
      value: 0.905,
      max: 1,
      limits: { good: { from: 0.94 }, fair: { from: 0.88 } },
      format: { style: "percent", maximumFractionDigits: 1 },
    };
    const english = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <WithinLimits
          sources={["Planned", "Measured"]}
          words={{ fair: "so-so" }}
          data={[{ ...time, ...share, name: "On time" }]}
        />
      </LocaleProvider>,
    );
    expect(heard(english)).toBe(
      "On time, good from 94%, poor under 88%. Planned: not known; Measured: 90.5%, so-so",
    );
  });

  it("is a link by its name where it leads somewhere, also a router's", () => {
    expect(drawn({ href: "/aufzug" })).toMatch(/<a href="\/aufzug"[^>]*>Wartezeit<\/a>/);
    expect(drawn({ render: <a href="/haus" data-router="" /> })).toMatch(
      /<a [^>]*data-router=""[^>]*>Wartezeit<\/a>/,
    );
    expect(drawn({})).not.toContain("<a ");
  });

  it("names the list and hands the rest to its box", () => {
    const html = drawn({}, { id: "aufzug", className: "w-full" });
    expect(html).toMatch(/<ul aria-label="Aufzug"/);
    expect(html).toMatch(/^<div data-slot="within-limits" class="[^"]*w-full" id="aufzug"/);
  });
});
