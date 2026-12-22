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
  });

  it("stays light: its markup is a fraction of what outlines of points would be", () => {
    expect(html().length).toBeLessThan(60_000);
  });
});
