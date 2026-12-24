import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";

import { OutlierList } from "./outlier-list";
import { OutlierPlot, type OutlierPlotProps } from "./outlier-plot";
import { courseArgs, courses, kinds, single } from "./outlier-story-data";

const { title: label, period: _period, ...shared } = courseArgs;

const plot = (props: Partial<OutlierPlotProps> = {}, wrap = (node: ReactNode) => node) =>
  renderToStaticMarkup(wrap(<OutlierPlot {...shared} label={label} defaultOpen {...props} />));
const list = (props: Partial<OutlierPlotProps> = {}) =>
  renderToStaticMarkup(
    <OutlierList {...shared} label={label} minRows={Infinity} {...props} masked />,
  );

/** The text of some markup, its narrow spaces as plain ones. */
const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|[\u00a0\u202f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const number = (text: string) => Number(text.replace("−", "-").replace(",", "."));

const PART = courses.find(({ name }) => name === "Yoga am Morgen")!;

/**
 * How many a part was counted on, as somebody finds it who knows how far chance reaches (99 of 100):
 * the ground is as wide as `2.58 * √(p (1 - p) / n)` at the height the part stands at. All it takes is
 * one distance on the plot that is written anywhere, on its scale or as two rates of one part.
 */
function countReadFrom(html: string): number | null {
  const ground = [...html.matchAll(/points="([^"]+)"/g)][0]![1]!
    .split(" ")
    .map((point) => point.split(",").map(Number) as [number, number]);
  const mark = new RegExp(`data-mark="${PART.name}"[^>]*style="left:([\\d.]+)%;top:([\\d.]+)rem`);
  const [x, y] = mark.exec(html)!.slice(1).map(Number) as [number, number];
  const nought = Number(/bg-line[^"]*" style="left:([\d.]+)%/.exec(html)![1]);

  const text = plain(html);
  const tick = [
    ...html.matchAll(/style="left:([\d.]+)%[^"]*"><span[^>]*><\/span>([+−][\d,]+)/g),
  ][0];
  const rates = new RegExp(`${PART.name}[^%]*?([\\d,]+) % statt ([\\d,]+) %`).exec(text);
  /** So many points of the rate to a hundredth of the plot's width. */
  const scale = tick
    ? number(tick[2]!) / (Number(tick[1]) - nought)
    : rates
      ? (number(rates[1]!) - number(rates[2]!)) / (x - nought)
      : null;
  if (scale === null) return null;
  const side = ground.slice(0, ground.length / 2);
  const [edge] = side.reduce((near, one) =>
    Math.abs(one[1] - y * 16) < Math.abs(near[1] - y * 16) ? one : near,
  );
  const wide = (Math.abs(edge / 10 - nought) * Math.abs(scale)) / 100;
  // Whatever the rate is, half and half is not far off.
  return (2.58 ** 2 * 0.25) / wide ** 2;
}

/** Every figure in what is seen, said or named by an attribute that is read out. */
const figuresIn = (html: string) =>
  [
    plain(html),
    ...[...html.matchAll(/ (?:title|aria-label|aria-description|alt)="([^"]*)"/g)].map(
      ([, told]) => told!,
    ),
  ].flatMap((text) => text.match(/\d[\d.,]*/g) ?? []);
const english = (node: ReactNode) => <LocaleProvider locale="en">{node}</LocaleProvider>;

describe("a masked OutlierPlot", () => {
  it("says no amount, but its scale and its rates still give one away", () => {
    const html = plot({ masked: true });
    expect(plain(html)).not.toMatch(/1\.180|206/);
    expect(countReadFrom(html)! / PART.of).toBeCloseTo(1, 1);
  });

  it("has nothing left to measure by with `maskScale`, also not a rate", () => {
    for (const html of [
      plot({ masked: true, maskScale: true }),
      plot({ maskScale: true }, (node) => <MaskProvider masked>{node}</MaskProvider>),
      plot({ masked: true, maskScale: true, plotFrom: "@md" }),
    ]) {
      expect(countReadFrom(html)).toBeNull();
      // But for how many parts there are, which can be seen.
      expect(new Set(figuresIn(html))).toEqual(new Set(["41"]));
    }
    expect(figuresIn(list({ maskScale: true }))).toEqual([]);
    expect(figuresIn(list())).not.toEqual([]);
  });

  it("keeps the drawing, and says on which side each one is", () => {
    const [masked, whole] = [plot({ masked: true }), plot({ masked: true, maskScale: true })];
    const drawn = (html: string) => [
      /points="[^"]+"/.exec(html)![0],
      ...[...html.matchAll(/data-mark="[^"]+"[^>]*style="[^"]*"/g)].map(([mark]) => mark),
    ];
    expect(drawn(whole)).toEqual(drawn(masked));
    const said = (html: string) => plain(html).replaceAll(" ,", ",");
    expect(said(whole)).toMatch(
      /Yoga am Morgen, Unterschied in Buchungen: Ausgeblendet, Belegt: niedriger/,
    );
    expect(said(whole)).toMatch(/Töpfern, Unterschied in Buchungen: Ausgeblendet, Belegt: höher/);
    expect(said(whole)).toContain("Gitarre, Belegt: Ausgeblendet");
    expect(said(whole)).toContain("Schach, Belegt: nicht bekannt");
    expect(said(whole)).toMatch(/Imkern, Belegt: Ausgeblendet %, zu wenige Plätze/);
    expect(said(whole)).toContain("Die anderen");
    const other = said(plot({ masked: true, maskScale: true, words: {} }, english));
    expect(other).toMatch(/Yoga am Morgen.* lower.*Töpfern.* higher/);
    expect(other).toContain("The others");
  });

  it("keeps the list's column as wide as its glyphs, also while the rows that have them are folded", () => {
    const folded = renderToStaticMarkup(
      <OutlierList
        {...shared}
        label={label}
        // „nicht bekannt“ is wider than any glyphs.
        data={courses.filter(({ rate }) => rate !== null)}
        masked
        maskScale
      />,
    );
    const sizer = /<span class="invisible[^"]*">(.*?)<\/span><\/span><\/span>/.exec(folded)![1]!;
    expect(sizer).toContain('data-slot="masked-glyph"');
  });

  it("does nothing by itself", () => {
    expect(plot({ maskScale: true })).toBe(plot());
    expect(plot({ masked: true, maskScale: false })).toBe(plot({ masked: true }));
  });

  it("hides the rate of a part that stands alone, and of each of a few", () => {
    const alone = plot({ data: single, masked: true, maskScale: true });
    expect(plain(alone)).toBe(
      "Yoga am Morgen , Belegt: Ausgeblendet % Es gibt nichts anderes zum Vergleich.",
    );
    // One of them is within chance, which is no figure of its own.
    expect(figuresIn(plot({ data: kinds, masked: true, maskScale: true }))).toEqual(["1"]);
  });
});
