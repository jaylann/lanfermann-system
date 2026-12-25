import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";

import { OutlierList } from "./outlier-list";
import { OutlierPlot, type OutlierPlotProps } from "./outlier-plot";
import {
  branchArgs,
  courseArgs,
  courses,
  feeArgs,
  kinds,
  many,
  single,
} from "./outlier-story-data";
import type { OutlierPart } from "./outliers";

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

/** The ground's two sides from the top down, in hundredths of the plot's width, and the others' line. */
function drawnGround(html: string) {
  const points = /points="([^"]+)"/
    .exec(html)![1]!
    .split(" ")
    .map((point) => point.split(",").map(Number) as [number, number])
    .map(([x, y]) => [x / 10, y] as const);
  const nought = Number(/bg-line[^"]*" style="left:([\d.]+)%/.exec(html)![1]);
  const half = points.length / 2;
  return { nought, lows: points.slice(0, half), highs: points.slice(half).reverse() };
}

/** Where a part's mark stands: across in hundredths of the plot's width, down in px. */
function placeOf(html: string, name: string): [x: number, y: number] {
  const mark = new RegExp(`data-mark="${name}"[^>]*style="left:([\\d.]+)%;top:([\\d.]+)rem`);
  const [x, y] = mark.exec(html)!.slice(1).map(Number) as [number, number];
  return [x, y * 16];
}

/** Where a side of the ground is at a height. */
const edgeAt = (side: readonly (readonly [x: number, y: number])[], y: number) =>
  side.reduce((near, one) => (Math.abs(one[1] - y) < Math.abs(near[1] - y) ? one : near))[0];

/**
 * How many a part was counted on, as somebody finds it who knows how far chance reaches (99 of 100):
 * the ground is as wide as `2.58 * √(p (1 - p) / n)` at the height the part stands at. All it takes is
 * one distance on the plot that is written anywhere, on its scale or as two rates of one part.
 */
function countReadFrom(html: string): number | null {
  const { nought, lows } = drawnGround(html);
  const [x, y] = placeOf(html, PART.name);
  const tick = [
    ...html.matchAll(/style="left:([\d.]+)%[^"]*"><span[^>]*><\/span>([+−][\d,]+)/g),
  ][0];
  const rates = new RegExp(`${PART.name}[^%]*?([\\d,]+) % statt ([\\d,]+) %`).exec(plain(html));
  /** So many points of the rate to a hundredth of the plot's width. */
  const scale = tick
    ? number(tick[2]!) / (Number(tick[1]) - nought)
    : rates
      ? (number(rates[1]!) - number(rates[2]!)) / (x - nought)
      : null;
  if (scale === null) return null;
  const wide = (Math.abs(edgeAt(lows, y) - nought) * Math.abs(scale)) / 100;
  // Whatever the rate is, half and half is not far off.
  return (2.58 ** 2 * 0.25) / wide ** 2;
}

/**
 * How many cases a part had, and how many of them too many, as somebody finds it with a ruler who
 * knows that a ground of chance can only stop at a rate of nought: from there to the others' line is
 * their rate, and `(2.58 * that / the ground's width)²` cases are expected of a rare kind.
 */
function casesReadFrom(html: string, name: string) {
  const { nought, lows, highs } = drawnGround(html);
  const stop = lows.find(([x, y], at) => at > 0 && x === lows[at - 1]![0] && y > lows[at - 1]![1]);
  if (!stop) return null;
  const [x, y] = placeOf(html, name);
  const others = nought - stop[0];
  const expected = ((2.58 * others) / (edgeAt(highs, y) - nought)) ** 2;
  const more = (expected * (x - nought)) / others;
  return { cases: expected + more, more };
}

/** What stands under the plot's lower edge: each word, and where, in hundredths of its width. */
const scaleOf = (html: string) =>
  [
    ...html.matchAll(
      /style="left:(?:calc\()?([\d.]+)%[^"]*"><span class="mx-auto[^>]*><\/span>([^<]+)</g,
    ),
  ].map(([, at, word]) => ({ at: Number(at), word: word! }));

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

  describe("whose counts may be seen (`maskCount={false}`)", () => {
    const { title: _title, ...fees } = feeArgs;
    const open = { ...fees, masked: true, maskCount: false };
    const provided = (node: ReactNode) => <MaskProvider masked>{node}</MaskProvider>;

    it("writes them at both ends, and what the parts are worth nowhere", () => {
      for (const html of [plot(open), plot({ ...fees, maskCount: false }, provided)]) {
        expect(plain(html)).toContain("viele Plätze, bis 1.180");
        expect(plain(html)).toContain("wenige Plätze, ab 71");
        expect(plain(html)).toContain("Unterschied in Einnahmen: Ausgeblendet €");
        for (const { worth } of feeArgs.data)
          expect(plain(html)).not.toContain(Math.abs(worth!).toLocaleString("de-DE") + " €");
      }
      const other = plain(plot(open, (node) => english(node)));
      expect(other).toMatch(/up to 1,180.*from 71/);
    });

    it("says nothing else than a figure whose counts are hidden", () => {
      const [shown, hidden] = [plot(open), plot({ ...open, maskCount: undefined })];
      expect(plain(hidden)).not.toMatch(/1\.180|ab 71/);
      // Which glyphs stand somewhere follows from the place, and so the rest is compared as it is said.
      const ends = /(viele Plätze, bis|wenige Plätze, ab) (Ausgeblendet|[\d.]+)/g;
      expect(plain(shown).replace(ends, "$1")).toBe(plain(hidden).replace(ends, "$1"));
    });

    it("changes nothing in a list, which writes none, and nothing that is not masked", () => {
      expect(list({ ...open, maskCount: false })).toBe(list(open));
      expect(list(open)).toBe(list({ ...fees }));
      expect(plot({ ...fees, maskCount: false })).toBe(plot(fees));
      expect(plot({ ...fees, maskCount: false, masked: false }, provided)).toBe(plot(fees));
      expect(plot({ ...open, maskCount: true })).toBe(plot({ ...fees, masked: true }));
    });

    it("hides the rates and the scale all the same with `maskScale`, but a ruler finds them again", () => {
      const html = plot({ ...open, maskScale: true });
      expect(new Set(figuresIn(html))).toEqual(new Set(["1.180", "71", "41"]));
      expect(scaleOf(html).map(({ word }) => word)).toHaveLength(3);
      // As the doc says: how many it was says how wide the ground is, for a rate about half and half.
      const { nought, lows } = drawnGround(html);
      const [x, y] = placeOf(html, PART.name);
      const reach = 2.58 * Math.sqrt(0.25 / PART.of);
      const found = ((x - nought) * reach) / (nought - edgeAt(lows, y));
      expect(found / (PART.rate! - PART.others!)).toBeCloseTo(1, 1);
    });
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

  it("has no mark of a scale with `maskScale`, only the two sides beside the middle", () => {
    for (const shown of [{}, { data: many }, branchArgs, { data: kinds }]) {
      const hidden = plot({ ...shown, masked: true, maskScale: true });
      const { nought } = drawnGround(hidden);
      const words = scaleOf(hidden);
      expect(words.map(({ word }) => word).sort()).toEqual(["Die anderen", "höher", "niedriger"]);
      for (const { at } of words) expect(at).toBe(nought);
      // As they are read, there is a scale without it.
      const marks = scaleOf(plot({ ...shown, masked: true })).filter(({ at }) => at !== nought);
      expect(marks.length).toBeGreaterThan(0);
    }
  });

  it("does not stop at a rate of nought with `maskScale`, which would be a scale as well", () => {
    // Rare things: complaints by machine. Only masked, their ground gives them away.
    const read = casesReadFrom(plot({ data: many, masked: true }), "Automat 103")!;
    const { rate, others, of } = many.find(({ name }) => name === "Automat 103")!;
    expect(read.cases / (rate! * of)).toBeCloseTo(1, 0);
    expect(read.more / ((rate! - others!) * of)).toBeCloseTo(1, 0);
    const hidden = plot({ data: many, masked: true, maskScale: true });
    expect(casesReadFrom(hidden, "Automat 103")).toBeNull();
  });

  it("draws the same with `maskScale`, however many were counted and whatever the rates are", () => {
    // How far off each is, in what chance allows, and how large it is. Around a rare rate and around a
    // very common one some ranges stop, at nought or at all.
    const parts = [
      4, -1.6, 2.2, 0.4, -0.7, 0.9, -0.3, 0.6, -0.8, 0.2, 0.7, -0.5, 0.1, 0.8, -0.6,
    ].map((off, at) => ({ off, size: 9000 * Math.exp(-at / 2.5) + 180 }));
    const counted = (usual: number, times: number): OutlierPart[] =>
      parts.map(({ off, size }, at) => {
        const of = size * times;
        const reach = 2.58 * Math.sqrt((usual * (1 - usual)) / of);
        const chance = [Math.max(0, usual - reach), Math.min(1, usual + reach)] as const;
        return { name: `Automat ${at + 1}`, of, rate: usual + off * reach, others: usual, chance };
      });
    /** Every length and every place, to a hundredth of what it is written with. */
    const drawn = (html: string) => (html.match(/-?\d+\.?\d*/g) ?? []).map(Number);
    for (const draw of [plot, list]) {
      const [one, ...others] = [
        counted(0.02, 1),
        counted(0.3, 10),
        counted(0.5, 400),
        counted(0.98, 1),
      ].map((data) => drawn(draw({ data, masked: true, maskScale: true })));
      for (const other of others) {
        expect(other.length).toBe(one!.length);
        other.forEach((value, at) => expect(Math.abs(value - one![at]!)).toBeLessThan(0.011));
      }
    }
    // Without it the rare ones have an end that the others have not.
    const [rare, common] = [counted(0.02, 1), counted(0.3, 10)].map(
      (data) => drawnGround(plot({ data, masked: true })).lows,
    );
    expect(Math.max(...rare!.map(([x], at) => Math.abs(x - common![at]![0])))).toBeGreaterThan(1);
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
