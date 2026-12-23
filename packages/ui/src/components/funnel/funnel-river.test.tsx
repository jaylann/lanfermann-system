import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { FunnelRiver, type FunnelRiverProps } from "./funnel-river";

const doors = [
  {
    key: "web",
    name: "Website",
    data: [
      { key: "page", name: "Produktseite", value: 1_000 },
      { key: "downloads", name: "Downloads", value: 700, href: "/downloads" },
    ],
  },
  {
    key: "store",
    name: "App Store",
    data: [
      { key: "page", name: "Produktseite", value: 3_000 },
      { key: "downloads", name: "Downloads", value: 2_400, remark: "Ohne erneute Downloads" },
    ],
  },
];
const data = [
  { key: "all", name: "Alle Downloads", value: 4_000 },
  { key: "purchases", name: "Käufe", value: 400 },
];
const html = (props: Partial<FunnelRiverProps> = {}) =>
  renderToStaticMarkup(<FunnelRiver aria-label="Trichter" doors={doors} data={data} {...props} />);
/** The words of the markup, as they are read one after the other. */
const words = (markup: string) =>
  markup
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const count = (markup: string, slot: string) => markup.split(`data-slot="${slot}"`).length - 1;

describe("a funnel as a river", () => {
  it("is a group of lists, a door's each and then the joined flow's, named by them", () => {
    const markup = html();
    expect(markup).toContain('role="group"');
    expect(markup).toContain('aria-label="Trichter"');
    const named = [...markup.matchAll(/<ol aria-labelledby="([^"]+)"/g)].map((match) => match[1]);
    expect(named).toHaveLength(3);
    for (const id of named) expect(markup).toContain(`id="${id}"`);
    expect(words(markup)).toMatch(/Eingang: Website .* Eingang: App Store .* Gemeinsam/);
  });

  it("says each step's share after its count, and against what it is", () => {
    const markup = html({ locale: "de-DE" });
    expect(words(markup)).toContain("70 % vom Schritt davor");
    expect(words(markup)).toContain("10 % vom Schritt davor");
    expect(words(html({ rate: "first" }))).toContain("vom ersten Schritt");
  });

  it("says why a step has no share, in the place of a number", () => {
    const steps = [
      { name: "Klicks", value: 90 },
      { name: "Besuche", value: 200, rate: false as const },
      { name: "Anfragen", value: 12, rate: null },
    ];
    const markup = html({ doors: [], data: steps });
    expect(count(markup, "funnel-river-step-rate")).toBe(0);
    expect(words(markup)).toContain("kein Anteil vom Schritt davor");
    expect(words(markup)).toContain("Anteil nicht bekannt");
  });

  it("is one list without doors, and names no door", () => {
    const markup = html({ doors: undefined });
    expect(count(markup, "funnel-river-name")).toBe(0);
    expect(count(markup, "funnel-river-step")).toBe(2);
  });

  it("marks one step: its words, and by its door where two have a step of that key", () => {
    const markup = html({
      mark: { door: "store", step: "downloads", tone: "danger", note: "21 % darunter" },
    });
    expect(count(markup, "funnel-river-step-mark")).toBe(1);
    expect(markup).toContain("text-danger");
    expect(words(markup)).toContain("Schwächster Schritt: Downloads (App Store), 21 % darunter");
  });

  it("names what came through no door only where the caller has a word for it", () => {
    expect(words(html())).not.toContain("Sonstige");
    expect(words(html({ words: { rest: "Sonstige" }, locale: "de-DE" }))).toContain("900 Sonstige");
  });

  it("repeats a remark at its foot, by the step's name, for a narrow figure", () => {
    expect(words(html())).toContain("Downloads (App Store): Ohne erneute Downloads");
    // Beside one column of figures there is room for it at every width.
    expect(count(html({ doors: [doors[1]!] }), "funnel-river-notes")).toBe(0);
  });

  it("says of a door that leads elsewhere that it is not counted", () => {
    const apart = [doors[0]!, { ...doors[1]!, joins: false }];
    expect(words(html({ doors: apart }))).toContain("App Store (nicht in Gemeinsam gezählt)");
  });

  it("makes its names headings of a level, and links the steps that lead somewhere", () => {
    expect(html({ level: 3 })).toContain("<h3");
    expect(html()).toMatch(/<a [^>]*href="\/downloads"/);
  });

  it("hides the water from assistive tech", () => {
    expect(html()).toMatch(/aria-hidden="true" data-slot="funnel-river-course"/);
  });

  it("speaks English under an English provider", () => {
    const markup = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <FunnelRiver aria-label="Funnel" doors={doors} data={data} />
      </LocaleProvider>,
    );
    expect(words(markup)).not.toMatch(/Eingang|Gemeinsam|vom Schritt/);
    const apart = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <FunnelRiver
          aria-label="Funnel"
          data={[
            { name: "Shown", value: null },
            { name: "Clicked", value: 12, width: 0.23 },
            { name: "Ordered", value: 2 },
          ]}
        />
      </LocaleProvider>,
    );
    expect(words(apart)).toContain("Shown not known");
    expect(words(apart)).toContain("23% of the usual");
    expect(words(apart)).toContain("Where a share of the usual is given");
  });

  it("writes a small rate with the decimals it needs, and never as nought", () => {
    const rate = (value: number) => {
      const data = [
        { name: "Gezeigt", value: 1_000_000 },
        { name: "Geklickt", value },
      ];
      const [, after] = html({ doors: [], data }).split('data-slot="funnel-river-step-rate"');
      return words(`<i ${after}`).split(" vom Schritt")[0];
    };
    expect(rate(800)).toBe("0,08 %");
    expect(rate(37_000)).toBe("3,7 %");
    expect(rate(380_000)).toBe("38 %");
    expect(rate(20)).toBe("&lt; 0,01 %");
    expect(rate(0)).toBe("0 %");
  });

  it("holds a list in a remark: only elements that may hold one stand around it", () => {
    const list = (
      <ul>
        <li>Ohne erneute Downloads</li>
      </ul>
    );
    const [web, store] = doors as [(typeof doors)[0], (typeof doors)[0]];
    const step = { key: "page", name: "Produktseite", value: 3_000, remark: list };
    const markup = html({ doors: [web, { ...store, data: [step] }] });
    const around: string[][] = [];
    const open: string[] = [];
    for (const [, close, tag, , alone] of markup.matchAll(
      /<(\/?)([a-z][a-z0-9]*)([^>]*?)(\/?)>/g,
    )) {
      if (close) open.splice(open.lastIndexOf(tag!), 1);
      else {
        if (tag === "ul" && open.length > 0) around.push([...open]);
        if (!alone) open.push(tag!);
      }
    }
    // In the step's column and at the foot, after the foot's own list.
    const remarks = around.filter((tags) => tags.includes("li"));
    expect(remarks).toHaveLength(2);
    for (const tags of remarks) {
      expect(tags).not.toContain("span");
      expect(tags).not.toContain("p");
    }
  });

  const flow = (data: FunnelRiverProps["data"], props: Partial<FunnelRiverProps> = {}) =>
    html({ doors: [], data, ...props });

  it("says a word for a count nobody knows, and no share of it", () => {
    const markup = flow([
      { name: "Angesehen", value: 900 },
      { name: "Ausgesucht", value: null, remark: "Die Quelle antwortet nicht" },
      { name: "Bestellt", value: 30 },
    ]);
    expect(count(markup, "funnel-river-step-unknown")).toBe(1);
    expect(count(markup, "funnel-river-step-count")).toBe(2);
    expect(count(markup, "funnel-river-step-rate")).toBe(0);
    expect(words(markup)).toContain("Ausgesucht nicht bekannt Die Quelle antwortet nicht");
    // The step after it has a count and no share; for the unknown one that goes without saying.
    expect(words(markup).match(/Anteil nicht bekannt/g)).toHaveLength(1);
  });

  it("lets a step have a word of its own for that", () => {
    const steps = [{ name: "Ausgesucht", value: null, figure: "zu wenige" }];
    expect(words(flow(steps))).toBe("Ausgesucht zu wenige");
    const own = flow([{ name: "Ausgesucht", value: null }], { words: { unknown: "ausstehend" } });
    expect(words(own)).toBe("Ausgesucht ausstehend");
  });

  it("keeps the count, or the word, where the figure is none", () => {
    for (const figure of [null, false, undefined]) {
      expect(words(flow([{ name: "Bestellt", value: 41, figure }]))).toMatch(/^Bestellt 41/);
      expect(words(flow([{ name: "Bestellt", value: null, figure }]))).toBe(
        "Bestellt nicht bekannt",
      );
    }
  });

  it("shows a figure in place of the count of a step that counts nobody", () => {
    const markup = flow([
      { name: "Ausgesucht", value: 80 },
      { name: "An der Kasse", value: false, figure: "48 s" },
      { name: "Bezahlt", value: 60 },
      { name: "Bestellt", value: 6 },
    ]);
    expect(words(markup)).toContain("An der Kasse 48 s kein Anteil vom Schritt davor");
    // After it a new count starts; the one after that is a share again.
    expect(count(markup, "funnel-river-step-rate")).toBe(1);
    expect(words(markup)).toContain("10 % vom Schritt davor");
    expect(count(flow([{ name: "Im Regal", value: false }]), "funnel-river-step-figure")).toBe(0);
  });

  it("says what a width is that is no count: by the step, and under the river", () => {
    const steps = [
      { name: "Angesehen", value: 900, width: 1 },
      { name: "Ausgesucht", value: 12, width: 0.23 },
    ];
    const markup = flow(steps);
    expect(words(markup)).toContain("23 % des Üblichen");
    expect(words(markup)).toContain("Die Breite zeigt den Anteil am Üblichen, nicht die Anzahl.");
    // A full river shows that itself; it is said to who does not see it.
    expect(markup).toMatch(/class="[^"]*sr-only[^"]*">100\s% des Üblichen/);
    const among = flow([...steps, { name: "Bestellt", value: 2 }]);
    expect(words(among)).toContain(
      "Steht ein Anteil am Üblichen dabei, zeigt die Breite ihn und nicht die Anzahl.",
    );
    // Beside counts a full width would read as the largest of them: there everyone gets its share.
    expect(among).not.toMatch(/sr-only[^"]*">100\s% des Üblichen/);
    expect(words(among)).toContain("100 % des Üblichen");
    // Where every width is full, no bed shows what they are held against.
    for (const data of [[steps[0]!], [steps[0]!, { ...steps[1]!, width: 1.4 }]]) {
      expect(flow(data)).not.toMatch(/sr-only[^"]*">100\s% des Üblichen/);
      expect(words(flow(data))).toContain("100 % des Üblichen");
    }
    // Of none there is an empty bed, and the count says 0 already.
    const empty = flow([...steps, { name: "Bestellt", value: 0, width: 0 }]);
    expect(empty).toMatch(/sr-only[^"]*">0\s% des Üblichen/);
    expect(count(flow([{ name: "Angesehen", value: 900 }]), "funnel-river-width")).toBe(0);
  });

  it("names the step a rate is of, where the one before it has no count", () => {
    const steps = (value: null | false) => [
      { name: "Ausgesucht", value: 840 },
      { name: "An der Kasse", value, figure: "48 s" },
      { name: "Bestellt", value: 610, rate: 0.73 },
      { name: "Behalten", value: 61 },
    ];
    // Nobody is counted at the till, so it is a share of those before it.
    expect(words(flow(steps(false)))).toContain("73 % von „Ausgesucht“");
    // One that is not known was reached by some all the same: that is what a rate is of.
    expect(words(flow(steps(null)))).toContain("73 % von „An der Kasse“");
    expect(words(flow(steps(false)))).toContain("10 % vom Schritt davor");
    expect(words(flow(steps(false), { rate: "first" }))).toContain("73 % vom ersten Schritt");
    // The first one listed counts nobody: the first that does is meant, and named.
    const dryFirst = words(
      flow(
        [
          { name: "Geladen", value: false, figure: "1,8 s" },
          { name: "Angesehen", value: 400 },
          { name: "Ausgesucht", value: 200 },
          { name: "Bestellt", value: 40 },
        ],
        { rate: "first" },
      ),
    );
    expect(dryFirst).toContain("50 % von „Angesehen“");
    expect(dryFirst).toContain("10 % von „Angesehen“");
    expect(dryFirst).not.toContain("vom ersten Schritt");
    expect(words(flow(steps(false), { words: { rateOf: (step) => `aus ${step}` } }))).toContain(
      "73 % aus Ausgesucht",
    );
    const markup = flow(steps(false));
    const seen = [...markup.matchAll(/data-slot="funnel-river-step-rate-of"( class="sr-only")?/g)];
    expect(seen.map(([, hidden]) => hidden === undefined)).toEqual([true, false]);
    const english = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <FunnelRiver
          data={[
            { name: "Basket", value: 840 },
            { name: "Till", value: false, figure: "48 s" },
            { name: "Ordered", value: 610, rate: 0.73 },
          ]}
        />
      </LocaleProvider>,
    );
    expect(words(english)).toContain("73% of “Basket”");
  });

  it("sets those words towards the river, as all else in a door before it", () => {
    const data = [
      { name: "Aufrufe der Produktseite", value: 840 },
      { name: "An der Kasse", value: false, figure: "48 s" },
      { name: "Bestellt", value: 610, rate: 0.73 },
    ] as const;
    const markup = html({
      doors: [
        { key: "web", name: "Website", data },
        { key: "catalogue", name: "Katalog", data },
      ],
      data: [{ name: "Alle", value: 1_220 }],
    });
    const rates = [...markup.matchAll(/data-slot="funnel-river-step-rate" class="([^"]*)"/g)];
    expect(rates.map(([, classes]) => classes!.split(" ").includes("text-end"))).toEqual([
      true,
      false,
    ]);
  });

  it("has no river where nothing is known, and keeps it where nothing was counted so far", () => {
    const course = "funnel-river-course";
    const unknown = { value: null, name: "Angesehen" };
    expect(count(flow([unknown, { ...unknown, name: "Bestellt" }]), course)).toBe(0);
    expect(count(flow([unknown, { name: "Bestellt", value: 3 }]), course)).toBe(1);
    expect(count(flow([{ name: "Angesehen", value: 0 }]), course)).toBe(1);
    // A share of none is an empty bed.
    expect(count(flow([unknown, { name: "Bestellt", value: 0, width: 0 }]), course)).toBe(1);
  });

  it("takes the caller's words for it", () => {
    const steps = [{ name: "Ausgesucht", value: 12, width: 0.23 }];
    const markup = flow(steps, {
      words: { usual: "vom Vorjahr", width: "Die Breite zeigt den Vergleich mit dem Vorjahr." },
    });
    expect(words(markup)).toContain("23 % vom Vorjahr");
    expect(words(markup)).toContain("Die Breite zeigt den Vergleich mit dem Vorjahr.");
    expect(count(flow(steps, { words: { usual: "" } }), "funnel-river-step-width")).toBe(0);
  });

  it("lets a step say its share itself, or say none", () => {
    const steps = [
      { name: "Zugestellt", value: 900, width: 1 },
      { name: "Geöffnet", value: 200, width: 0.6 },
      { name: "Angeklickt", value: 3, width: 1, usual: "" },
      { name: "Bestellt", value: 1, width: 0.25, usual: "des Vorjahrs" },
    ];
    const markup = flow(steps);
    expect(count(markup, "funnel-river-step-width")).toBe(3);
    expect(words(markup)).toContain("60 % des Üblichen");
    expect(words(markup)).toContain("25 % des Vorjahrs");
    // A full one is seen as well where it is a share of something else than the rest.
    const full = flow([...steps, { name: "Behalten", value: 1, width: 1, usual: "des Vorjahrs" }]);
    expect(words(full)).toContain("100 % des Vorjahrs");
    expect(full).not.toMatch(/sr-only[^"]*">100\s% des Vorjahrs/);
    // The step's own goes before the river's words, which may be none.
    const own = flow(steps, { words: { usual: "" } });
    expect(count(own, "funnel-river-step-width")).toBe(1);
    expect(words(own)).toContain("25 % des Vorjahrs");
  });

  it("says the word for an unknown figure of a step that counts nobody, which stays dry", () => {
    const steps = (read: Partial<FunnelRiverProps["data"][number]>) => [
      { name: "Zugestellt", value: 400 },
      { name: "Gelesen", value: false as const, ...read },
      { name: "Angeklickt", value: 160 },
    ];
    const markup = flow(steps({ unknown: true }));
    expect(count(markup, "funnel-river-step-unknown")).toBe(1);
    expect(words(markup)).toContain("Gelesen nicht bekannt kein Anteil vom Schritt davor");
    // It is no bed: nobody was counted there, so there is none to be unknown.
    expect(markup).not.toContain('data-slot="funnel-river-bed"');
    expect(words(flow(steps({ unknown: true, figure: "zu wenige" })))).toContain(
      "Gelesen zu wenige kein Anteil",
    );
    const own = flow(steps({ unknown: true }), { words: { unknown: "ausstehend" } });
    expect(words(own)).toContain("Gelesen ausstehend");
    // One that is known is no word, and one with neither says nothing, as before.
    const known = flow(steps({ figure: "48 s" }));
    expect(count(known, "funnel-river-step-unknown")).toBe(0);
    expect(count(known, "funnel-river-step-figure")).toBe(1);
    expect(words(flow(steps({ figure: null })))).toContain("Gelesen kein Anteil");
    // A count is a count, whatever stands beside it.
    const counted = flow([{ name: "Zugestellt", value: 400, unknown: true }]);
    expect(count(counted, "funnel-river-step-count")).toBe(1);
    expect(count(counted, "funnel-river-step-unknown")).toBe(0);
  });

  it("writes a step's rate with as many decimals as it says", () => {
    const rate = (value: number, rateDecimals?: number) =>
      words(
        flow([
          { name: "Gezeigt", value: 10_000 },
          { name: "Geklickt", value, rateDecimals },
        ]),
      );
    expect(rate(211)).toContain("2,1 % vom Schritt davor");
    expect(rate(211, 2)).toContain("2,11 % vom Schritt davor");
  });

  it("gives an empty label no place, so what follows stands right after the rate", () => {
    const steps = [
      { name: "Gezeigt", value: 900, width: 1 },
      { name: "Geklickt", value: 30, width: 0.4, rateChange: "der Gezeigten" },
      { name: "An der Kasse", value: false as const, figure: "48 s" },
      { name: "Bestellt", value: 12, rate: 0.4 },
    ];
    const markup = flow(steps, { rateLabels: { previous: "", first: "" } });
    // The one left names its step: that is said where a rate would else be read as another's.
    expect(count(markup, "funnel-river-step-rate-of")).toBe(1);
    expect(words(markup)).toContain("3,3 % der Gezeigten");
    expect(words(markup)).toContain("40 % von „Geklickt“");
    expect(count(flow(steps), "funnel-river-step-rate-of")).toBe(2);
  });

  it("takes no step off the scale where all count the same thing", () => {
    const stock = [
      { name: "Im Lager", value: 1_284 },
      { name: "Geprüft", value: 171 },
      { name: "Repariert", value: 96 },
      { name: "Verkauft", value: 22 },
    ];
    expect(count(flow(stock), "funnel-river-break")).toBe(1);
    expect(count(flow(stock, { oneScale: true }), "funnel-river-break")).toBe(0);
  });

  it("stays light: its markup is a fraction of what outlines of points would be", () => {
    expect(html().length).toBeLessThan(60_000);
  });
});
