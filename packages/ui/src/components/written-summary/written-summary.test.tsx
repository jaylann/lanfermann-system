import { Clock01Icon } from "@hugeicons/core-free-icons";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import {
  type WrittenPart,
  WrittenProvenance,
  WrittenSummary,
  WrittenText,
} from "./written-summary";

const text = (html: string) => html.replaceAll(/<[^>]+>/g, "");

const PARAGRAPHS: WrittenPart[][] = [
  [
    "Am stärksten war ",
    { text: "Dienstag, 8 Uhr", mark: { icon: Clock01Icon }, color: "success", label: "Gut" },
    " mit ",
    { text: "1,75× üblich", mark: { trend: "up" }, color: 4, numeric: true },
    ".",
  ],
];

describe("a written text", () => {
  it("is in the page whole before any script has run, and held back by nothing", () => {
    const html = renderToStaticMarkup(<WrittenText paragraphs={PARAGRAPHS} />);
    expect(text(html)).toBe("Am stärksten war Gut: Dienstag, 8 Uhr mit Gestiegen: 1,75× üblich.");
    expect(html).not.toContain("data-writing");
  });

  it("says what a colour or an arrow means in words", () => {
    const html = renderToStaticMarkup(<WrittenText paragraphs={PARAGRAPHS} />);
    expect(html).toContain('<span class="sr-only">Gut: </span>');
    expect(html).toContain('<span class="sr-only">Gestiegen: </span>');
  });

  it("names a series colour by its place and a status by its name", () => {
    const html = renderToStaticMarkup(<WrittenText paragraphs={PARAGRAPHS} />);
    expect(html).toContain('data-color="success"');
    expect(html).toContain('data-color="series-4"');
  });

  it("is what it does: a link leads, a button acts, a callout that only stands is neither", () => {
    const html = renderToStaticMarkup(
      <WrittenText
        paragraphs={[
          [
            { text: "liest" },
            { text: "führt", href: "/beitrag", target: "_blank" },
            { text: "handelt", onClick: () => {} },
          ],
        ]}
      />,
    );
    expect(html).toMatch(/<span data-slot="written-callout"[^>]*>.*liest/);
    expect(html).toMatch(/<a href="\/beitrag" target="_blank" rel="noreferrer"[^>]*>.*führt/);
    expect(html).toMatch(/<button type="button"[^>]*data-slot="written-callout"[^>]*>.*handelt/);
  });
});

describe("the card around it", () => {
  it("heads with the level of its place in the outline, 3 unless given, and looks the same", () => {
    const heads = ([undefined, 2, 3, 4] as const).map((level) => {
      const html = renderToStaticMarkup(<WrittenSummary title="Was funktioniert" level={level} />);
      return /<h(\d) id="[^"]+" class="([^"]*)">Was funktioniert<\/h\1>/.exec(html)?.slice(1);
    });
    expect(heads.map((head) => head?.[0])).toEqual(["3", "2", "3", "4"]);
    expect(new Set(heads.map((head) => head?.[1])).size).toBe(1);
  });

  it("says that a run is going on, in the reader's language", () => {
    const german = renderToStaticMarkup(
      <WrittenSummary title="Was funktioniert" state="writing" />,
    );
    expect(german).toContain('aria-busy="true"');
    expect(german).toContain("Wird geschrieben");
    const english = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <WrittenSummary title="What works" state="writing" />
      </LocaleProvider>,
    );
    expect(english).toContain("Writing");
  });

  it("writes who wrote it and marks a text older than its numbers", () => {
    const html = renderToStaticMarkup(
      <WrittenProvenance by="Claude" ai stale>
        aus 96 Beiträgen
      </WrittenProvenance>,
    );
    expect(text(html)).toContain("Geschrieben von Claude");
    expect(text(html)).toContain("aus 96 Beiträgen");
    expect(text(html)).toContain("Vor den neuesten Zahlen");
  });
});
