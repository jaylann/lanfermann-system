import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";
import { LocaleProvider } from "@/locale/locale";

import { TIERS } from "./gap";
import { Shortfall, type ShortfallPart, type ShortfallProps } from "./shortfall";

const steps = [
  { name: "Warteliste anschreiben", value: 148 },
  { name: "Gutscheine setzen", value: 96 },
  { name: "Mittwochskurs anbieten", value: 61 },
];
const month = { label: "Bis zum Ziel", from: 4_380, to: 8_400, steps };

/** What a reader gets, without the tags; a no-break space reads as a space. */
const textOf = (node: ReactNode) =>
  renderToStaticMarkup(node)
    .replace(/<[^>]*>/g, "")
    .replace(/[\u00a0\u202f]/g, " ");

/** The part at one width: without what `shortfall-tiered` takes out there. */
function atWidth(html: string, tier: number): string {
  let kept = "";
  /** Of each element that is open, whether what stands in it is out. */
  const open: boolean[] = [];
  for (const [part, end, attributes] of html.matchAll(/<(\/?)[a-z][^\s>]*([^>]*)>|[^<]+/gi)) {
    if (end) {
      if (!open.pop()) kept += part;
      continue;
    }
    const tiers = /data-tiers="([^"]*)"/.exec(attributes ?? "")?.[1];
    const out = open.at(-1) === true || (tiers !== undefined && !tiers.includes(String(tier)));
    if (!out) kept += part;
    if (end !== undefined && !/^<(?:path|input|br)|\/>$/.test(part)) open.push(out);
  }
  return kept;
}

const drawings = (["fan", "measure"] as const).flatMap((variant) =>
  (["horizontal", "vertical"] as const).map((orientation) => ({ variant, orientation })),
);
const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

describe("a Shortfall without a browser", () => {
  it.each(drawings)("says what stays open, $variant $orientation", (drawing) => {
    const text = textOf(<Shortfall {...month} {...drawing} format={euro} />);
    // 8.400 less 4.380 and all three steps, and never a sum of only some of them.
    expect(text).toContain("3.715 €");
    expect(text).toMatch(/mit allen/);
  });

  it.each(drawings)("speaks English, $variant $orientation", (drawing) => {
    const text = textOf(
      <LocaleProvider locale="en">
        <Shortfall {...month} {...drawing} format={euro} />
      </LocaleProvider>,
    );
    expect(text).toContain("€3,715");
    expect(text).not.toMatch(/fehlen|Schritt|bis|Ziel/);
  });

  it("names the goal at every width, and says that it is the least that stays missing", () => {
    const html = renderToStaticMarkup(<Shortfall {...month} format={euro} />);
    TIERS.forEach((width, tier) => {
      const layout = atWidth(html, tier);
      expect(layout.match(/bis zum Ziel/g), `at ${width}px`).toHaveLength(1);
      if (width >= 264) expect(layout, `at ${width}px`).toContain("fehlen mindestens");
    });
  });

  it("has every step on one chip at every width, and one drawing for all of them", () => {
    const many = Array.from({ length: 12 }, (_, index) => ({
      name: `Schritt ${index}`,
      value: 300,
    }));
    const html = renderToStaticMarkup(<Shortfall {...month} steps={many} format={euro} />);
    TIERS.forEach((width, tier) => {
      const layout = atWidth(html, tier);
      const chips = layout.match(/data-slot="shortfall-chip"/g)?.length ?? 0;
      const behind = /aria-label="(\d+) weitere/.exec(layout)?.[1];
      expect(chips + Number(behind), `at ${width}px`).toBe(12);
      expect(layout.match(/data-slot="shortfall-more"/g), `at ${width}px`).toHaveLength(1);
    });
    // Ten whole drawings were 186 KB.
    expect(html.length).toBeLessThan(60_000);
  });

  it.each(drawings)(
    "says of an estimate about how much it is, $variant $orientation",
    (drawing) => {
      const [first, second, third] = steps;
      const some = [first!, { ...second!, kind: "about" as const }, third!];
      const said = (picked: string) =>
        textOf(
          <Shortfall {...month} {...drawing} steps={some} format={euro} defaultPicked={[picked]} />,
        );
      expect(said(second!.name)).toContain("etwa 96 €");
      expect(said(second!.name)).not.toMatch(/bis (?:zu )?96 €/);
      expect(said(first!.name)).toContain("bis 148 €");
      // A sum with an estimate in it is one, and what stays missing no longer the least of it.
      expect(said(first!.name)).toMatch(/fehlen etwa/);
      expect(said(first!.name)).not.toContain("mindestens");
      expect(
        textOf(
          <LocaleProvider locale="en">
            <Shortfall {...month} {...drawing} steps={some} format={euro} />
          </LocaleProvider>,
        ),
      ).not.toMatch(/etwa|or more|at least/);
    },
  );

  it.each(drawings)("says what language a step's name is in, $variant $orientation", (drawing) => {
    const [first, ...others] = steps;
    const some = [{ ...first!, name: "Open rehearsal", lang: "en" }, ...others];
    const html = (picked: string[]) =>
      renderToStaticMarkup(
        <Shortfall {...month} {...drawing} steps={some} defaultPicked={picked} format={euro} />,
      );
    expect(html(["Open rehearsal"])).toMatch(/<span[^>]*lang="en"[^>]*>Open rehearsal<\/span>/);
    // Nowhere without it, not in a name that is only heard either.
    const all = html(some.map(({ name }) => name));
    const told = all.match(/lang="en"[^>]*>Open rehearsal/g) ?? [];
    expect(all.match(/Open rehearsal/g)).toHaveLength(told.length);
  });

  it("takes its own words, one by one", () => {
    const text = textOf(
      <Shortfall {...month} variant="measure" words={{ steps: "Maßnahmen", step: "Maßnahme" }} />,
    );
    expect(text).toContain("3 Maßnahmen");
    expect(text).toContain("fehlen");
  });

  it("never writes that nought is missing", () => {
    const near = { ...month, format: euro, orientation: "vertical" } as const;
    expect(textOf(<Shortfall {...near} to={4_685.3} />)).toContain("Kann reichen");
    const reached = textOf(<Shortfall {...near} to={4_380.4} />);
    expect(reached).toContain("Ziel erreicht");
    expect(reached).not.toMatch(/(?<![\d.])0 €/);
  });

  it("joins names in the language of its words, whatever its numbers are in", () => {
    const text = textOf(
      <Shortfall
        {...month}
        variant="measure"
        orientation="vertical"
        locale="en"
        defaultPicked={steps.map((s) => s.name)}
      />,
    );
    expect(text).toContain("4,380");
    expect(text).toContain("Warteliste anschreiben und 2 weitere");
  });

  it("tells who only hears it how many steps behind the last chip are picked", () => {
    const many = Array.from({ length: 12 }, (_, index) => ({
      name: `Schritt ${index}`,
      value: 300,
    }));
    const heard = (picked: string[]) =>
      renderToStaticMarkup(<Shortfall {...month} steps={many} defaultPicked={picked} />);
    expect(heard(["Schritt 0"])).not.toMatch(/weitere Schritte, [^"]*gewählt"/);
    expect(heard(["Schritt 11", "Schritt 10"])).toMatch(
      /weitere Schritte, [^"]*, 2 davon gewählt"/,
    );
  });

  it.each<[ShortfallPart, RegExp]>([
    ["goal", /Ziel 8\.400/],
    ["rest", /3\.715/],
    ["end", /4\.380/],
  ])("leaves out the %s where something beside it says it", (part, said) => {
    for (const variant of ["fan", "measure"] as const) {
      const props: ShortfallProps = { ...month, variant, orientation: "vertical" };
      expect(textOf(<Shortfall {...props} />)).toMatch(said);
      expect(textOf(<Shortfall {...props} omit={[part]} />)).not.toMatch(said);
    }
  });

  it("leaves out all that is missing, lying", () => {
    for (const variant of ["fan", "measure"] as const) {
      expect(textOf(<Shortfall {...month} variant={variant} />)).toMatch(/4\.020/);
      expect(textOf(<Shortfall {...month} variant={variant} omit={["missing"]} />)).not.toMatch(
        /4\.020/,
      );
    }
  });

  it.each(drawings)("writes no amount where they are hidden, $variant $orientation", (drawing) => {
    const html = renderToStaticMarkup(
      <Shortfall {...month} {...drawing} format={euro} defaultPicked={[steps[0]!.name]} masked />,
    );
    const heard = [...html.matchAll(/aria-label="([^"]*)"/g)].map(([, name]) => name).join(" ");
    expect(textOf(<div dangerouslySetInnerHTML={{ __html: html }} />) + heard).not.toMatch(
      /148|3\.715|4\.380|8\.400|4\.020|4\.528/,
    );
    expect(html).toContain("Ausgeblendet");
  });

  it.each(drawings)("says an unknown value, never nought, $variant $orientation", (drawing) => {
    const text = textOf(
      <Shortfall
        {...month}
        {...drawing}
        steps={[...steps, { name: "Kurs für Kinder", value: null }]}
        format={euro}
      />,
    );
    expect(text).toContain("unbekannt");
    expect(text).not.toMatch(/(?<![\d.])0 €/);
  });
});

describe("a place in a ranking", () => {
  const rank = {
    ...{ label: "Bis zum Ziel", from: 7.5, to: 3, reversed: true },
    ...{
      steps: [
        { name: "Fotos zeigen", value: 1.2 },
        { name: "Texte kürzen", value: 0.8 },
      ],
    },
    format: { maximumFractionDigits: 1 },
  } satisfies ShortfallProps;

  it.each(drawings)("counts what is missing in places, $variant $orientation", (drawing) => {
    const text = textOf(<Shortfall {...rank} {...drawing} defaultPicked={["Fotos zeigen"]} />);
    expect(text).toContain("2,5 Plätze");
    expect(text).toMatch(/1,2 Plätze/);
    expect(text).not.toMatch(/erreicht/);
    if (drawing.orientation === "vertical") {
      expect(text).toContain("Ziel 3");
      // A step climbs: from 7,5 to 6,3.
      expect(text).toContain("6,3");
    } else expect(text).toContain("4,5 Plätze bis zum Ziel");
  });

  it("says one place in the singular, and that it is reached at the goal or above", () => {
    expect(textOf(<Shortfall {...rank} to={4.5} orientation="vertical" />)).toMatch(
      /1 Platzfehlt mindestens/,
    );
    expect(textOf(<Shortfall {...rank} from={2.4} />)).toContain("Ziel erreicht");
  });

  it("says of how many places it is in the case that asks for", () => {
    const of = (props?: Partial<ShortfallProps>) => textOf(<Shortfall {...rank} {...props} />);
    expect(of()).toContain("von 4,5 Plätzen bis zum Ziel");
    // Where it stands by itself it is as it was.
    expect(of()).not.toMatch(/von 4,5 Plätze |(?<!von )4,5 Plätzen/);
    const close = { to: 6.5, steps: [{ name: "Fotos zeigen", value: 0.4 }] };
    expect(of(close)).toContain("von 1 Platz bis zum Ziel");
    expect(of({ masked: true })).toMatch(/von [^\d]*Plätzen bis zum Ziel/);
    const english = (
      <LocaleProvider locale="en">
        <Shortfall {...rank} />
      </LocaleProvider>
    );
    expect(textOf(english)).toContain("of 4.5 places to the goal");
  });

  it("speaks English, and hides how many places it is", () => {
    const english = (
      <LocaleProvider locale="en">
        <Shortfall {...rank} orientation="vertical" />
      </LocaleProvider>
    );
    expect(textOf(english)).toContain("2.5 places");
    expect(textOf(<Shortfall {...rank} orientation="vertical" masked />)).not.toMatch(/\d,\d/);
    // Nor that it is a single one.
    const one = textOf(<Shortfall {...rank} to={4.5} orientation="vertical" masked />);
    expect(one).toMatch(/fehlen mindestens/);
    expect(one).not.toMatch(/Platz(?!ie)|fehlt/);
  });
});

describe("a chart with a Shortfall beside it", () => {
  const chart = (
    <TimeSeriesChart
      data={[
        { month: "2026-10-01", income: 5_100 },
        { month: "2026-11-01", income: 4_380 },
      ]}
      x="month"
      series={[{ key: "income", label: "Einnahmen" }]}
      label="Einnahmen im Monat"
    />
  );

  it("stands alone where the chart is not there yet", () => {
    const alone = textOf(<Shortfall {...month} orientation="vertical" />);
    expect(alone).toContain("Ziel 8.400");
    const without = (
      <Shortfall {...month} orientation="vertical">
        {false}
      </Shortfall>
    );
    expect(textOf(without)).toBe(alone);
  });

  it("has the goal on its axis", () => {
    expect(textOf(chart)).not.toContain("10.000");
    expect(
      textOf(
        <Shortfall {...month} orientation="vertical">
          {chart}
        </Shortfall>,
      ),
    ).toContain("10.000");
  });

  it("carries the column in its own grid, and nothing of it alone", () => {
    expect(renderToStaticMarkup(chart)).not.toContain("time-series-chart-aside");
    const html = renderToStaticMarkup(
      <Shortfall {...month} orientation="vertical">
        {chart}
      </Shortfall>,
    );
    expect(html.match(/data-slot="time-series-chart-aside"/g)).toHaveLength(1);
    expect(html.match(/data-slot="shortfall-column"/g)).toHaveLength(1);
  });
});
