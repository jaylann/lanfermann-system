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
  rest?: number;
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
  });

  it("names a step too small to be seen in the key all the same, with its amount", () => {
    const keys = (props: Partial<TimeSeriesChartProps<Day>>) =>
      /<ul data-slot="time-series-chart-way-keys".*?<\/ul>/
        .exec(html({ distance: false, ...props }))![0]
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ");
    expect(keys({ lift: { label: "mit dem Schritt", value: 3 } })).toContain(
      "mit dem Schritt +3 €",
    );
    const close = days.map((day) => (day.weiter ? { ...day, mit: day.weiter + 3 } : day));
    expect(keys({ data: close, lift: { label: "mit dem Schritt", key: "mit" } })).toContain(
      "mit dem Schritt +3 €",
    );
    // The figure does not go once the line comes.
    expect(keys({ lift: { label: "mit dem Schritt", value: 400 } })).toContain("+400 €");
    expect(keys({ lift: null })).not.toContain("Schritt");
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

/** Where the plot's line of a name begins: its height, 0 at the head and 1000 at the foot. */
const startOf = (markup: string, name: string, shape = "line") =>
  Number(
    new RegExp(
      `data-series=" way ${name}" data-shape="${shape}"[^>]* d="M[\\d.]+[, ]([\\d.]+)`,
    ).exec(markup)?.[1],
  );

describe("a rise that is still in today's figure", () => {
  const passing = { key: "ohne", label: "nach dem Beitrag" } as const;
  /** The estimate is of the level without it: 780 today, and not the 1.100 that were measured. */
  const level = days.map((day) =>
    day.weiter
      ? { ...day, weiter: { 19: 775, 20: 770, 21: 760 }[Number(day.tag.slice(-2))]! }
      : day,
  );
  // Of an axis to 3.000 €.
  const at = (value: number) => 1000 - (value / 3000) * 1000;

  it("lets an estimate of the level set off from the level, not from today's figure", () => {
    expect(startOf(html({ data: level, passing }), "ahead")).toBeCloseTo(at(780), 0);
    // One that has the rise in it goes on from what was measured, as one without a rise does.
    expect(startOf(html({ passing }), "ahead")).toBeCloseTo(at(1100), 0);
    expect(startOf(html({ data: level }), "ahead")).toBeCloseTo(at(1100), 0);
  });

  it("closes over the days the rows say it still has, and says what is left on each", () => {
    const rest = level.map((day) =>
      day.weiter
        ? { ...day, rest: { 19: 1000, 20: 820, 21: 760 }[Number(day.tag.slice(-2))]! }
        : day,
    );
    const markup = html({ data: rest, passing: { ...passing, ahead: "rest" } });
    expect(startOf(markup, "ahead")).toBeCloseTo(at(780), 0);
    expect(startOf(markup, "left", "line-0")).toBeCloseTo(at(1100), 0);
    const rise = table(markup).map((cells) => cells.at(-1));
    expect(rise).toEqual([
      "nach dem Beitrag",
      "–",
      "–",
      "+240 €",
      "+320 €",
      "+225 €",
      "+50 €",
      "–",
    ]);
    // Without the field it ends today.
    expect(html({ data: rest, passing })).not.toContain('" way left"');
  });
});

describe("a place in a ranking", () => {
  /** From place 9 to 7,5 today, and on to 5 or so. */
  const places: Day[] = [
    { tag: "2026-11-15", umsatz: 9 },
    { tag: "2026-11-16", umsatz: 8.6, ohne: 8.6 },
    { tag: "2026-11-17", umsatz: 8, ohne: 9 },
    { tag: "2026-11-18", umsatz: 7.5, ohne: 9.5 },
    { tag: "2026-11-19", umsatz: null, weiter: 7, tief: 6.4, hoch: 7.8 },
    { tag: "2026-11-20", umsatz: null, weiter: 6, tief: 4.8, hoch: 7.4 },
    { tag: "2026-11-21", umsatz: null, weiter: 5, tief: 3.4, hoch: 7.2 },
  ];
  const ranked = (props: Partial<TimeSeriesChartProps<Day>> = {}) =>
    html({
      data: places,
      reversed: true,
      format: { maximumFractionDigits: 1 },
      target: { value: 3, label: "Ziel" },
      ...props,
    });
  /** A rolling figure stands there twice, once to be heard. */
  const words = (markup: string) =>
    markup
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .replace(/ (\S+) \1 (?=Pl|pl)/g, " $1 ");

  it("says where it goes and how many places are missing", () => {
    const markup = ranked();
    expect(said(markup)).toEqual({
      target: "Ziel bis 21. November 3",
      ahead: "etwa 5 wenn nichts dazukommt",
      range: "3,4 bis 7,2 möglich",
    });
    expect(words(markup)).toMatch(/Heute 7,5/);
    expect(words(markup)).toMatch(/Es fehlen voraussichtlich 2 Plätze/);
    expect(words(markup)).not.toContain("zu viel");
    expect(slots(markup)).toContain("time-series-chart-distance");
  });

  it("gives a step the sign its line goes in, whichever way it is said", () => {
    const lift = { label: "mit dem Schritt", value: 1.5 };
    const markup = ranked({ lift });
    expect(said(markup).fork).toBe(
      "+1,5 Plätze mit dem Schritt dann fehlen noch dann fehlen noch 0,5 Plätze",
    );
    const own = places.map((day) => (day.weiter ? { ...day, mit: day.weiter - 1.5 } : day));
    expect(said(ranked({ data: own, lift: { label: "mit dem Schritt", key: "mit" } })).fork).toBe(
      said(markup).fork,
    );
    expect(said(ranked({ lift: { ...lift, value: -1 } })).fork).toContain(
      "−1 Platz mit dem Schritt",
    );
    // Nobody climbs past the first place.
    expect(said(ranked({ lift: { ...lift, value: 9 } })).fork).toContain("+4 Plätze");
  });

  it("says one place in the singular", () => {
    expect(words(ranked({ target: { value: 4, label: "Ziel" } }))).toContain(
      "Es fehlt voraussichtlich 1 Platz",
    );
  });

  it("calls a climb that will pass good news, with a plus", () => {
    const markup = ranked({ passing: { key: "ohne", label: "nach der Erwähnung" } });
    expect(said(markup).rise).toBe("nach der Erwähnung heute +2 Plätze");
    expect(markup).toContain("text-success");
    expect(markup).not.toContain("text-danger");
    // Whoever writes that less is better means the same.
    expect(ranked({ passing: { key: "ohne", label: "nach der Erwähnung" }, better: "less" })).toBe(
      markup,
    );
  });

  it("reaches its aim at that place or above, and stays there", () => {
    const reached = ranked({ target: { value: 6, label: "Ziel" } });
    expect(said(reached).reached).toBe("erreicht etwa am 20. November");
    expect(words(reached)).toMatch(/Voraussichtlich über dem Ziel 1 Platz/);
    // The poorer end of what is possible is under it.
    expect(reached).not.toMatch(/way-answer"[^>]*text-success/);
    expect(ranked({ target: { value: 7.4, label: "Ziel" } })).toMatch(
      /way-answer"[^>]*text-success/,
    );
  });

  it("measures from today without an estimate, and hides how many places it is", () => {
    const today = ranked({ data: places.slice(0, 4) });
    expect(words(today)).toMatch(/Heute fehlen 4,5 Plätze/);
    const masked = ranked({ masked: true, lift: { label: "mit dem Schritt", value: 1 } });
    expect(words(masked)).not.toMatch(/7,5|2 Plätze|1 Platz/);
    expect(words(masked)).toContain("Plätze");
    // Nor that it is a single one that is missing.
    const one = words(ranked({ masked: true, target: { value: 4, label: "Ziel" } }));
    expect(one).toContain("Es fehlen voraussichtlich");
    expect(one).not.toMatch(/fehlt|Platz /);
  });

  it("is there where the place reads as the target, on either side of it", () => {
    const format = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    const target = { value: 5, label: "Ziel" };
    const at = (value: number) =>
      ranked({
        data: [...places.slice(0, 3), { tag: "2026-11-18", umsatz: value }],
        format,
        target,
      });
    for (const value of [5.04, 5, 4.96]) {
      expect(words(at(value)), String(value)).toMatch(/Heute am Ziel/);
      expect(words(at(value))).not.toMatch(/fehl|0,0|über dem Ziel|Ziel erreicht/);
      expect(said(at(value)).reached).toBe("erreicht am 18. November");
      expect(at(value)).toMatch(/way-answer"[^>]*text-success/);
      // No line and no bar for a distance nobody reads.
      expect(at(value)).toMatch(/inset\((\S+)px 3px (\S+)px 3px round 2px\)/);
      const [, top, foot] = /inset\((\S+)px 3px (\S+)px 3px/.exec(at(value))!;
      expect(Number(top) + Number(foot)).toBe(240);
    }
    expect(words(at(5.06))).toMatch(/Heute fehlen 0,1 Plätze/);
    expect(words(at(4.94))).toMatch(/Heute über dem Ziel 0,1 Plätze/);
  });

  it("speaks English", () => {
    const english = draw(
      <LocaleProvider locale="en">
        {chart({ data: places, reversed: true, format: {}, target: { value: 4, label: "Goal" } })}
      </LocaleProvider>,
    );
    expect(words(english)).toContain("Expected to be short by 1 place");
  });
});

describe("an end that is written as its target is", () => {
  const text = (markup: string) =>
    markup
      // The words alone: an axis has a nought of its own.
      .replace(/^.*data-slot="time-series-chart-way"/s, "<")
      .replace(/<table.*<\/table>/s, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");
  const ending = (weiter: number, props: Partial<TimeSeriesChartProps<Day>> = {}) =>
    html({
      data: days.map((day, index) => (index === days.length - 1 ? { ...day, weiter } : day)),
      target: { value: 780, label: "Ziel" },
      ...props,
    });

  it("is there, though what lies between them would be written as an amount", () => {
    // 779.6 and 780.4 are both 780 €, and 0.8 € between them would be 1 €.
    const markup = ending(779.6, { target: { value: 780.4, label: "Ziel" } });
    expect(text(markup)).toContain("Voraussichtlich am Ziel");
    expect(text(markup)).not.toMatch(/fehlen|\b[01] €/);
    // The poorer end of what is possible is not.
    expect(markup).not.toMatch(/way-answer"[^>]*text-success/);
  });

  it("is there from above and for what is to stay under it, and else says the rest", () => {
    expect(text(ending(780.4))).toContain("Voraussichtlich am Ziel");
    expect(text(ending(780.4, { better: "less" }))).toContain("Voraussichtlich am Ziel");
    expect(text(ending(781, { better: "less" }))).toMatch(/Voraussichtlich zu viel 1 €/);
    expect(text(ending(779))).toMatch(/Es fehlen voraussichtlich 1 €/);
    expect(text(ending(781))).toMatch(/Voraussichtlich über dem Ziel 1 €/);
  });

  it("is short by what the two numbers show where the rest alone would be written as nothing", () => {
    // 779.4 reads „779 €“, 779.8 „780 €“.
    const markup = ending(779.4, { target: { value: 779.8, label: "Ziel" } });
    expect(text(markup)).toMatch(/Es fehlen voraussichtlich 1 €/);
    expect(said(markup)).not.toHaveProperty("reached");
  });

  it("goes by what a function writes, and speaks English", () => {
    const format = (amount: number) => `${Math.round(amount / 60)} h`;
    expect(text(ending(779, { format }))).toContain("Voraussichtlich am Ziel");
    expect(text(ending(700, { format }))).toMatch(/Es fehlen voraussichtlich 1 h/);
    const english = draw(
      <LocaleProvider locale="en">
        {chart({ target: { value: 780.3, label: "Goal" }, ahead: { key: "weiter" } })}
      </LocaleProvider>,
    );
    expect(text(english)).toContain("Expected to be at the goal");
  });

  it("is so „Jetzt“ on a chart whose points are no days", () => {
    const data = [5.9, 5.4, 5.04].map((umsatz, at) => ({ tag: `2026-0${at + 1}-01`, umsatz }));
    const format = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    const target = { value: 5, label: "Ziel" };
    const props = { data, format, target, ahead: undefined, interval: "month" } as const;
    expect(text(html({ ...props, reversed: true }))).toContain("Jetzt am Ziel");
    expect(
      text(
        draw(<LocaleProvider locale="en">{chart({ ...props, reversed: true })}</LocaleProvider>),
      ),
    ).toContain("Now at the goal");
  });

  it("never is where the two read apart, whatever writes them", () => {
    // „4“ of „5“ in a short form without decimals, and „12 h“ of „13 h“.
    const short = { notation: "compact", maximumFractionDigits: 0 } as const;
    expect(text(ending(4.4, { target: { value: 4.6, label: "Ziel" }, format: short }))).toMatch(
      /Es fehlen voraussichtlich 1 /,
    );
    const format = (minutes: number) => `${Math.floor(minutes / 60)} h`;
    const markup = ending(775, { target: { value: 785, label: "Ziel" }, format });
    expect(text(markup)).toMatch(/Es fehlen voraussichtlich 1 h/);
    expect(said(markup)).not.toHaveProperty("reached");
  });

  it("is short by what a short form still writes, though both ends read the same", () => {
    const format = { style: "currency", currency: "EUR", notation: "compact" } as const;
    const target = { value: 1_540_000, label: "Ziel" };
    expect(text(ending(1_460_000, { target, format }))).toMatch(
      /Es fehlen voraussichtlich 80.000 €/,
    );
  });

  it("is what a step reaches that ends there", () => {
    const lift = { label: "mit dem Schritt", value: 419.6 };
    const markup = ending(780, { target: { value: 1200, label: "Ziel" }, lift });
    expect(said(markup).fork).toContain("damit ist das Ziel erreicht");
  });
});

describe("the highest value there can be", () => {
  const ratings: Day[] = [
    { tag: "2026-11-15", umsatz: 4.1 },
    { tag: "2026-11-16", umsatz: 4.4 },
    { tag: "2026-11-17", umsatz: 4.6 },
  ];
  const ticks = (props: Partial<TimeSeriesChartProps<Day>>) => {
    const markup = html({ data: ratings, format: {}, distance: false, ahead: undefined, ...props });
    return markup.match(/>(\d,?\d*)<\/span>/g)?.map((tick) => tick.slice(1, -7)) ?? [];
  };

  it("is the last line of the axis, though the target needs room over it", () => {
    const target = { value: 4.9, label: "Ziel" };
    expect(ticks({ target, distance: true, zero: false })).toContain("5,5");
    const limited = ticks({ target, distance: true, zero: false, max: 5 });
    expect(limited).toContain("5");
    expect(limited).not.toContain("5,5");
  });

  it("is no goal, and gives way to a value past it", () => {
    expect(ticks({ target: undefined, zero: false, max: 50 })).toEqual(
      ticks({ target: undefined, zero: false }),
    );
    expect(ticks({ target: undefined, max: 4 })).toEqual(ticks({ target: undefined }));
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
    for (const other of [{ series: two }, { series: two, reversed: true }]) {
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

  it("names a rise over the plot only where the plot itself has the room, not the whole part", () => {
    const passing = { key: "ohne", label: "nach dem Fernsehbeitrag im Herbst" } as const;
    const from = (markup: string) => /@min-\[(\d+)rem\]\/way:flex/.exec(markup)?.[1];
    const alone = from(html({ distance: false, passing }));
    const beside = from(
      draw(
        <Shortfall label="Bis zum Ziel" from={780} to={2000} steps={[]} orientation="vertical">
          {chart({ passing })}
        </Shortfall>,
      ),
    );
    expect(Number(alone)).toBeLessThan(Number(beside));
  });
});
