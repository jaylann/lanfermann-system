import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { flowRows, joinCuts, rateOptions } from "./flow";
import { Funnel, type FunnelStep } from "./funnel";
import { FunnelDoors } from "./funnel-doors";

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
  it("opens a stretch: no faint bar, no rate, a full bar the next steps are measured on", () => {
    expect(flowRows(site, "previous")).toEqual([
      { fraction: 1, before: null, kept: null, opens: true },
      { fraction: 0.05, before: 1, kept: 0.05, opens: false },
      { fraction: 1, before: null, kept: null, opens: true },
      { fraction: 0.2, before: 1, kept: 0.2, opens: false },
    ]);
  });

  it("is the first the steps after it are measured against, rated from the first", () => {
    const rows = flowRows([...site, { name: "Downloads", value: 150 }], "first");
    expect(rows.map((row) => row.kept)).toEqual([null, 0.05, null, 0.2, 0.05]);
  });

  it("draws no bar of the step before, and says why it has no rate", () => {
    const html = renderToStaticMarkup(<Funnel aria-label="Website" locale="de-DE" data={site} />);
    // Impressionen; Klicks over them; Besuche alone; Klicks zum Store over Besuche.
    expect(fills(html)).toEqual(["1", "1", "0.05", "1", "1", "0.2"]);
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
      expect(readable(html)).toContain("Downloads4000,8 %");
      expect(readable(html)).toContain("Downloads1.2002 %");
      // The joined flow's first step has no rate; the step after it does.
      expect(readable(html)).toContain("Downloads1.600davon");
      expect(readable(html)).toContain("Käufe1006,3 %");
    },
  );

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
