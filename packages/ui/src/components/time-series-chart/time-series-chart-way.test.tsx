import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { Shortfall } from "@/components/shortfall/shortfall";
import { LocaleProvider } from "@/locale/locale";

import { TimeSeriesChart, type TimeSeriesChartProps } from "./time-series-chart";

type Day = {
  tag: string;
  umsatz: number | null;
  ohne?: number;
  weiter?: number;
  tief?: number;
  hoch?: number;
  mit?: number;
};

/** Four measured days, the last two on a level they will leave, and three ahead. */
const days: Day[] = [
  { tag: "2026-11-15", umsatz: 900 },
  { tag: "2026-11-16", umsatz: 800, ohne: 800 },
  { tag: "2026-11-17", umsatz: 1000, ohne: 760 },
  { tag: "2026-11-18", umsatz: 1100, ohne: 780 },
  { tag: "2026-11-19", umsatz: null, weiter: 900, tief: 850, hoch: 1000, mit: 950 },
  { tag: "2026-11-20", umsatz: null, weiter: 800, tief: 700, hoch: 980, mit: 1200 },
  { tag: "2026-11-21", umsatz: null, weiter: 780, tief: 640, hoch: 960, mit: 1300 },
];

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

const chart = (props: Partial<TimeSeriesChartProps<Day>> = {}) => (
  <TimeSeriesChart
    label="Umsatz pro Tag"
    data={days}
    x="tag"
    series={[{ key: "umsatz", label: "Umsatz" }]}
    format={euro}
    target={{ value: 2000, label: "Ziel" }}
    ahead={{ key: "weiter", low: "tief", high: "hoch", label: "wenn nichts dazukommt" }}
    distance
    {...props}
  />
);
const draw = (node: ReactNode) => renderToStaticMarkup(node).replaceAll("\u00a0", " ");
const html = (props?: Partial<TimeSeriesChartProps<Day>>) => draw(chart(props));

/** What a reader sees of the words beside the plot: each entry's text, by its mark. */
const said = (markup: string) =>
  Object.fromEntries<string | undefined>(
    [...markup.matchAll(/<li data-mark="([^"]*)"[^>]*>(.*?)<\/li>/g)].map(
      ([, mark = "", inside = ""]) => [
        mark,
        inside
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim(),
      ],
    ),
  );
const slots = (markup: string) =>
  new Set([...markup.matchAll(/data-slot="(time-series-chart-[^"]*)"/g)].map(([, slot]) => slot));
/** The hidden table, a row an array of its cells. */
const table = (markup: string) =>
  [...markup.matchAll(/<tr>(.*?)<\/tr>/g)].map(([, row]) =>
    [...row!.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(([, cell]) =>
      cell!.replace(/<[^>]+>/g, ""),
    ),
  );

describe("a TimeSeriesChart on the way to its target", () => {
  it("says the target, where it goes, between what, and how far that is", () => {
    const markup = html();
    expect(said(markup)).toEqual({
      target: "Ziel bis 21. November 2.000 €",
      ahead: "etwa 780 € wenn nichts dazukommt",
      range: "640 bis 960 € möglich",
    });
    expect(markup).toContain("Es fehlen voraussichtlich");
    expect(markup).toContain("1.220 €");
    expect(markup).toContain("Heute");
  });

  it("says a step with its sign and what it leaves, and what of today will pass", () => {
    const markup = html({
      lift: { label: "mit dem Schritt", value: 400 },
      passing: { key: "ohne", label: "nach dem Beitrag" },
    });
    expect(said(markup)).toMatchObject({
      fork: "+400 € mit dem Schritt dann fehlen noch dann fehlen noch 820 €",
      rise: "nach dem Beitrag heute +320 €",
    });
  });

  it("names what a step reaches, and keeps to words where nothing is left", () => {
    const markup = html({ lift: { label: "mit dem Schritt", value: 1300 } });
    expect(said(markup).fork).toContain("damit ist das Ziel erreicht");
  });

  it("takes a step by its days, and says it on each of them", () => {
    const markup = html({ lift: { label: "mit dem Schritt", key: "mit" } });
    expect(said(markup).fork).toContain("+520 € mit dem Schritt");
    const [head, ...rows] = table(markup);
    expect(head).toEqual([
      "Zeitpunkt",
      "Umsatz",
      "wenn nichts dazukommt",
      "möglich",
      "mit dem Schritt",
    ]);
    expect(rows[5]!.slice(1)).toEqual(["–", "800 €", "700 bis 980 €", "1.200 €"]);
  });

  it("says of a step only sketched between today and the end no value there", () => {
    const rows = table(html({ lift: { label: "mit dem Schritt", value: 400 } }));
    expect(rows.at(-2)!.at(-1)).toBe("–");
    expect(rows.at(-1)!.at(-1)).toBe("1.180 €");
  });

  it("gives no line to a step too small to be seen as one, and names its piece alone", () => {
    const markup = html({ lift: { label: "mit dem Schritt", value: 20 } });
    expect(said(markup)).toHaveProperty("next");
    expect(said(markup)).not.toHaveProperty("fork");
    // With no measure nothing of it is drawn, so nothing of it is named.
    const alone = html({ lift: { label: "mit dem Schritt", value: 20 }, distance: false });
    expect(alone.slice(0, alone.indexOf("<table"))).not.toContain("mit dem Schritt");
  });

  it("measures from today, and says so, while nobody can say where it goes", () => {
    const markup = html({ data: days.map(({ tag, umsatz }) => ({ tag, umsatz })) });
    expect(markup).toContain("Heute fehlen");
    expect(markup).toContain("Wohin es geht, lässt sich noch nicht sagen.");
    expect(said(markup)).toEqual({ target: "Ziel bis 21. November 2.000 €" });
    // Days nobody can say anything of are no points of it.
    expect(table(markup)).toHaveLength(5);
  });

  it("says which day it is reached, and is coloured only where even the poorer end is past it", () => {
    const sure = html({ target: { value: 600, label: "Ziel" } });
    expect(said(sure).target).toContain("600 €");
    expect(sure).toContain("Voraussichtlich über dem Ziel");
    expect(sure).toMatch(/way-answer"[^>]*text-success/);
    expect(html({ target: { value: 700, label: "Ziel" } })).not.toMatch(
      /way-answer"[^>]*text-success/,
    );
    const reached = html({ target: { value: 1050, label: "Ziel" }, better: "less" });
    expect(said(reached).reached).toBe("erreicht etwa am 19. November");
    expect(reached).toContain("Voraussichtlich unter dem Ziel");
  });

  it("says what a step leaves that takes a target away again", () => {
    const target = { value: 700, label: "Ziel" };
    const lift = { label: "mit dem Schritt", value: -300 };
    expect(said(html({ target, lift })).fork).toContain("dann fehlen noch 220 €");
    // One that keeps it has nothing to say of that.
    expect(said(html({ target, lift: { ...lift, value: -20 } })).next).not.toContain("dann");
  });

  it("dates the figure by its own day, not by rows that run on after it", () => {
    const longer = [...days, { tag: "2026-12-24", umsatz: null, ohne: 700 }];
    const series = [
      { key: "umsatz", label: "Umsatz" },
      { key: "ohne", label: "Vorjahr", kind: "comparison" },
    ] as const;
    expect(said(html({ data: longer, series })).target).toBe("Ziel bis 21. November 2.000 €");
  });

  it("dashes today's point while it is being counted, on a rise as well", () => {
    const passing = { key: "ohne", label: "nach dem Beitrag" } as const;
    const open = (markup: string) => /<clipPath id="[^"]*-open"><rect x="(\d+)/.exec(markup)?.[1];
    // Four measured days and three ahead: it is dashed from the third to the fourth.
    const markup = html({ incomplete: true, passing });
    expect(open(markup)).toBe("333");
    expect(markup).toMatch(/data-series=" way rise" data-shape="line-0"[^>]*stroke-dasharray/);
    expect(html({ passing })).not.toMatch(/data-shape="line-0"[^>]*stroke-dasharray/);
  });

  it("writes no figure that is none", () => {
    for (const none of [Number.NaN, Number.POSITIVE_INFINITY]) {
      const markup = html({ lift: { label: "mit dem Schritt", value: none } });
      expect(markup).not.toMatch(/NaN|∞/);
      expect(said(markup)).not.toHaveProperty("fork");
    }
    // With nothing measured yet, the target is the line with its name.
    const empty = html({
      data: days.map((day) => ({ ...day, umsatz: null })),
      series: [
        { key: "umsatz", label: "Umsatz" },
        { key: "ohne", label: "Vorjahr", kind: "comparison" },
      ],
    });
    expect(slots(empty)).not.toContain("time-series-chart-distance");
    expect(empty.slice(0, empty.indexOf("<table"))).toContain("Ziel");
  });

  it("measures how much is too much of what is to stay under", () => {
    const markup = html({
      target: { value: 500, label: "Ziel" },
      better: "less",
      lift: { label: "mit dem Schritt", value: -100 },
    });
    expect(markup).toContain("Voraussichtlich zu viel");
    expect(said(markup).fork ?? said(markup).next).toContain("−100 € mit dem Schritt");
    expect(said(markup).fork ?? said(markup).next).toContain("dann noch zu viel dann noch 180 €");
  });

  it("speaks English under an English provider, and the caller's words where given", () => {
    const english = draw(
      <LocaleProvider locale="en">{chart({ ahead: { key: "weiter" } })}</LocaleProvider>,
    );
    expect(english).toContain("Expected to be short by");
    expect(said(english).ahead).toBe("about €780 if it goes on like this");
    const own = html({ words: { way: { missing: "Offen bleiben" } } });
    expect(own).toContain("Offen bleiben");
    expect(own).toContain("etwa");
  });

  it("keeps every figure out of the markup while figures are hidden", () => {
    const markup = draw(
      <MaskProvider masked>
        {chart({
          lift: { label: "mit dem Schritt", value: 400 },
          passing: { key: "ohne", label: "nach dem Beitrag" },
        })}
      </MaskProvider>,
    );
    for (const figure of ["2.000", "1.220", "780 €", "640", "960", "+400", "820", "+320", "1.100"])
      expect(markup, figure).not.toContain(figure);
    // A day is no figure.
    expect(markup).toContain("21. November");
  });

  it("says what a rise makes today under the plot, where it has no room in it", () => {
    const markup = html({ distance: false, passing: { key: "ohne", label: "nach dem Beitrag" } });
    const keys = /<ul data-slot="time-series-chart-way-keys".*?<\/ul>/.exec(markup)![0];
    expect(keys.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).toContain("nach dem Beitrag +320 €");
  });

  it("only names its marks without `distance`, and leaves the target's name on its line", () => {
    const markup = html({ distance: false, lift: { label: "mit dem Schritt", value: 400 } });
    expect(slots(markup)).toContain("time-series-chart-way-keys");
    expect(slots(markup)).not.toContain("time-series-chart-way");
    expect(slots(markup)).not.toContain("time-series-chart-distance");
    // An empty name leaves a mark to the part that stands beside the chart.
    const silent = html({ distance: false, ahead: { key: "weiter", label: "" } });
    expect(slots(silent)).not.toContain("time-series-chart-way-keys");
  });

  it("keeps Indigo for the step: a rise beside one is green whatever `colors` says", () => {
    const rise = { colors: "accent", passing: { key: "ohne", label: "Beitrag" } } as const;
    expect(html(rise)).not.toContain("text-success");
    expect(html({ ...rise, lift: null })).toContain("text-success");
  });
});

describe("the range of an estimate", () => {
  it("writes a unit once after both ends, and before each where it leads", () => {
    const usd = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;
    expect(said(html({ format: usd, locale: "en-US" })).range).toBe("$640 bis $960 möglich");
    expect(said(html()).range).toBe("640 bis 960 € möglich");
  });
});

describe("a TimeSeriesChart without a way", () => {
  const plain = { ahead: undefined, distance: false, data: days.slice(0, 4) } as const;

  it("has none of its parts, with a target as without one", () => {
    for (const markup of [html(plain), html({ ...plain, target: undefined })]) {
      expect(markup).not.toContain("@container/way");
      expect(markup).not.toContain("way");
      expect([...slots(markup)].filter((slot) => /way|today|lane|distance/.test(slot!))).toEqual(
        [],
      );
    }
  });

  it("is what it was where the props are for a chart they do not suit", () => {
    const two = [
      { key: "umsatz", label: "Umsatz" },
      { key: "ohne", label: "Ohne" },
    ] as const;
    for (const other of [{ series: two }, { reversed: true }]) {
      // With the days ahead, which hold no value: they stay, as they always have.
      const without = html({ ...plain, ...other, data: days });
      const withProps = html({
        ...other,
        passing: { key: "ohne", label: "Beitrag" },
        lift: { label: "mit dem Schritt", value: 400 },
      });
      expect(withProps.replace(/[«_:]R?[a-z0-9]+[»_:]/g, "")).toBe(
        without.replace(/[«_:]R?[a-z0-9]+[»_:]/g, ""),
      );
    }
  });

  it("has what happened under the plot, as the words of today stand over it", () => {
    const markers = [{ at: "2026-11-16", label: "Straßenfest" }];
    const rows = (markup: string) => [
      ...markup.matchAll(/data-slot="(chart-strip-room|time-series-chart-(?:plot|way))"/g),
    ];
    const order = (props?: Partial<TimeSeriesChartProps<Day>>) =>
      rows(html({ markers, ...props })).map(([, slot]) => slot);
    expect(order()).toEqual([
      "time-series-chart-plot",
      "chart-strip-room",
      "time-series-chart-way",
    ]);
    expect(order({ marksAt: "over" })).toEqual(["time-series-chart-plot", "time-series-chart-way"]);
    expect(order({ marksAt: "over", marks: "names" })[0]).toBe("chart-strip-room");
    // Without a way they stand where a chart has them that says nothing.
    expect(order({ ahead: undefined })).not.toContain("chart-strip-room");
  });

  it("measures nothing where a part beside its plot does", () => {
    const beside = draw(
      <Shortfall label="Bis zum Ziel" from={780} to={2000} steps={[]} orientation="vertical">
        {chart()}
      </Shortfall>,
    );
    expect(slots(beside)).not.toContain("time-series-chart-way");
    expect(beside).not.toContain("Es fehlen voraussichtlich");
    // The marks then have their names over the plot.
    expect(slots(beside)).toContain("time-series-chart-way-keys");
    // By when is still the chart's to say.
    expect(beside).toContain("21. November");
  });
});
