import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";
import { de } from "@/locale/messages";

import { RateChart, type RateChartProps, type RateChartWords } from "./rate-chart";
import { events, holes, months, parcels, parcelsBefore, repairs, shop, sparse } from "./story-data";

const draw = (props: Partial<RateChartProps> = {}, wrap = (node: ReactNode) => node) =>
  renderToStaticMarkup(
    wrap(<RateChart label="Bestellquote" data={shop} of="Besuchen" {...props} />),
  );

/** The text of some markup, its narrow spaces as plain ones. */
const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|[\u00a0\u202f]/g, " ")
    .trim();
const answer = (html: string) =>
  [
    ...(/data-slot="rate-chart-answer"[^>]*>(.*?)<\/ul>/.exec(html)?.[1] ?? "").matchAll(
      /<li.*?<\/li>/g,
    ),
  ].map(([item]) => plain(item));
const rows = (html: string) =>
  [...html.matchAll(/<tr>.*?<\/tr>/g)].map(([row]) =>
    [...row.matchAll(/<(td|th)[^>]*>(.*?)<\/\1>/g)].map(([, , cell]) => plain(cell!)),
  );
const count = (html: string, slot: string) =>
  html.split(`data-slot="rate-chart-${slot}"`).length - 1;

describe("the answer over a rate", () => {
  it("counts what stands out, and names what it is held against", () => {
    expect(answer(draw())).toEqual([
      "2 klar höher",
      "2 klar niedriger",
      "8 im Rahmen des Zufalls",
      "7,8 % üblich",
    ]);
  });

  it("names only what is drawn", () => {
    expect(answer(draw({ data: holes, incomplete: true }))).toEqual([
      "1 klar höher",
      "3 klar niedriger",
      "4 im Rahmen des Zufalls",
      "7,5 % üblich",
      "1 läuft noch",
      "1 zu wenige gezählt",
      "2 nicht bekannt",
    ]);
  });

  it("gives a stretch still being counted no verdict, but the colour it is drawn in", () => {
    const html = draw({ data: shop.slice(0, 4), usual: 0.078, incomplete: true });
    expect(answer(html)).toEqual([
      "1 klar höher",
      "2 im Rahmen des Zufalls",
      "7,8 % üblich",
      "1 läuft noch",
    ]);
    expect(html).toMatch(
      /style="stroke:var\(--lf-success\)"><circle[^>]*stroke-dasharray="5\.8 4\.2"/,
    );
  });

  it("is said in the provider's language, or in the caller's words", () => {
    const english = draw({}, (node) => <LocaleProvider locale="en">{node}</LocaleProvider>);
    expect(answer(english)[0]).toBe("2 clearly higher");
    expect(answer(english)[3]).toBe("7.8% usual");
    expect(answer(draw({ words: { usual: "im Vorjahr" }, usual: 0.09 }))[2]).toBe(
      "9,0 % im Vorjahr",
    );
  });
});

describe("a second level", () => {
  const target = { value: 0.1, label: "Ziel" };

  it("is named in the answer after the usual, and judges nothing", () => {
    const html = draw({ target });
    expect(answer(html)).toEqual([...answer(draw()), "10,0 % Ziel"]);
    expect(count(html, "target")).toBe(1);
    expect(rows(html)).toEqual(rows(draw()));
    // The scale already holds it, so nothing of the course moves.
    const paths = (one: string) => one.match(/ d="[^"]+"/g);
    expect(paths(html)).toEqual(paths(draw()));
    expect(paths(draw({ target: { ...target, value: 0.2 } }))).not.toEqual(paths(draw()));
  });

  it("is hidden with the others, left out where it is no rate, and with no course", () => {
    const masked = draw({ target, masked: true });
    expect(plain(masked)).not.toContain("10,0 %");
    expect(answer(masked).at(-1)).toContain("Ausgeblendet Ziel");
    expect(draw({ target: { value: 9, label: "Ziel" } })).toBe(draw());
    expect(count(draw({ target, data: sparse }), "target")).toBe(0);
    expect(plain(draw({ target, data: shop.slice(0, 1) }))).toBe(
      "8,1 %Noch nichts zum Vergleichen",
    );
  });
});

describe("the table behind a rate", () => {
  it("says of every stretch its share, what it means and what it was counted on", () => {
    const [head, first, , , fourth] = rows(draw({ markers: events }));
    expect(head).toEqual(["Zeitraum", "Anteil", "Gegenüber üblich", "Gezählt", "Ereignisse"]);
    expect(first!.slice(0, 4)).toEqual([
      "19. Jan. – 15. Feb. 2026",
      "8,1 %",
      "im Rahmen des Zufalls",
      "52 von 640 Besuchen",
    ]);
    expect(first![4]).toContain("Presse: Interview im Lokalradio");
    expect(fourth!.slice(1, 4)).toEqual(["10,6 %", "klar höher", "96 von 905 Besuchen"]);
  });

  it("keeps a stretch that is only set off out of what happened", () => {
    const period = {
      at: "2026-02-20",
      until: "2026-04-05",
      label: "Zeitraum der Rechnung",
      href: "#rechnung",
      flag: false,
    };
    const alone = rows(draw({ markers: [period] }));
    expect(alone[0]!.slice(4)).toEqual(["Weitere Angaben"]);
    expect(alone.slice(1, 5).map((row) => row[4])).toEqual([
      "",
      "Zeitraum der Rechnung",
      "Zeitraum der Rechnung",
      "",
    ]);
    // Its link is in the table still, where Enter on the stretch finds it.
    expect(draw({ markers: [period] })).toContain('href="#rechnung"');

    const among = rows(draw({ markers: [period, { at: "2026-02-25", label: "Interview" }] }));
    expect(among[0]!.slice(4)).toEqual(["Weitere Angaben", "Ereignisse"]);
    expect(among[2]!.slice(4)).toEqual(["Zeitraum der Rechnung", "Interview"]);
    expect(among[3]!.slice(4)).toEqual(["Zeitraum der Rechnung", ""]);
  });

  it("keeps nought, not known, too few and still being counted apart", () => {
    const table = rows(draw({ data: holes, incomplete: true }));
    expect(table[2]!.slice(1)).toEqual(["–", "nicht bekannt", "–"]);
    expect(table[5]!.slice(1)).toEqual(["22,2 %", "zu wenige gezählt", "2 von 9 Besuchen"]);
    expect(table[8]!.slice(1)).toEqual(["0 %", "klar niedriger", "0 von 164 Besuchen"]);
    expect(table[12]![0]).toBe("23. Nov. – 20. Dez. 2026, läuft noch");
  });

  it("words counts that are no share as such, and as a share with nothing said", () => {
    const wheels = { data: repairs, of: "Rädern", share: false };
    const [head, first, , , , fifth] = rows(draw(wheels));
    expect(head).toEqual(["Zeitraum", "Quote", "Gegenüber üblich", "Gezählt"]);
    expect(first!.slice(1)).toEqual(["109,3 %", "im Rahmen des Zufalls", "129 bei 118 Rädern"]);
    expect(fifth!.slice(1)).toEqual(["167,1 %", "klar höher", "234 bei 140 Rädern"]);
    const english = rows(
      draw({ ...wheels, of: "bicycles" }, (node) => (
        <LocaleProvider locale="en">{node}</LocaleProvider>
      )),
    );
    expect([english[0]![1], english[1]![3]]).toEqual(["Rate", "129 for 118 bicycles"]);
    expect(rows(draw({ ...wheels, words: { per: "auf", rate: "Je Rad" } }))[0]![1]).toBe("Je Rad");
    expect(rows(draw({ ...wheels, words: { per: "auf" } }))[1]![3]).toBe("129 auf 118 Rädern");
  });

  it("names whole months by their name", () => {
    expect(rows(draw({ data: months }))[1]![0]).toBe("April 2026");
  });
});

describe("a masked rate", () => {
  it("writes no share and no count, and keeps the picture", () => {
    for (const html of [
      draw({ masked: true, markers: events }),
      draw({ markers: events }, (node) => <MaskProvider masked>{node}</MaskProvider>),
    ]) {
      expect(plain(html)).not.toMatch(/\d,\d %/);
      expect(plain(html)).not.toMatch(/\d von \d/);
      expect(answer(html).slice(0, 3)).toEqual(answer(draw()).slice(0, 3));
      expect(rows(html)[1]!.slice(1, 4)).toEqual([
        "Ausgeblendet",
        "im Rahmen des Zufalls",
        "Ausgeblendet",
      ]);
      expect(count(html, "mark")).toBe(count(draw(), "mark"));
    }
  });

  it("gives a row of glyphs the room it takes, which is more than a figure's", () => {
    const figures = (masked: boolean) =>
      [
        ...draw({ data: parcels, usual: parcelsBefore, masked }).matchAll(
          /data-slot="rate-chart-figure" class="([^"]*)"/g,
        ),
      ].map(([, classes]) => /@min-\[\d+px\]/.exec(classes!)?.[0]);
    // The two lowest weeks are two apart: on a phone there is room for both, or for one hidden.
    expect(figures(false)).toEqual([undefined, undefined]);
    expect(figures(true)).toEqual([undefined, "@min-[288px]"]);
  });
});

describe("a rate with little to say", () => {
  it("writes the one share there is, with nothing to hold it against", () => {
    const html = draw({ data: shop.slice(0, 1) });
    expect(plain(html)).toBe("8,1 %Noch nichts zum Vergleichen");
    expect(html).not.toContain("<table");
    // Named, there is something.
    expect(answer(draw({ data: shop.slice(0, 1), usual: 0.05 }))).toEqual([
      "1 klar höher",
      "5,0 % üblich",
    ]);
  });

  it("says that there is too little to judge in place of a course of empty rings", () => {
    const html = draw({ data: sparse, incomplete: true, markers: events });
    expect(
      plain(/data-slot="rate-chart-few".*?<\/div>/.exec(html)![0].replace(/^[^>]*>/, "")),
    ).toBe("Zu wenige für eine Aussage5 von 84 Besuchen");
    for (const slot of ["mark", "usual", "chance", "answer"]) expect(count(html, slot)).toBe(0);
    expect(html).toContain("--chart-height:96px");
    expect(draw({ data: sparse, height: 80 })).toContain("--chart-height:80px");
    // What was counted in each is in the table, and still running is said there.
    expect(rows(html)).toHaveLength(7);
    expect(rows(html)[1]!.slice(1, 4)).toEqual(["7,1 %", "zu wenige gezählt", "1 von 14 Besuchen"]);
    // One that says something is a course again, with the others as rings in it.
    const course = draw({ data: [...sparse, { from: "2026-11-23", part: 30, whole: 310 }] });
    expect(count(course, "few")).toBe(0);
    expect(count(course, "usual")).toBe(1);
  });

  it("names a usual that was counted on too few beside them, and hides what is masked", () => {
    const few = { usual: { part: 2, whole: 19 }, words: { usual: "im Vorjahr" } };
    expect(plain(draw(few))).toContain(
      "Zu wenige für eine Aussage674 von 8.603 Besuchen2 von 19 im Vorjahr",
    );
    const masked = plain(draw({ ...few, masked: true }));
    expect(masked).toContain("Zu wenige für eine Aussage");
    expect(masked).not.toMatch(/\d von/);
    const words = { tooFew: "Noch zu wenige Besuche" };
    expect(plain(draw({ data: sparse, words }))).toContain("Noch zu wenige Besuche");
  });

  it("says so where nothing was counted", () => {
    const words = "Für diesen Zeitraum gibt es noch keine Werte.";
    expect(plain(draw({ data: [] }))).toBe(words);
    expect(plain(draw({ data: holes.slice(1, 3) }))).toBe(words);
    expect(plain(draw({ data: [{ from: "2026-01-01", part: 0, whole: 0 }] }))).toBe(words);
    expect(plain(draw({ data: [], empty: "Noch keine Bestellung" }))).toBe("Noch keine Bestellung");
    // As high as the chart, also with a usual that could be held against something.
    const none = [1, 2].map((month) => ({ from: `2026-0${month}-01`, part: 0, whole: 0 }));
    expect(draw({ data: none, usual: 0.06, height: 220 })).toContain("--chart-height:220px");
  });
});

describe("a usual known on about how many", () => {
  const usual = { rate: 0.078, about: 1200 };
  /** All that is seen, said or read out by an attribute. */
  const all = (html: string) =>
    [plain(html), ...[...html.matchAll(/ (?:title|aria-label)="([^"]*)"/g)].map(([, one]) => one)]
      .join(" ")
      .replace(/[\u00a0\u202f]/g, " ");
  const english = (node: ReactNode) => <LocaleProvider locale="en">{node}</LocaleProvider>;

  it("is never written as a count, and as an estimate where it is written at all", () => {
    const few = { data: sparse, usual };
    expect(plain(draw(few))).toContain(
      "Zu wenige für eine Aussage5 von 84 Besuchen7,8 % von etwa 1.200 üblich",
    );
    expect(plain(draw({ ...few, of: "visits" }, english))).toContain(
      "5 of 84 visits7.8% of about 1,200 usual",
    );
    expect(plain(draw({ ...few, words: { usual: "laut Umfrage", about: "rund" } }))).toContain(
      "7,8 % von rund 1.200 laut Umfrage",
    );
    const wheels = { data: repairs.map((one) => ({ ...one, part: 1, whole: 2 })), share: false };
    expect(plain(draw({ ...wheels, of: "Rädern", usual: { rate: 1.2, about: 3 } }))).toContain(
      "120,0 % bei etwa 3 üblich",
    );
    for (const props of [few, { usual }, { usual, markers: events, incomplete: true }]) {
      for (const wrap of [undefined, english]) {
        // Neither the cases it would have been nor how many there were, as if somebody had counted.
        const said = all(draw(props, wrap));
        expect(said).not.toMatch(/93[.,]6|\b9[34] (?:von|of) /);
        expect(said).not.toMatch(/(?<!etwa |about )1[.,]200/);
      }
    }
  });

  it("is written in whole cases, as they come", () => {
    const some = (about: number) => plain(draw({ data: sparse, usual: { rate: 0.078, about } }));
    expect(some(1200.5)).toContain("von etwa 1.201 üblich");
    expect(some(1200.4)).toContain("von etwa 1.200 üblich");
    // On none there is no such rate: the usual is what the stretches make together.
    expect(some(0)).not.toMatch(/etwa|7,8/);
  });

  it("needs no word of its own from a page that words the whole chart", () => {
    // As it was written before there was one: this has to go on being all of them.
    const { rate, chart, hintValues: hint, details, markers } = de.charts;
    const { tooFew } = de.ofHundred;
    const words: RateChartWords = { ...rate, tooFew, chart, hint, details, markers };
    expect(plain(draw({ data: sparse, usual, words }))).toContain("7,8 % von etwa 1.200 üblich");
  });

  it("is hidden with the other figures", () => {
    for (const data of [shop, sparse]) {
      const said = all(draw({ data, usual, masked: true }));
      expect(said).not.toMatch(/1\.200|etwa|7,8/);
    }
  });

  it("is drawn as so many counts would be", () => {
    const paths = (html: string) => html.match(/ d="[^"]+"/g);
    const about = paths(draw({ usual: { rate: 0.08, about: 500 } }));
    expect(about).toEqual(paths(draw({ usual: { part: 40, whole: 500 } })));
    expect(about).not.toEqual(paths(draw({ usual: 0.08 })));
  });
});

describe("how a rate is drawn", () => {
  it("breaks the ground and the line where nobody knows, and marks too few on the usual", () => {
    const html = draw({ data: holes });
    expect(count(html, "chance")).toBe(3);
    expect(html.split('data-kind="few"')).toHaveLength(2);
    expect(html.split('data-kind="open"')).toHaveLength(1);
    expect(draw({ data: holes, incomplete: true }).split('data-kind="open"')).toHaveLength(2);
  });

  it("changes places of the two colours where less is better, and of the green for Indigo", () => {
    const first = (html: string) => /background-color:(var\([^)]+\))/.exec(html)?.[1];
    expect(first(draw())).toBe("var(--lf-success)");
    expect(first(draw({ better: "less" }))).toBe("var(--lf-danger)");
    expect(first(draw({ better: "neither" }))).toBe("var(--lf-text)");
    expect(first(draw({ colors: "accent" }))).toBe("var(--lf-accent)");
    expect(first(draw({ colors: "accent", better: "less" }))).toBe("var(--lf-danger)");
  });

  it("needs more to stand out the surer it has to be", () => {
    expect(answer(draw({ confidence: 0.99 }))[0]).toBe("1 klar höher");
    expect(answer(draw({ confidence: 0.9 }))[1]).toBe("3 klar niedriger");
  });

  it("lays the ground of a span without a flag under its stretches, with or without any chip", () => {
    const span = { at: "2026-02-20", until: "2026-05-05", label: "Kampagne", flag: false };
    const ground = (html: string) =>
      /translate:([\d.-]+)% 0%"><div data-slot="time-series-chart-span"[^>]*style="width:([\d.]+)%/
        .exec(html)
        ?.slice(1)
        .map(Number);
    const data = [
      { from: "2026-01-19", to: "2026-02-15", part: 52, whole: 640 },
      { from: "2026-02-16", to: "2026-05-10", part: 180, whole: 2100 },
      { from: "2026-05-11", to: "2026-06-07", part: 45, whole: 600 },
    ];
    // Four, twelve and four weeks: from a fifth to four fifths of the plot.
    const [right, width] = ground(draw({ data, markers: [span] }))!;
    expect([right! + 100, width!].map(Math.round)).toEqual([80, 60]);
    expect(
      ground(draw({ data, markers: [span, { at: "2026-06-01", label: "Interview" }] })),
    ).toEqual([right, width]);
  });

  it("never writes a little as none", () => {
    const html = draw({ data: [{ from: "2026-01-01", part: 1, whole: 4_000 }, ...shop] });
    expect(rows(html)[1]![1]).toBe("&lt; 0,1 %");
  });

  it("writes a share in the caller's format", () => {
    const html = draw({ format: { style: "percent", maximumFractionDigits: 0 } });
    expect(answer(html).at(-1)).toBe("8 % üblich");
  });
});
