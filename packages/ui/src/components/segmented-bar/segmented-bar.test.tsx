import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { orderedPaint } from "@/internal/chart/ordered-scale";
import { LocaleProvider } from "@/locale/locale";

import { SegmentedBar } from "./segmented-bar";

describe("the parts of a segmented bar", () => {
  it("keep their shares beside a part whose value is no number", () => {
    const html = renderToStaticMarkup(
      <SegmentedBar
        label="Rechnungen nach Stand"
        data={[
          { name: "Bezahlt", value: 75 },
          { name: "Unbekannt", value: Number.NaN },
          { name: "Offen", value: 25 },
        ]}
      />,
    );
    // One `NaN` made the sum `NaN`, every share nothing and the bar empty.
    expect(html).toContain("Bezahlt 75 %");
    expect(html).toContain("Offen 25 %");
    expect(html.match(/clip-path:inset/g)).toHaveLength(2);
    expect(html).not.toContain("NaN%");
  });

  it("draw nothing, and divide by nothing, where the whole is zero", () => {
    const html = renderToStaticMarkup(
      <SegmentedBar label="Rechnungen nach Stand" data={[{ name: "Offen", value: 0 }]} />,
    );
    expect(html).not.toContain("clip-path");
    expect(html).toContain("Offen 0 %");
  });
});

describe("an ordered bar", () => {
  const due = [
    { name: "Diese Woche", value: 5, color: 3 as const },
    { name: "Diesen Monat", value: 0 },
    { name: "Später", value: 3 },
  ];
  const draw = (scale?: "series" | "ordered") =>
    renderToStaticMarkup(<SegmentedBar label="Fristen" size="tall" scale={scale} data={due} />);
  const fills = (html: string) =>
    [...html.matchAll(/background-color:([^;"]+)/g)].map(([, fill]) => fill);

  it("wears the steps by place, whatever colour a part names, and a part of nought keeps its own", () => {
    const [first, second, third] = [1, 2, 3].map((step) => orderedPaint(step, 3));
    // The parts that are drawn, then the legend, which names all of them.
    expect(fills(draw("ordered"))).toEqual(
      [first, third, first, second, third].map((paint) => paint!.fill),
    );
    expect(draw("ordered")).toContain(`;color:${third!.on}`);
    expect(draw("ordered")).not.toContain("var(--lf-series-3)");
  });

  it("is asked for: the series colours stay what a bar wears without it", () => {
    expect(draw()).toBe(draw("series"));
    expect(fills(draw())).toEqual([3, 3, 3, 2, 3].map((color) => `var(--lf-series-${color})`));
    expect(draw()).not.toContain("color-mix");
  });

  it("says the same as any other", () => {
    const name = (html: string) => /aria-label="([^"]*)"/.exec(html)?.[1];
    expect(name(draw("ordered"))).toBe(name(draw()));
  });
});

describe("the spoken name of a segmented bar", () => {
  /** The name of the bar as it is said, its no-break spaces as plain ones. */
  const said = (values: readonly (readonly [name: string, value: number])[], locale?: "en") => {
    const bar = (
      <SegmentedBar label="Akten" data={values.map(([name, value]) => ({ name, value }))} />
    );
    const html = renderToStaticMarkup(
      locale ? <LocaleProvider locale={locale}>{bar}</LocaleProvider> : bar,
    );
    return /role="img" aria-label="([^"]*)"/.exec(html)?.[1]?.replace(/[\u00a0\u202f]/g, " ");
  };

  it("says that a part is under one percent, and not that it is none", () => {
    expect(
      said([
        ["Erledigt", 420],
        ["Strittig", 1],
      ]),
    ).toBe("Akten: Erledigt 100 % (420), Strittig unter 1 % (1)");
    expect(
      said(
        [
          ["Done", 420],
          ["Disputed", 1],
        ],
        "en",
      ),
    ).toBe("Akten: Done 100% (420), Disputed under 1% (1)");
  });

  it("keeps 0 % for a part there is nothing of", () => {
    expect(
      said([
        ["Erledigt", 420],
        ["Strittig", 0],
        ["Unklar", -3],
      ]),
    ).toBe("Akten: Erledigt 100 % (420), Strittig 0 % (0), Unklar 0 % (-3)");
  });

  it("says 1 % from the half percent on that rounds to it", () => {
    expect(
      said([
        ["Erledigt", 995],
        ["Strittig", 5],
      ]),
    ).toContain("Strittig 1 % (5)");
    expect(
      said([
        ["Erledigt", 996],
        ["Strittig", 4],
      ]),
    ).toContain("Strittig unter 1 % (4)");
  });

  it("takes what adding floats leaves of a 0 for a 0", () => {
    expect(
      said([
        ["Bezahlt", 100],
        ["Offen", 0.1 + 0.2 - 0.3],
      ]),
    ).toContain("Offen 0 % (0)");
  });
});
