import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { forcedBox, forcedStroke } from "@/internal/chart/forced-colors";
import { spokenText } from "@/internal/spoken-text";
import { LocaleProvider } from "@/locale/locale";

import { Rank, type RankProps } from "./rank";

const drawn = (props: RankProps) => renderToStaticMarkup(<Rank {...props} />);

/** The classes of every part with this slot. */
const partsOf = (html: string, slot: string) =>
  [...html.matchAll(/<\w+[^<>]*>/g)]
    .map(([tag]) => tag)
    .filter((tag) => tag.includes(`data-slot="${slot}"`))
    .map((tag) => /\sclass="([^"]*)"/.exec(tag)?.[1]?.split(" ") ?? []);

/** What a screen reader is given. */
const heard = (element: ReactElement) => spokenText(renderToStaticMarkup(element));

const sizes = ["sm", "md", "lg"] as const;

describe("Rank", () => {
  it.each(sizes)("draws one place, the ring within reach and the way there at %s", (size) => {
    const html = drawn({ size, place: 8, of: 10, reach: 3 });
    expect(partsOf(html, "rank-own")).toHaveLength(1);
    expect(partsOf(html, "rank-ring")).toHaveLength(1);
    expect(partsOf(html, "rank-way")).toHaveLength(1);
    expect(partsOf(html, "rank-break")).toHaveLength(0);
  });

  it.each(sizes)("breaks the list at %s where the place is past its end", (size) => {
    expect(partsOf(drawn({ size, place: 27, of: 10, reach: 9 }), "rank-break")).toHaveLength(1);
    expect(partsOf(drawn({ size, place: "beyond", of: 10 }), "rank-break")).toHaveLength(1);
  });

  it.each(sizes)("says the word alone at %s where nobody knows the place", (size) => {
    const html = drawn({ size, place: null, of: 10, reach: 3 });
    expect(html).toContain("unbekannt");
    expect(partsOf(html, "rank-drawing")).toHaveLength(0);
    expect(partsOf(html, "rank-reach")).toHaveLength(0);
  });

  it.each(sizes)(
    "says at %s that nobody knows the place, where the page writes the places",
    (size) => {
      const html = drawn({ size, place: null, of: 10, reach: 3, value: false });
      expect(partsOf(html, "rank-value")).toHaveLength(1);
      expect(html.replace(/<span class="sr-only">.*?<\/span>/, "")).toContain("Platz unbekannt");
      // No empty scale, which would look like nobody stood anywhere.
      for (const slot of ["rank-drawing", "rank-numbers", "rank-reach"])
        expect(partsOf(html, slot)).toHaveLength(0);
      expect(heard(<Rank size={size} place={null} of={10} value={false} />)).toBe(
        "Platz unbekannt",
      );
      // The page's own words are for assistive tech alone here too.
      expect(
        heard(<Rank size={size} place={null} of={10} value={false} label="Noch nicht gewertet" />),
      ).toBe("Noch nicht gewertet");
    },
  );

  it("keeps the column of drawings in a list where a place is not known", () => {
    const column = /min-width:125px/;
    expect(drawn({ size: "sm", place: null, of: 12, value: false })).toMatch(column);
    // In a table the word stands where the numbers do.
    expect(drawn({ size: "sm", place: null, of: 12 })).not.toMatch(column);
  });

  it("numbers the places in the largest size only", () => {
    expect(partsOf(drawn({ size: "lg", place: 4, of: 10 }), "rank-numbers")).toHaveLength(1);
    expect(partsOf(drawn({ size: "md", place: 4, of: 10 }), "rank-numbers")).toHaveLength(0);
  });

  it("is spoken as the place, the number of places and what is within reach", () => {
    expect(heard(<Rank size="sm" place={6.4} of={10} reach={3} />)).toBe(
      "Platz 6,4 von 10, Platz 3 erreichbar",
    );
    expect(heard(<Rank size="lg" place={38} of={60} reach={[8, 10]} />)).toBe(
      "Platz 38 von 60Platz 8 bis 10 erreichbar",
    );
    expect(heard(<Rank place="beyond" of={10} />)).toBe("hinter Platz 10");
    // There is no 27th of ten.
    expect(heard(<Rank size="sm" place={27} of={10} reach={9} />)).toBe(
      "Platz 27, Platz 9 erreichbar",
    );
    expect(heard(<Rank size="sm" place={null} of={10} />)).toBe("Platz unbekannt");
  });

  it("speaks the language of its provider, and a page's own words where it is given them", () => {
    expect(
      heard(
        <LocaleProvider locale="en">
          <Rank size="sm" place={6.4} of={10} reach={3} />
        </LocaleProvider>,
      ),
    ).toMatch(/^Place 6\.4 of 10, /);
    expect(
      heard(<Rank size="sm" place={3} of={14} label="Geteilter dritter Platz" reachLabel="x" />),
    ).toBe("Geteilter dritter Platz");
  });

  it("promises nothing that is written as reached already", () => {
    expect(heard(<Rank size="sm" place={4.04} of={10} reach={4} />)).toBe("Platz 4 von 10");
    expect(partsOf(drawn({ place: 10.04, of: 10 }), "rank-break")).toHaveLength(0);
    const format = { maximumFractionDigits: 0 };
    expect(heard(<Rank size="sm" place={3.4} of={10} reach={3} format={format} />)).toBe(
      "Platz 3 von 10",
    );
    expect(heard(<Rank size="sm" place={3.6} of={10} reach={3} format={format} />)).toBe(
      "Platz 4 von 10, Platz 3 erreichbar",
    );
  });

  it("lets assistive tech hear a `value` of the page's own, unless `label` says more", () => {
    expect(heard(<Rank place={null} of={14} value="nicht gelistet" />)).toBe("nicht gelistet");
    expect(heard(<Rank place={3} of={14} value="geteilter 3." label="Geteilter 3. von 14" />)).toBe(
      "Geteilter 3. von 14",
    );
    expect(heard(<Rank place={3} of={14} value={false} />)).toBe("Platz 3 von 14");
  });

  it("writes `value` in place of the number, and nothing for `false`", () => {
    expect(drawn({ place: 3, of: 14, value: "geteilter 3." })).toContain("geteilter 3.");
    for (const size of sizes) {
      const html = drawn({ size, place: 3, of: 14, value: false });
      expect(partsOf(html, "rank-value")).toHaveLength(0);
      expect(partsOf(html, "rank-own")).toHaveLength(1);
    }
  });

  it("writes the place in the format asked for", () => {
    expect(drawn({ size: "lg", place: 6.44, of: 10 })).toContain(">6,4<");
    expect(
      drawn({ size: "lg", place: 6.44, of: 10, format: { maximumFractionDigits: 0 } }),
    ).toContain(">6<");
    // More decimals than the usual one, without the most of them named as well.
    expect(
      drawn({ size: "lg", place: 6.44, of: 10, format: { minimumFractionDigits: 2 } }),
    ).toContain(">6,44<");
  });

  it("writes the word by the number at `md`, where neither a scale nor a column says it", () => {
    const written = (size: RankProps["size"]) =>
      /data-slot="rank-value"[^>]*>(.*?)<\/span>(?=<\/span>)/.exec(
        drawn({ size, place: 6.4, of: 10 }),
      )?.[1];
    expect(written("md")).toContain(">Platz</span> 6,4");
    expect(written("lg")).toBe("6,4");
    expect(written("sm")).toBe("6,4");
  });

  it("keeps the name and the quiet lines out of a table row", () => {
    const words = { name: "Emil", detail: "seit März", reachDetail: "ab August" };
    const row = drawn({ size: "sm", place: 9, of: 28, reach: 3, ...words });
    const card = drawn({ size: "md", place: 9, of: 28, reach: 3, ...words });
    for (const word of Object.values(words)) {
      expect(row).not.toContain(word);
      expect(card).toContain(word);
    }
  });

  it("draws in Indigo or in the text colour, and in grey where the place is not known", () => {
    expect(partsOf(drawn({ place: 4, of: 10 }), "rank-drawing")[0]).toContain("text-accent");
    expect(partsOf(drawn({ place: 4, of: 10, tone: "neutral" }), "rank-drawing")[0]).toContain(
      "text-fg",
    );
    expect(partsOf(drawn({ place: "beyond", of: 10 }), "rank-own")[0]).toContain("bg-fg-muted");
  });

  it("keeps every mark in forced colours", () => {
    const html = drawn({ size: "lg", place: 27, of: 10, reach: [7, 9] });
    expect(partsOf(html, "rank-own")[0]).toEqual(expect.arrayContaining(forcedBox.text.split(" ")));
    const stops = partsOf(html, "rank-stop");
    expect(stops.length).toBeGreaterThan(0);
    for (const stop of stops)
      expect(stop).toEqual(expect.arrayContaining(forcedBox.quiet.split(" ")));
    for (const slot of ["rank-ring", "rank-way", "rank-tail"])
      expect(partsOf(html, slot)[0]).toContain(forcedStroke.text);
    // The break before a goal past the end is the list's own, the one on the way is ours.
    const twice = drawn({ size: "lg", place: 27, of: 10, reach: 22 });
    expect(
      /rank-break.*?<svg class="([^"]*)".*rank-break.*?<svg class="([^"]*)"/.exec(twice)?.slice(1),
    ).toEqual([
      expect.stringContaining(forcedStroke.quiet!),
      expect.stringContaining(forcedStroke.text!),
    ]);
  });

  it("passes what a div takes on to its root, and merges the caller's class", () => {
    const html = drawn({ place: 4, of: 10, id: "platz", className: "max-w-80 w-1/2" });
    expect(html).toMatch(/^<div[^>]* id="platz"/);
    expect(partsOf(html, "rank")[0]).toEqual(expect.arrayContaining(["max-w-80", "w-1/2"]));
    expect(partsOf(html, "rank")[0]).not.toContain("w-full");
  });
});
