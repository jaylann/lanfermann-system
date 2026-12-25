import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Masked } from "@/components/masked/masked";
import { LocaleProvider } from "@/locale/locale";

import { FunnelRiver, type FunnelRiverProps } from "./funnel-river";
import { choir, lessons, lost, tools, trees, usual } from "./river-across-data";

const html = (props: Partial<FunnelRiverProps> = {}) =>
  renderToStaticMarkup(
    <FunnelRiver direction="across" aria-label="Fundsachen" {...lost} {...props} />,
  );
/**
 * One of the figures in the markup: the one that runs across, the one that does so in a narrower
 * place, or the one that runs down.
 */
const all = ["wide", "close", "down"] as const;
type Figure = (typeof all)[number];
const figure = (markup: string, which: Figure) =>
  markup
    .split(/(?=<div data-slot="funnel-river-(?:wide|close|down)")/)
    .find((part) => part.startsWith(`<div data-slot="funnel-river-${which}"`)) ?? "";
/** Those that are shown in a place so many px wide, as CSS reads their classes. */
const shownAt = (markup: string, wide: number) =>
  all.filter((which) => {
    const [, own = ""] = /class="([^"]*)"/.exec(figure(markup, which)) ?? [];
    const turns = [...own.matchAll(/@min-\[([\d.]+)rem\]\/river:(grid|hidden)/g)]
      .map(([, from, is]) => ({ from: Number(from) * 16, is }))
      .toSorted((a, b) => a.from - b.from);
    const last = turns.findLast(({ from }) => from <= wide);
    return own !== "" && (last ? last.is === "grid" : !own.split(" ").includes("hidden"));
  });
/** The words of the markup, as they are read one after the other. */
const words = (markup: string) =>
  markup
    .replace(/<[^>]*>/g, " ")
    .replace(/[\s\u00a0\u202f]+/g, " ")
    .trim();
const count = (markup: string, slot: string) => markup.split(`data-slot="${slot}"`).length - 1;

describe("a river that runs across", () => {
  it("is a group with a list of doors, one of steps and one of what the last falls into", () => {
    const markup = html();
    expect(markup).toContain('role="group"');
    expect(markup).toContain('aria-label="Fundsachen"');
    for (const which of all) {
      const one = figure(markup, which);
      expect(one).toContain('aria-label="Eingänge"');
      expect(count(one, "funnel-river-door")).toBe(5);
      expect(count(one, "funnel-river-step")).toBe(4);
      expect(count(one, "funnel-river-end")).toBe(5);
      expect(count(one, "funnel-river-loss")).toBe(3);
    }
  });

  it("has every figure in the page, and no id twice", () => {
    const ids = [...html().matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, id] of html().matchAll(/aria-labelledby="([^"]+)"/g)) expect(ids).toContain(id);
  });

  it("shows one figure at a time, whatever its place is", () => {
    for (const flow of [lost, trees, tools, choir, usual, lessons]) {
      const markup = html({ doors: [], ends: undefined, ...flow });
      const shown = Array.from({ length: 110 }, (_, at) => shownAt(markup, 200 + at * 16));
      expect(shown.every((figures) => figures.length === 1)).toBe(true);
      // Wider, it never goes back to the one for a narrower place.
      expect([...new Set(shown.flat())]).toEqual(["down", "close", "wide"]);
    }
  });

  it("still runs across beside an opened pane, closer than on a page", () => {
    // Five steps with reasons and notes; four with a door for each district and what they fall into.
    for (const flow of [{ ...lessons, doors: [], ends: undefined }, lost]) {
      const markup = html(flow);
      expect(shownAt(markup, 1280)).toEqual(["wide"]);
      expect(shownAt(markup, 1000)).toEqual(["close"]);
      expect(shownAt(markup, 700)).toEqual(["close"]);
      expect(shownAt(html({ ...flow, defaultSelected: null }), 700)).toEqual(["close"]);
      expect(shownAt(markup, 390)).toEqual(["down"]);
    }
  });

  it("does so with its amounts hidden as well, which are elements and no text", () => {
    const hidden = <Masked masked>3 Tage</Masked>;
    const ends = {
      ...lost.ends,
      figure: hidden,
      data: lost.ends!.data.map((end) => ({ ...end, figure: hidden })),
    };
    expect(shownAt(html({ ends, defaultSelected: null }), 710)).toEqual(["close"]);
  });

  it("runs across as before from the width its words have room at", () => {
    // What each needed before there was a closer form.
    for (const [flow, from] of [
      [lost, 1080],
      [trees, 1080],
      [tools, 960],
      [choir, 800],
      [usual, 480],
    ] as const) {
      const markup = html({ doors: [], ends: undefined, ...flow, defaultSelected: null });
      expect(shownAt(markup, from)).toEqual(["wide"]);
      expect(shownAt(markup, from - 1)).toEqual(["close"]);
    }
  });

  it("always runs down where its words need more room than any page has", () => {
    const steps = Array.from({ length: 24 }, (_, at) => ({
      name: `Zwischenstand ${at + 1}`,
      value: 900 - at * 30,
      left: ["zurückgezogen", "nicht erreichbar", "abgelehnt"].map((name) => ({ name, value: 10 })),
    }));
    const markup = html({ data: steps, doors: [], ends: undefined });
    expect(markup).not.toContain("funnel-river-wide");
    expect(markup).not.toContain("funnel-river-close");
    expect(markup).not.toContain("/river:hidden");
    expect(count(markup, "funnel-river-down")).toBe(1);
  });

  it("says who left as what is missing, and who waits as a count", () => {
    for (const which of all) {
      const said = words(figure(html(), which));
      expect(said).toMatch(/\u22122\.030.*ohne Hinweis|ohne Hinweis.*\u22122\.030/);
      expect(said).not.toContain("\u221230");
    }
    expect(html()).toContain('aria-label="Nach „Abgegeben“ nicht weiter"');
  });

  it("says a share with the step it is the share until", () => {
    for (const which of ["wide", "close"] as const)
      expect(words(figure(html(), which))).toContain("38 % bis „Besitzer gefunden“");
    expect(words(figure(html(), "down"))).toContain("38 % weiter bis „Besitzer gefunden“");
    expect(words(html({ rate: "first" }))).toContain("23 % vom ersten Schritt bis „Abgeholt“");
  });

  it("says of a door how many of it went on, and where to", () => {
    expect(words(figure(html(), "wide"))).toContain("1.040 18 % bis „Besitzer gefunden“");
  });

  it("names the rest without a reason a loss of its own", () => {
    const markup = html({ ...tools, doors: [], ends: undefined });
    expect(words(figure(markup, "wide"))).toContain("\u2212209 nicht weiter");
    expect(words(figure(markup, "down"))).toContain("nicht weiter \u2212209");
    const silent = html({ ...tools, doors: [], ends: undefined, words: { gone: "" } });
    expect(words(figure(silent, "wide"))).toContain("\u2212209");
    expect(words(silent)).not.toContain("nicht weiter");
    // The first step after „rate: false“ starts a new count: nobody is missed there.
    expect(words(markup)).not.toContain("\u22121.370");
  });
});

describe("a step nobody has counted, across", () => {
  it("says its word once over all of a stretch, and at each step to who listens", () => {
    const wide = figure(html(trees), "wide");
    const cells = [...wide.matchAll(/data-slot="funnel-river-step-figures"[^>]*class="([^"]*)"/g)];
    expect(cells.filter(([, list]) => list!.split(" ").includes("sr-only"))).toHaveLength(1);
    expect(wide.split("zählt ab April")).toHaveLength(3);
    expect(words(figure(html(trees), "down"))).toContain("Geprüft , Gelagert zählt ab April");
  });

  it("says over it what share of the step before came out behind", () => {
    for (const which of all) {
      expect(words(figure(html(trees), which))).toContain("85 % von „Bestellt“");
    }
  });

  it("says a share that is known without its count, and what stands beside the second word", () => {
    const data = [
      { name: "Verschickt", value: 200 },
      { name: "Geöffnet", value: null, rate: 0.7, rateChange: "+3" },
      { name: "Geantwortet", value: 60 },
    ];
    for (const which of all) {
      const said = words(figure(html({ data, doors: [], ends: undefined }), which));
      expect(said).toMatch(/70 %.*\+3.*30 % von „Verschickt“/);
    }
    const twice = [
      data[0]!,
      { name: "Geprüft", value: null },
      { name: "Gelagert", value: null, detail: "je 3 €" },
      data[2]!,
    ];
    const wide = figure(html({ data: twice, doors: [], ends: undefined }), "wide");
    expect(wide).not.toMatch(/data-slot="funnel-river-step-figures"[^>]*sr-only/);
    expect(words(figure(html({ data: twice, doors: [], ends: undefined }), "down"))).toContain(
      "je 3 €",
    );
  });

  it("begins a new count after it where it says that it does so itself", () => {
    const data = [
      { name: "Gelesen", value: 100 },
      { name: "Vorbeigekommen", value: null, rate: false as const },
      { name: "Geblieben", value: 50 },
    ];
    const markup = html({ data, doors: [], ends: undefined });
    expect(words(markup)).not.toMatch(/50 %|nicht weiter/);
    expect(count(markup, "funnel-river-loss")).toBe(0);
  });

  it("is what a share handed in to the next step is of", () => {
    const [read, came, stayed] = ["Gelesen", "Vorbeigekommen", "Geblieben"];
    const after = [
      { name: read, value: 100 },
      { name: came, value: null },
      { name: stayed, value: 50, rate: 0.7 },
    ];
    for (const data of [after, after.slice(1)]) {
      const said = words(html({ data, doors: [], ends: undefined }));
      expect(said).toContain("70 % von „Vorbeigekommen“");
    }
  });

  it("draws a dashed bed and dashed streams, and no water", () => {
    const wide = figure(html(trees), "wide");
    expect(count(wide, "funnel-river-bed")).toBe(1);
    expect(count(wide, "funnel-river-waiting")).toBeGreaterThan(1);
  });

  it("names who left at it with those who left at the next one, and the rest once", () => {
    const data = [
      { name: "Gesät", value: 100 },
      { name: "Pikiert", value: null, left: [{ name: "vertrocknet", value: 10 }] },
      { name: "Gesetzt", value: 60, left: [{ name: "vertrocknet", value: 20 }] },
      { name: "Geerntet", value: 50 },
    ];
    for (const which of all) {
      const one = figure(html({ data, doors: [], ends: undefined }), which);
      expect(count(one, "funnel-river-losses")).toBe(2);
      expect(count(one, "funnel-river-loss")).toBe(4);
      expect(words(one).match(/vertrocknet/g)).toHaveLength(2);
      // 100 less 60 are 40, of which 30 are named; then 60 less 50.
      expect(words(one).match(/\u221210/g)).toHaveLength(3);
    }
    // Nobody is counted after it: who left is still said.
    const open = [data[0]!, data[1]!, { ...data[1]!, name: "Gesetzt" }];
    const wide = figure(html({ data: open, doors: [], ends: undefined }), "wide");
    expect(count(wide, "funnel-river-loss")).toBe(2);
  });

  it("has no share of nought while some may still go on", () => {
    const data = [
      { name: "Eingeladen", value: 40 },
      { name: "Zugesagt", value: 0, left: [{ name: "offen", value: 40, waits: true }] },
    ];
    const open = words(html({ data, doors: [], ends: undefined }));
    expect(open).toContain("Anteil nicht bekannt");
    expect(open).not.toContain("0 %");
    const over = [data[0]!, { name: "Zugesagt", value: 0 }];
    expect(words(html({ data: over, doors: [], ends: undefined }))).toContain("0 %");
  });
});

describe("the colours of a river across", () => {
  const faults = (markup: string) =>
    markup.match(/funnel-river-section"[^>]*data-fault="warning"/g)?.length ?? 0;

  it("are grey when left out, and the river's own as an option", () => {
    expect(html()).toContain('data-tone="neutral"');
    expect(html({ tone: "accent" })).toContain('data-tone="accent"');
    // Running down it keeps the tone it had.
    expect(html({ direction: "down" })).toContain('data-tone="accent"');
    expect(html({ direction: undefined })).toContain('data-tone="accent"');
  });

  it("leave a fault its sign in either", () => {
    const sign = 'text-warning"';
    expect(html(trees).split(sign).length).toBe(
      html({ ...trees, tone: "accent" }).split(sign).length,
    );
    expect(html(trees).split(sign).length).toBeGreaterThan(1);
    expect(faults(html(trees))).toBe(faults(html({ ...trees, tone: "accent" })));
  });
});

describe("the ways that can be chosen", () => {
  const pressed = (markup: string, is: boolean) => markup.split(`aria-pressed="${is}"`).length - 1;

  it("are keys only where somebody listens or one is chosen", () => {
    expect(html()).not.toContain("<button");
    for (const props of [
      { selected: null },
      { defaultSelected: "owner" },
      { onSelectedChange: () => {} },
    ]) {
      const markup = html(props);
      // Three ways, in each of the three figures.
      expect(pressed(markup, true) + pressed(markup, false)).toBe(9);
    }
  });

  it("light the one chosen, by the step it leads into", () => {
    const markup = html({ selected: "owner" });
    expect(pressed(markup, true)).toBe(3);
    expect(markup).toMatch(/data-step="step 0"[^>]*data-chosen="true"/);
    expect(pressed(html({ selected: "nowhere" }), true)).toBe(0);
  });
});

describe("what else a river across says", () => {
  it("names a door that does not join, and who came through none", () => {
    const markup = html({ ...choir, ends: undefined, words: { rest: "ohne Angabe" } });
    expect(words(markup)).toContain("Straßenfest 88 nicht mitgezählt");
    // While a door is not known, nobody can say who came through none.
    expect(words(markup)).toContain("nicht bekannt");
    expect(words(markup)).not.toContain("ohne Angabe");
    const known = { ...choir, doors: choir.doors!.slice(1), ends: undefined };
    expect(words(html({ ...known, words: { rest: "ohne Angabe" } }))).toContain("36 ohne Angabe");
    expect(markup).toContain('href="#newsletter"');
  });

  it("draws a seam only between streams that have water", () => {
    // Of the four doors one is not known and one does not join: two streams meet once.
    for (const which of all) expect(count(figure(html(choir), which), "funnel-river-seam")).toBe(1);
  });

  it("opens a last step whose width is no count into parts of that width", () => {
    const ends = { data: [90, 43].map((value) => ({ name: `Teil ${value}`, value })) };
    const data = [
      { name: "Geöffnet", value: 1480, width: 1 },
      { name: "Gekauft", value: 133, width: 0.35 },
    ];
    for (const which of all) {
      const one = figure(html({ data, doors: [], ends }), which);
      expect(one.match(/funnel-river-section" data-step="end/g)).toHaveLength(2);
    }
  });

  it("says in one sentence that a width is no count", () => {
    const markup = html({ ...usual, doors: [], ends: undefined });
    expect(count(markup, "funnel-river-width")).toBe(1);
    expect(words(markup)).toContain("62 % des Üblichen");
    expect(count(html(), "funnel-river-width")).toBe(0);
  });

  it("speaks the language it stands in", () => {
    const markup = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <FunnelRiver direction="across" {...trees} ends={{ data: trees.ends!.data }} />
      </LocaleProvider>,
    );
    expect(markup).toContain('aria-label="Entries"');
    expect(markup).toContain('aria-label="In the end"');
    expect(markup).toContain("Did not go on after “Bestellt”");
    expect(words(markup)).toContain("56% went on as far as “Angewachsen”");
  });

  it("draws nothing for a flow without steps, and keeps its props off the element", () => {
    expect(() => html({ data: [], doors: [], ends: undefined })).not.toThrow();
    const down = html({ direction: "down", height: 120, defaultSelected: "owner" });
    const root = (markup: string) => /^<div[^>]*>/.exec(markup)![0];
    expect(root(down)).not.toMatch(/ (?:height|direction|ends|selected|defaultselected)=/i);
    expect(root(html({ oneScale: true, level: 3 }))).not.toMatch(/ (?:onescale|level)=/i);
  });
});
