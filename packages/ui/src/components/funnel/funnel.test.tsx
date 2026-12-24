import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { flowRows, joinCuts, keptShares, rateOptions, rateText } from "./flow";
import { Funnel, type FunnelStep } from "./funnel";
import { FunnelDoors, type FunnelDoorsWords } from "./funnel-doors";

const fills = (html: string) => [...html.matchAll(/--fill:([^;"]+)/g)].map((match) => match[1]);

describe("the bars of a funnel", () => {
  it("are each step's share of the first, over the step before", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Angebote"
        data={[
          { name: "Geschrieben", value: 40 },
          { name: "Gesendet", value: 30 },
        ]}
      />,
    );
    // The first step, then the second's ghost (the first) and its own bar.
    expect(fills(html)).toEqual(["1", "1", "0.75"]);
  });

  it("fill the track and no more where a step is larger than the first", () => {
    // A fill of 1.5 is pushed half a track past the end, and leaves the track's start empty.
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Angebote"
        data={[
          { name: "Gesendet", value: 20 },
          { name: "Geöffnet", value: 30 },
          { name: "Angenommen", value: 10 },
        ]}
      />,
    );
    expect(fills(html)).toEqual(["1", "1", "1", "1", "0.5"]);
    expect(html).toContain("150 %");
  });

  it("are empty for a step whose value is no number", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Angebote"
        data={[
          { name: "Geschrieben", value: 40 },
          { name: "Gesendet", value: Number.NaN },
          { name: "Angenommen", value: 10 },
        ]}
      />,
    );
    expect(fills(html)).toEqual(["1", "1", "0", "0", "0.25"]);
  });

  it("stand empty where the first step is zero", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Angebote"
        data={[
          { name: "Geschrieben", value: 0 },
          { name: "Gesendet", value: 0 },
        ]}
      />,
    );
    expect(fills(html)).toEqual(["0", "0", "0"]);
  });
});

describe("the rates of a funnel", () => {
  it("share one column as wide as the widest, so „100 %“ ends where the bars end", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Angebote"
        locale="de-DE"
        data={[
          { name: "Angebot erstellt", value: 40 },
          { name: "Angebot gesendet", value: 40 },
          { name: "Angebot angenommen", value: 17 },
        ]}
      />,
    );
    expect(html.replace(/\u00a0/g, " ")).toContain("100 %");
    // Every step is a row of the list's grid, and no rate is held to a width of its own.
    expect(html.match(/grid-cols-subgrid/g)).toHaveLength(3);
    expect(html).not.toMatch(/["\s]w-\[/);
  });

  it("keep one decimal under ten percent, where whole percent would read „4 %“ or „0 %“", () => {
    expect(rateOptions(0.039).maximumFractionDigits).toBe(1);
    expect(rateOptions(0.1).maximumFractionDigits).toBe(0);
  });

  const plain = (kept: number, locale = "de-DE", decimals?: number) =>
    readable(rateText(kept, locale, decimals));

  it("have as many decimals as a step says, whatever their size", () => {
    expect(plain(0.0211, "de-DE", 2)).toBe("2,11 %");
    expect(plain(0.4, "de-DE", 2)).toBe("40,00 %");
    expect(plain(0.0211, "en-GB", 0)).toBe("2%");
    expect(plain(0.0004, "de-DE", 1)).toBe("< 0,1 %");
    expect(plain(0, "de-DE", 1)).toBe("0,0 %");
    const data = [
      { name: "Gezeigt", value: 10_000 },
      { name: "Geklickt", value: 211, rateDecimals: 2 },
      { name: "Bestellt", value: 80 },
    ];
    for (const locale of [undefined, "de-DE"]) {
      const html = readable(renderToStaticMarkup(<Funnel data={data} locale={locale} />));
      expect(html).toContain("2,11 %");
      expect(html).toContain("38 %");
    }
  });

  it("keep two under one percent, and never read as 0 where they are not", () => {
    expect(plain(0.0083)).toBe("0,83 %");
    expect(plain(0.0008)).toBe("0,08 %");
    expect(plain(0.00004)).toBe("< 0,01 %");
    expect(plain(0.00004, "en-GB")).toBe("< 0.01%");
    expect(plain(0)).toBe("0 %");
    const data = [
      { name: "Gezeigt", value: 1_000_000 },
      { name: "Geklickt", value: 20 },
    ];
    for (const locale of [undefined, "de-DE"]) {
      const html = renderToStaticMarkup(
        <Funnel aria-label="Anzeige" data={data} locale={locale} />,
      );
      expect(readable(html)).toContain("&lt; 0,01 %");
    }
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Suche"
        locale="de-DE"
        data={[
          { name: "Impressionen", value: 48_200 },
          { name: "Klicks", value: 1_870 },
          { name: "Besuche", value: 1_000 },
        ]}
      />,
    );
    expect(readable(html)).toContain("3,9 %");
    expect(readable(html)).toContain("53 %");
  });
});

/** The text of the markup, with its no-break spaces as plain ones. */
const readable = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/[\u00a0\u202f]/g, " ")
    .replace(/&amp;/g, "&");

const site: FunnelStep[] = [
  { name: "Impressionen", value: 40_000 },
  { name: "Klicks", value: 2_000 },
  { name: "Besuche", value: 3_000, rate: false },
  { name: "Klicks zum Store", value: 600 },
];

describe("a step without a rate into it", () => {
  it("opens a stretch: no bar and no rate, the base the next steps are measured on", () => {
    expect(flowRows(site, "previous")).toEqual([
      { fraction: 1, before: null, kept: null, opens: true },
      { fraction: 0.05, before: 1, kept: 0.05, opens: false },
      { fraction: null, before: null, kept: null, opens: true },
      { fraction: 0.2, before: 1, kept: 0.2, opens: false },
    ]);
  });

  it("is the first the steps after it are measured against, rated from the first", () => {
    const rows = flowRows([...site, { name: "Downloads", value: 150 }], "first");
    expect(rows.map((row) => row.kept)).toEqual([null, 0.05, null, 0.2, 0.05]);
  });

  it("draws no bar, which would read as the size of its count, and says why it has no rate", () => {
    const html = renderToStaticMarkup(<Funnel aria-label="Website" locale="de-DE" data={site} />);
    // Impressionen; Klicks over them; none for Besuche; Klicks zum Store over Besuche.
    expect(fills(html)).toEqual(["1", "1", "0.05", "1", "0.2"]);
    expect(html.match(/funnel-step-bar/g)).toHaveLength(3);
    const text = readable(html);
    expect(text).toContain("Besuche3.000–kein Anteil vom Schritt davor");
    expect(text).toContain("Klicks zum Store60020 % vom Schritt davor");
  });

  it("takes its own words for assistive tech", () => {
    const html = renderToStaticMarkup(
      <Funnel aria-label="Website" data={site} words={{ noRate: "auch von anderswo" }} />,
    );
    expect(readable(html)).toContain("auch von anderswo");
    expect(html).not.toContain("kein Anteil");
  });
});

describe("a step whose rate is not the one count against the other", () => {
  const letters: FunnelStep[] = [
    { name: "Versendet", value: 2_000 },
    { name: "Geöffnet", value: 1_000 },
    { name: "Angeklickt", value: 50, rate: null },
    { name: "Gebucht", value: 40, rate: 0.25 },
    { name: "Bezahlt", value: 20 },
  ];

  it("has no bar where its rate is not known, and one as long as a rate handed in", () => {
    expect(flowRows(letters, "previous")).toEqual([
      { fraction: 1, before: null, kept: null, opens: true },
      { fraction: 0.5, before: 1, kept: 0.5, opens: false },
      { fraction: null, before: null, kept: null, opens: true },
      { fraction: 0.25, before: 1, kept: 0.25, opens: false },
      // Half of the step before, so its bar ends at half of that one's.
      { fraction: 0.125, before: 0.25, kept: 0.5, opens: false },
    ]);
  });

  it("goes on from the bar before inside a stretch, so the gap is the rate written", () => {
    const [, , given] = flowRows(
      [{ value: 1_000 }, { value: 500 }, { value: 400, rate: 0.1 }],
      "previous",
    );
    expect(given).toEqual({ fraction: 0.05, before: 0.5, kept: 0.1, opens: false });
  });

  it("is a share of the first step where rates are", () => {
    const rows = flowRows(
      [{ value: 1_000 }, { value: 500 }, { value: 400, rate: 0.1 }, { value: 50 }],
      "first",
    );
    expect(rows.map((row) => row.kept)).toEqual([null, 0.5, 0.1, 0.05]);
    expect(rows.map((row) => row.fraction)).toEqual([1, 0.5, 0.1, 0.05]);
  });

  it("fills its track and no more over one, and is empty at nought", () => {
    const rows = flowRows(
      [{ value: 10 }, { value: 15, rate: 1.5 }, { value: 3, rate: 0 }, { value: 2 }],
      "previous",
    );
    expect(rows.map((row) => row.fraction)).toEqual([1, 1, 0, 2 / 3]);
    expect(rows.map((row) => row.kept)).toEqual([null, 1.5, 0, 2 / 3]);
  });

  it("starts the scale anew where the step before has no length, so no share lacks its bar", () => {
    // Nought on eleven days, forty in the month: half of the forty is a bar by half.
    const afterRate = flowRows(
      [{ value: 1_000 }, { value: 40, rate: 0 }, { value: 20 }, { value: 5 }],
      "previous",
    );
    expect(afterRate.slice(1)).toEqual([
      { fraction: 0, before: 1, kept: 0, opens: false },
      { fraction: 0.5, before: 1, kept: 0.5, opens: false },
      { fraction: 0.125, before: 0.5, kept: 0.25, opens: false },
    ]);
    // None counted, and a share all the same, handed in.
    const afterCount = flowRows(
      [{ value: 1_000 }, { value: 0 }, { value: 5, rate: 0.5 }, { value: 1 }],
      "previous",
    );
    expect(afterCount.map((row) => row.fraction)).toEqual([1, 0, 0.5, 0.1]);
    expect(afterCount[2]).toEqual({ fraction: 0.5, before: 1, kept: 0.5, opens: false });
    // A flow that opens at nought, as soon as a step has a share.
    const fromNought = flowRows([{ value: 0 }, { value: 5 }, { value: 3 }], "previous");
    expect(fromNought.map((row) => row.fraction)).toEqual([0, 0, 0.6]);
    expect(fromNought.map((row) => row.kept)).toEqual([null, null, 0.6]);
    // Of the first step every bar is its rate, also after nought.
    const first = flowRows([{ value: 1_000 }, { value: 40, rate: 0 }, { value: 20 }], "first");
    expect(first.map((row) => row.fraction)).toEqual([1, 0, 0.02]);
  });

  it("takes a rate that is no number for one that is not known", () => {
    const [, step] = flowRows([{ value: 10 }, { value: 5, rate: Number.NaN }], "previous");
    expect(step).toEqual({ fraction: null, before: null, kept: null, opens: true });
  });

  it("has none in the first step, whatever it is given", () => {
    expect(flowRows([{ value: 10, rate: 0.5 }], "previous")).toEqual([
      { fraction: 1, before: null, kept: null, opens: true },
    ]);
    const html = renderToStaticMarkup(
      <Funnel aria-label="Rundbrief" data={[{ name: "Versendet", value: 10, rate: null }]} />,
    );
    expect(html).toContain("funnel-step-bar");
    expect(readable(html)).not.toContain("Anteil");
  });

  it("leaves out what is a share of a count nobody knows, and starts anew after one of nobody", () => {
    const steps = [{ value: 900 }, { value: null }, { value: 300 }, { value: 60 }];
    expect(keptShares(steps, "previous")).toEqual([null, null, null, 0.2]);
    // Of the first step a later one is a share all the same, but where that is the unknown one.
    expect(keptShares(steps, "first")).toEqual([null, null, 300 / 900, 60 / 900]);
    expect(keptShares([{ value: null }, { value: 300 }, { value: 60 }], "first")).toEqual([
      null,
      null,
      null,
    ]);
    const dry = [{ value: 900 }, { value: false as const }, { value: 300 }, { value: 60 }];
    expect(keptShares(dry, "previous")).toEqual([null, null, null, 0.2]);
    expect(keptShares(dry, "first")).toEqual([null, null, null, 0.2]);
    // One that brings a rate goes on with the stretch before the step that counts nobody.
    const goesOn = [{ value: 900 }, { value: false as const }, { value: 300, rate: 0.3 }];
    expect(keptShares([...goesOn, { value: 90 }], "first")).toEqual([null, null, 0.3, 0.1]);
    // A rate handed in is what is written, whatever stands before it.
    const given = [{ value: 900 }, { value: null, rate: 0.4 }, { value: false as const }];
    expect(keptShares([...given, { value: 300, rate: 0.3 }], "previous")).toEqual([
      null,
      0.4,
      null,
      0.3,
    ]);
  });

  it("says a rate that is not known in its own words, not those of a new count", () => {
    const html = renderToStaticMarkup(
      <Funnel aria-label="Rundbrief" locale="de-DE" data={letters} />,
    );
    expect(readable(html)).toContain("Angeklickt50–Anteil nicht bekannt");
    expect(readable(html)).toContain("Gebucht4025 % vom Schritt davor");
    expect(readable(html)).not.toContain("kein Anteil vom Schritt davor");
    const english = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <Funnel aria-label="Newsletter" data={letters} />
      </LocaleProvider>,
    );
    expect(readable(english)).toContain("share not known");
  });

  it("takes the funnel's own words for each of the two dashes", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Rundbrief"
        data={[
          { name: "Versendet", value: 10 },
          { name: "Angeklickt", value: 4, rate: null },
          { name: "Besuche", value: 8, rate: false },
        ]}
        words={{ unknownRate: "ohne Messung", noRate: "auch von anderswo" }}
      />,
    );
    expect(readable(html)).toContain("Angeklickt4–ohne Messung");
    expect(readable(html)).toContain("Besuche8–auch von anderswo");
  });
});

describe("the remark under a step", () => {
  const remark = "Gezählt an elf von 28 Tagen";

  it("stands under the bar, after the mark, on a line of its own", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Angebote"
        data={[
          { name: "Erstellt", value: 10 },
          { name: "Gesendet", value: 8, remark },
        ]}
        mark={{ step: "Gesendet" }}
      />,
    );
    const [, words = ""] = html.split('data-slot="funnel-step-words"');
    expect(words).toMatch(/^ class="[^"]*flex-col/);
    expect(html.indexOf("funnel-step-bar")).toBeLessThan(html.indexOf("funnel-step-words"));
    expect(readable(words)).toMatch(new RegExp(`Schwächster Schritt${remark}$`));
  });

  it("stands in the bar's place where the step has none", () => {
    const row = (rate?: null) =>
      renderToStaticMarkup(
        <Funnel
          aria-label="Angebote"
          data={[
            { name: "Erstellt", value: 10 },
            { name: "Gesendet", value: 8, rate, remark },
          ]}
        />,
      ).split('data-slot="funnel-step"')[2] ?? "";
    expect(row()).toContain("funnel-step-bar");
    expect(row(null)).not.toContain("funnel-step-bar");
    expect(readable(row(null))).toContain(remark);
  });

  it("leaves nothing behind where there is nothing to say", () => {
    const html = renderToStaticMarkup(
      <Funnel aria-label="Angebote" data={[{ name: "Erstellt", value: 10, remark: false }]} />,
    );
    expect(html).not.toContain("funnel-step-words");
  });
});

describe("the change of a rate", () => {
  const data: FunnelStep[] = [
    { name: "Aufrufe", value: 100, detail: "je 0,06 €", change: <span>−2 %</span> },
    {
      name: "Downloads",
      value: 40,
      detail: "je 0,41 €",
      change: <span>−18 %</span>,
      rateChange: <span>−4 Pkt.</span>,
    },
  ];

  it("is read after the rate, and the count's change after the count", () => {
    const html = renderToStaticMarkup(<Funnel aria-label="Store" locale="de-DE" data={data} />);
    expect(readable(html)).toContain("Downloads40−18 %40 % vom Schritt davor−4 Pkt.je 0,41 €");
    expect(html).toContain("grid-cols-[minmax(0,1fr)_auto_auto_auto_auto_auto]");
  });

  it("changes nothing for a funnel without one", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Store"
        locale="de-DE"
        data={data.map(({ rateChange: _, ...step }) => step)}
      />,
    );
    expect(readable(html)).toContain("Downloads4040 % vom Schritt davorje 0,41 €−18 %");
    expect(html).toContain("grid-cols-[minmax(0,1fr)_auto_auto_auto_auto]");
  });

  it("moves the changes in every flow of a figure, also in the doors without one", () => {
    const html = renderToStaticMarkup(
      <FunnelDoors
        aria-label="Trichter"
        layout="columns"
        doors={[
          { name: "Website", data: [{ name: "Besuche", value: 100, change: <span>+3 %</span> }] },
          { name: "App Store", data },
        ]}
        data={[{ name: "Downloads", value: 140 }]}
      />,
    );
    const lists = html.match(/<ol[^>]*data-slot="funnel"[^>]*>/g) ?? [];
    expect(lists).toHaveLength(3);
    for (const list of lists) {
      expect(list).toContain("grid-cols-[minmax(0,1fr)_auto_auto_auto_auto_auto]");
    }
  });
});

describe("what stands beside a step's figures", () => {
  const rates = "grid-cols-[minmax(0,1fr)_auto_auto_auto_auto_auto]";

  it("has a rate's change only where there is a rate", () => {
    const said = (steps: FunnelStep[]) =>
      renderToStaticMarkup(<Funnel aria-label="Store" locale="de-DE" data={steps} />);
    const points = <span>+1 Pkt.</span>;
    // The first step, one that is no share, one nobody knows, one after nought.
    const none = said([
      { name: "Aufrufe", value: 100, rateChange: points },
      { name: "Besuche", value: 80, rate: false, rateChange: points },
      { name: "Klicks", value: 0, rate: null, rateChange: points },
      { name: "Downloads", value: 4, rateChange: points },
    ]);
    expect(none).not.toContain("Pkt.");
    // Nor does it change where the others stand.
    expect(none).not.toContain(rates);
    const one = said([
      { name: "Aufrufe", value: 100, rateChange: points },
      { name: "Downloads", value: 40, rateChange: points },
    ]);
    expect(one.match(/Pkt\./g)).toHaveLength(1);
    expect(one).toContain(rates);
  });

  it("leaves no room for a detail or a change that is not there", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Store"
        data={[
          { name: "Aufrufe", value: 100, detail: null, change: false },
          { name: "Downloads", value: 40, detail: "", change: undefined },
        ]}
      />,
    );
    expect(html).not.toContain("funnel-step-detail");
    expect(html).not.toContain("funnel-step-change");
    expect(html).toContain("grid-cols-[minmax(0,1fr)_auto_auto]");
  });
});

describe("the name of a step", () => {
  it("keeps room for a finger where it is a link and no bar parts it from the next", () => {
    const rows = renderToStaticMarkup(
      <Funnel
        aria-label="Website"
        data={[
          { name: "Klicks", value: 10, href: "#klicks" },
          { name: "Besuche", value: 14, rate: false, href: "#besuche" },
          { name: "Anrufe", value: 9, rate: false },
        ]}
      />,
    ).split('data-slot="funnel-step"');
    const row = (at: number) => rows[at]?.split(">")[0] ?? "";
    expect(row(1)).not.toContain("min-h-");
    expect(row(2)).toContain("pointer-coarse:min-h-7.5");
    expect(row(3)).not.toContain("min-h-");
  });

  it("wraps where it is long, as plain text and as a link", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Website"
        data={[
          { name: "Aufrufe der Preisseite", value: 10 },
          { name: "Klicks auf die Preisseite", value: 4, href: "#preise" },
        ]}
      />,
    );
    const [, plain = "", link = ""] = html.split('data-slot="funnel-step-name"');
    expect(plain.split(">")[0]).not.toContain("truncate");
    expect(plain.split(">")[0]).toContain("wrap-break-word");
    expect(link).toMatch(/<a [^>]*whitespace-normal/);
  });
});

describe("the marked step of a funnel", () => {
  const quotes: FunnelStep[] = [
    { name: "Erstellt", value: 120 },
    { name: "Gesendet", value: 100 },
    { name: "Angesehen", value: 50, key: "seen" },
  ];

  it("says its words with an icon, and the note after them", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Angebote"
        locale="de-DE"
        data={quotes}
        mark={{ step: "seen", note: "21 % unter dem Üblichen" }}
      />,
    );
    const [, marked] = html.split('data-marked=""');
    expect(marked).toBeDefined();
    // Only the marked step: its rate in the warning colour, then the words under its bar.
    expect(html.match(/data-marked/g)).toHaveLength(1);
    expect(readable(marked ?? "")).toContain("50 %");
    expect(marked).toContain("text-warning");
    expect(marked).toContain("<svg");
    expect(readable(marked ?? "")).toContain("Schwächster Schritt: 21 % unter dem Üblichen");
  });

  it("takes the caller's words and the danger tone", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Angebote"
        data={quotes}
        mark={{ step: "Gesendet", tone: "danger", label: "Eingebrochen" }}
      />,
    );
    expect(readable(html)).toContain("Eingebrochen");
    expect(html).not.toContain("Schwächster Schritt");
    expect(html).toContain("text-danger");
    expect(html).not.toContain("text-warning");
  });

  it("tints the share it lost, the faint bar behind it", () => {
    const html = renderToStaticMarkup(
      <Funnel aria-label="Angebote" data={quotes} mark={{ step: "seen" }} />,
    );
    expect(html.match(/bg-warning\/30/g)).toHaveLength(1);
    expect(html.match(/bg-fg\/12/g)).toHaveLength(1);
  });
});

describe("the links and details of a funnel's steps", () => {
  it("make the name a link in the style of a row's, or the router's own element", () => {
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Angebote"
        data={[
          { name: "Erstellt", value: 10, href: "/angebote/erstellt" },
          { name: "Gesendet", value: 8, render: <a href="/router/gesendet" data-router="" /> },
          { name: "Angenommen", value: 4 },
        ]}
      />,
    );
    expect(html).toContain('href="/angebote/erstellt"');
    expect(html).toMatch(/<a href="\/router\/gesendet" data-router=""[^>]*>Gesendet<\/a>/);
    expect(html.match(/<a /g)).toHaveLength(2);
    expect(html).toContain("focus-visible:outline-accent");
  });

  it("give the details columns of their own only where a step has one, and fold them", () => {
    const plain = renderToStaticMarkup(<Funnel aria-label="Angebote" data={site} />);
    expect(plain).not.toContain("@container");
    expect(plain).toContain("grid-cols-[minmax(0,1fr)_auto_auto]");
    const html = renderToStaticMarkup(
      <Funnel
        aria-label="Angebote"
        data={[{ name: "Downloads", value: 410, detail: "je 0,28 €", change: <span>+15 %</span> }]}
      />,
    );
    expect(html).toContain("@container/funnel");
    expect(html).toContain("grid-cols-[minmax(0,1fr)_auto_auto_auto_auto]");
    expect(html).toContain("@max-lg/funnel:row-start-2");
    expect(readable(html)).toContain("je 0,28 €");
    expect(readable(html)).toContain("+15 %");
  });
});

describe("the doors of a funnel", () => {
  const doors = [
    {
      name: "Website",
      data: [
        { name: "Impressionen", value: 48_000 },
        { name: "Downloads", value: 400, key: "downloads" },
      ],
    },
    {
      name: "App Store",
      data: [
        { name: "Impressionen", value: 60_000 },
        { name: "Downloads", value: 1_200, key: "downloads" },
      ],
    },
  ];
  const joined: FunnelStep[] = [
    { name: "Downloads", value: 1_600 },
    { name: "Käufe", value: 100 },
  ];

  it("cut the joined step's bar where each door's part ends", () => {
    expect(joinCuts([400, 1_200], 1_600)).toEqual([0.25]);
    // People who came another way: a third part, after the doors'.
    expect(joinCuts([400, 1_200], 2_000)).toEqual([0.2, 0.8]);
    // Parts that count more than the joined step are measured against their sum.
    expect(joinCuts([400, 1_200], 800)).toEqual([0.25]);
    expect(joinCuts([0, 0], 0)).toEqual([]);
    expect(joinCuts([1_600, 0], 1_600)).toEqual([]);
  });

  it.each(["split", "columns"] as const)(
    "name each door and the joined flow in nested lists, %s",
    (layout) => {
      const html = renderToStaticMarkup(
        <FunnelDoors
          aria-label="NeatPass"
          locale="de-DE"
          layout={layout}
          doors={doors}
          data={joined}
        />,
      );
      expect(html).toMatch(/^<div[^>]*role="group"[^>]*aria-label="NeatPass"/);
      // One list around the three flows, and one per flow, named by its words.
      expect(html.match(/<ol/g)).toHaveLength(4);
      const names = [...html.matchAll(/<p id="([^"]+)"[^>]*>(.*?)<\/p>/g)];
      expect(names.map(([, , name]) => readable(name ?? ""))).toEqual([
        "Eingang: Website",
        "Eingang: App Store",
        "Gemeinsam",
      ]);
      for (const [, id] of names) expect(html).toContain(`aria-labelledby="${id}"`);
      // Where the joined downloads came from, door by door.
      expect(readable(html)).toContain("davon 400 Website, · 1.200 App Store");
      expect(html).toContain("mask-image:linear-gradient");
      // Each door keeps its own rates.
      expect(readable(html)).toContain("Downloads4000,83 %");
      expect(readable(html)).toContain("Downloads1.2002 %");
      // The joined flow's first step has no rate; the step after it does.
      expect(readable(html)).toContain("Downloads1.600davon");
      expect(readable(html)).toContain("Käufe1006,3 %");
    },
  );

  it("name the part none of them brought, where it has a name and there is any", () => {
    const origin = (total: number, rest?: string) => {
      const html = renderToStaticMarkup(
        <FunnelDoors
          aria-label="NeatPass"
          locale="de-DE"
          doors={doors}
          data={[{ name: "Downloads", value: total }]}
          words={{ rest }}
        />,
      );
      return readable(html.split('data-slot="funnel-step-origin"')[1] ?? "");
    };
    expect(origin(2_000, "Sonstige")).toContain(
      "davon 400 Website, · 1.200 App Store, · 400 Sonstige",
    );
    expect(origin(2_000)).toMatch(/1\.200 App Store$/);
    expect(origin(1_600, "Sonstige")).not.toContain("Sonstige");
  });

  it("leave out one that does not join: no part of the split, and said after its name", () => {
    const page = (words?: FunnelDoorsWords, locale?: "en") => (
      <LocaleProvider locale={locale ?? "de"}>
        <FunnelDoors
          aria-label="NeatPass"
          doors={[
            ...doors,
            { name: "Newsletter", joins: false, data: [{ name: "Klicks", value: 90 }] },
          ]}
          data={joined}
          words={words}
        />
      </LocaleProvider>
    );
    const html = renderToStaticMarkup(page());
    expect(readable(html)).toContain("davon 400 Website, · 1.200 App StoreKäufe");
    expect(readable(html)).toContain("Eingang: Newsletter (nicht in Gemeinsam gezählt)");
    expect(html.match(/nicht in/g)).toHaveLength(1);
    expect(readable(renderToStaticMarkup(page({ joined: "Aufnahme" })))).toContain(
      "nicht in Aufnahme gezählt",
    );
    expect(readable(renderToStaticMarkup(page({ notJoined: "führt nur zum Blog" })))).toContain(
      "Newsletter (führt nur zum Blog)",
    );
    expect(readable(renderToStaticMarkup(page(undefined, "en")))).toContain(
      "Newsletter (not counted in Combined)",
    );
  });

  it("have headings for names at the level they are given, and none without", () => {
    const names = (level?: 2 | 3 | 4) =>
      renderToStaticMarkup(
        <FunnelDoors aria-label="NeatPass" doors={doors} data={joined} level={level} />,
      ).match(/<(\w+) id="[^"]+" data-slot="funnel-doors-name"/g);
    expect(names()?.every((name) => name.startsWith("<p "))).toBe(true);
    expect(names(3)).toHaveLength(3);
    expect(names(3)?.every((name) => name.startsWith("<h3 "))).toBe(true);
  });

  it("keep the names of two doors 24px in where it is narrow, and make room for a third", () => {
    const gutter = (count: number) =>
      renderToStaticMarkup(
        <FunnelDoors
          aria-label="NeatPass"
          doors={Array.from({ length: count }, (_, at) => ({
            name: `Eingang ${at}`,
            data: [{ name: "Downloads", value: 10 }],
          }))}
          data={joined}
        />,
      ).match(/--gutter-narrow:([^;"]+)/)?.[1];
    expect(gutter(1)).toBe("1.5rem");
    expect(gutter(2)).toBe("1.5rem");
    expect(gutter(3)).toBe("26px");
  });

  it("mark a step in the door it names, and none of the same key elsewhere", () => {
    const html = renderToStaticMarkup(
      <FunnelDoors
        aria-label="NeatPass"
        doors={doors}
        data={joined}
        mark={{ door: "App Store", step: "downloads", note: "21 % unter dem Üblichen" }}
      />,
    );
    expect(html.match(/data-marked/g)).toHaveLength(1);
    const store = html.split('aria-labelledby="')[2] ?? "";
    expect(store.split("</ol>")[0]).toContain("data-marked");
  });

  it("take their own words", () => {
    const html = renderToStaticMarkup(
      <FunnelDoors
        aria-label="NeatPass"
        doors={doors}
        data={joined}
        words={{ door: "Zugang", joined: "Hinter der Produktseite", origin: "aus" }}
      />,
    );
    const text = readable(html);
    expect(text).toContain("Zugang: Website");
    expect(text).toContain("Hinter der Produktseite");
    expect(text).toContain("aus 400");
  });
});
