import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { formatDuration } from "@/lib/format";
import { LocaleProvider } from "@/locale/locale";

import {
  WithinLimits,
  type WithinLimitsArea,
  type WithinLimitsItem,
  type WithinLimitsProps,
} from "./within-limits";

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

  it("writes with a function what options have no word for, in its own language", () => {
    expect(
      heard(
        drawn({ limits: { good: { to: 45 }, fair: { to: 5400 } } }, { format: formatDuration }),
      ),
    ).toBe(
      "Wartezeit, gut bis 45 s, schlecht über 1 h 30 min. " +
        "Geplant: 20 s, gut; Gemessen: 1 min 10 s, mittel",
    );
    const english = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <WithinLimits data={[{ ...time, value: 7.4 }]} format={formatDuration} />
      </LocaleProvider>,
    );
    expect(heard(english)).toContain("7.4 s, good");
    // A row's own wins over the list's.
    const own = drawn({ format: (amount) => `${amount} Schritte` }, { format: formatDuration });
    expect(heard(own)).toContain("Gemessen: 70 Schritte, mittel");
  });

  it("writes no figure that belies its verdict", () => {
    const limits = { good: { to: 7.5 } };
    const tenths = { maximumFractionDigits: 1 };
    expect(heard(drawn({ limits, other: 7.49, value: 7.504, format: tenths }))).toBe(
      "Wartezeit, gut bis 7,5. Geplant: 7,5, gut; Gemessen: 7,504, schlecht",
    );
    expect(heard(drawn({ limits, other: 7.504, value: 7.2, format: formatDuration }))).toBe(
      "Wartezeit, gut bis 7,5 s. Geplant: über 7,5 s, schlecht; Gemessen: 7,2 s, gut",
    );
  });

  it("gives nothing away while a function writes it", () => {
    const write = vi.fn((amount: number) => `${amount} Schritte`);
    for (const variant of ["default", "compact"] as const) {
      const html = drawn({}, { masked: true, format: write, variant });
      expect(html).not.toMatch(/>[^<]*\d[^<]*</);
      expect(html).not.toContain("Schritte");
    }
    // It isn't even asked.
    expect(write).not.toHaveBeenCalled();
  });

  it("does not tell by its markup how long a hidden limit is", () => {
    // The words, and with them the markup, go by the room an amount has: hidden, all are as long.
    const lists = [
      [{ good: { to: 8 }, fair: { to: 16 } }, { good: { to: 8 } }],
      [{ good: { from: 4, to: 8 }, fair: { from: 2, to: 16 } }, { good: { to: 8 } }],
    ];
    const list = (limits: (typeof lists)[number], times: number, props: object) => {
      const area = ({ from, to }: WithinLimitsArea) => ({
        ...(from && { from: from * times }),
        ...(to && { to: to * times }),
      });
      return renderToStaticMarkup(
        <WithinLimits
          sources={["Vorgabe des Herstellers", "Gemessen"]}
          format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
          data={limits.map(({ good, fair }, index) => ({
            name: `Reihe ${"AB"[index]}`,
            other: 6 * times,
            value: 9 * times,
            limits: { good: area(good), fair: fair && area(fair) },
          }))}
          {...props}
        />,
      );
    };
    for (const limits of lists) {
      for (const variant of ["default", "compact"]) {
        const [short, long] = [1, 2 ** 23].map((times) => list(limits, times, { variant }));
        expect(short).not.toBe(long);
        const hidden = [1, 2 ** 23].map((times) => list(limits, times, { variant, masked: true }));
        expect(hidden[0]).toBe(hidden[1]);
      }
    }
  });

  it("says in a compact row where good is, under its name and for the eye alone", () => {
    const html = drawn({}, { variant: "compact" });
    // Heard is the same sentence as ever.
    expect(heard(html)).toBe(heard(drawn({})));
    expect(html).toMatch(/<span aria-hidden="true"[^>]*>gut\u00a0bis 45<\/span>/);
    expect(html).not.toContain("schlecht über 90</span>");
    expect(marks(html)).toBe(2);
    const none = drawn({ limits: undefined }, { variant: "compact" });
    expect(heard(none)).toBe("Wartezeit, ohne Grenzen. Geplant: 20; Gemessen: 70");
    const hidden = drawn({}, { variant: "compact", masked: true });
    expect(hidden).toMatch(/>gut\u00a0bis <span/);
    expect(hidden).not.toMatch(/>[^<]*\d[^<]*</);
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
