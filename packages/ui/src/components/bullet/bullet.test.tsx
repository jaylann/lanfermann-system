import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { Bullet } from "./bullet";

const fills = (html: string) => [...html.matchAll(/--fill:([^;"]+)/g)].map((match) => match[1]);

describe("the bar of a goal", () => {
  it("stands at the value's share of the scale", () => {
    const html = renderToStaticMarkup(
      <Bullet aria-label="Ziele" data={[{ name: "Umsatz", value: 50, target: 80, max: 100 }]} />,
    );
    expect(fills(html)).toEqual(["0.5"]);
  });

  it("is empty for a value that is no number, on the scale of the goal", () => {
    // `--fill: NaN` is no length: the fill then stood unmoved, a full bar.
    const html = renderToStaticMarkup(
      <Bullet
        aria-label="Ziele"
        data={[{ name: "Umsatz", value: Number.NaN, target: 80, bands: [40, 60] }]}
      />,
    );
    expect(fills(html)).toEqual(["0"]);
    expect(html).not.toMatch(/translate:[^;"]*NaN/);
    expect(html).not.toMatch(/clip-path:[^;"]*NaN/);
    // The goal keeps its place on a scale that ends at 100, not at the scale's end.
    expect(html).toContain("translate:-20% 0%");
  });

  it("is all of the goal where both are written the same, and no more", () => {
    const text = (value: number, target: number) =>
      renderToStaticMarkup(
        <Bullet
          aria-label="Ziele"
          data={[{ name: "Bewertung", value, target }]}
          format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
        />,
      )
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    expect(text(4.96, 5)).toBe("Bewertung 5,0 von 5,0 · 100 % vom Ziel");
    expect(text(5.04, 5)).toBe("Bewertung 5,0 von 5,0 · 100 % vom Ziel");
    expect(text(4.94, 5)).toBe("Bewertung 4,9 von 5,0 · 99 % vom Ziel");
  });

  it("has the same share in every language, also where a short form reads the same in one", () => {
    const said = (locale: "de" | "en", value: number, format: Intl.NumberFormatOptions) =>
      /(\d+)\s*% (?:vom Ziel|of target)/.exec(
        renderToStaticMarkup(
          <LocaleProvider locale={locale}>
            <Bullet
              aria-label="Ziele"
              data={[{ name: "Umsatz", value, target: 12_449 }]}
              format={format}
            />
          </LocaleProvider>,
        ).replace(/<[^>]+>/g, ""),
      )?.[1];
    // “12K of 12K” in English, „12.300 von 12.449“ in German.
    for (const [format, value, share] of [
      [{ notation: "compact" }, 12_300, "99"],
      [{ notation: "compact", maximumFractionDigits: 0 }, 11_600, "93"],
      [{ maximumSignificantDigits: 2 }, 11_600, "93"],
      [{ maximumFractionDigits: 0 }, 12_448.6, "100"],
    ] as const)
      expect([said("de", value, format), said("en", value, format)]).toEqual([share, share]);
  });

  it("does not divide by a goal of zero", () => {
    const html = renderToStaticMarkup(
      <Bullet aria-label="Ziele" data={[{ name: "Umsatz", value: 5, target: 0 }]} />,
    );
    expect(html).not.toContain("vom Ziel");
  });
});

describe("a bullet in forced colours, which paint every wash in the canvas colour", () => {
  const html = renderToStaticMarkup(
    <Bullet
      aria-label="Ziele"
      data={[{ name: "Umsatz", value: 50, target: 80, bands: [40, 60], max: 100 }]}
    />,
  );
  /** The class list of every element that carries `name`. */
  const withClass = (name: string) =>
    [...html.matchAll(/class="([^"]*)"/g)]
      .map((match) => match[1]?.split(" ") ?? [])
      .filter((classes) => classes.includes(name));

  it("draws the goal's tick in the text colour", () => {
    const ticks = withClass("forced-colors:bg-[CanvasText]");
    expect(ticks).toHaveLength(1);
    expect(ticks[0]).toContain("bg-fg");
  });

  it("keeps the track's extent as an edge", () => {
    const tracks = withClass("bg-fg/5");
    expect(tracks).toHaveLength(1);
    expect(tracks[0]).toContain("forced-colors:outline");
    expect(tracks[0]).toContain("forced-colors:-outline-offset-1");
    expect(tracks[0]).toContain("forced-colors:outline-[GrayText]");
  });

  it("ends each band in a line where its cut ends", () => {
    const bands = withClass("forced-colors:border-r");
    expect(bands).toHaveLength(2);
    for (const classes of bands) {
      expect(classes).toContain("forced-colors:right-(--band-end)");
      expect(classes).toContain("forced-colors:border-[GrayText]");
      // Important: the cut is an inline style, and it would cut the line off with the wash.
      expect(classes).toContain("forced-colors:[clip-path:none]!");
    }
    // The box ends at the distance the cut is made at: good begins at 60, poor ends at 40.
    const cut = /clip-path:inset\(0 (.+?) 0 0 round 999px\);--band-end:([^;"]+)/g;
    const ends = [...html.matchAll(cut)];
    expect(ends.map((match) => match[2])).toEqual([
      "calc(4px + 0.4 * (100% - 8px))",
      "calc(4px + 0.6 * (100% - 8px))",
    ]);
    for (const match of ends) expect(match[2]).toBe(match[1]);
  });

  it("has neither a tick nor a band to draw without a goal and bands", () => {
    const plain = renderToStaticMarkup(
      <Bullet aria-label="Ziele" data={[{ name: "Umsatz", value: 50, max: 100 }]} />,
    );
    expect(plain).not.toContain("forced-colors:bg-[CanvasText]");
    expect(plain).not.toContain("--band-end");
    expect(plain).toContain("forced-colors:outline-[GrayText]");
  });
});
