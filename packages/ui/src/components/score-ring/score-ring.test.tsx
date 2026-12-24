import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";
import type { Locale } from "@/locale/messages";

import { ScoreRing, type ScoreRingProps } from "./score-ring";

const empty = (props: Partial<ScoreRingProps> = {}, locale: Locale = "de") =>
  renderToStaticMarkup(
    <LocaleProvider locale={locale}>
      <ScoreRing value={null} label="Lesbarkeit" {...props} />
    </LocaleProvider>,
  );
/** What stands in the ring, for the eye alone, and what is heard after the label. */
const shown = (html: string) => /<span aria-hidden="true"[^>]*>([^<]+)</.exec(html)?.[1];
const heard = (html: string) => /<span class="sr-only">([^<]+)</.exec(html)?.[1];

describe("a ScoreRing without a score", () => {
  it("says so in the page's language, on one line", () => {
    expect(shown(empty())).toBe("k.\u00a0A.");
    expect(heard(empty())).toBe(": Nicht gemessen");
    expect(shown(empty({}, "en"))).toBe("n/a");
    expect(heard(empty({}, "en"))).toBe(": Not measured");
  });

  it("says the caller's own word, to the eye and to assistive tech", () => {
    const html = empty({ missing: "läuft" });
    expect(shown(html)).toBe("läuft");
    expect(heard(html)).toBe(": läuft");
    expect(html).not.toContain("Nicht gemessen");
  });

  it("sets a word that lacks a few pixels smaller, and one without room under the label", () => {
    const at = (missing: string, size: "sm" | "md") => {
      const html = empty({ missing, size });
      expect(heard(html)).toBe(`: ${missing}`);
      if (html.includes('data-slot="score-ring-missing"')) {
        expect(shown(html)).toBe("k.\u00a0A.");
        return "under";
      }
      expect(shown(html)).toBe(missing);
      return /text-(sm|xs) leading/.exec(html)?.[1];
    };
    expect(
      ["offen", "läuft noch", "unbekannt", "ausstehend"].map((word) => at(word, "md")),
    ).toEqual(["sm", "sm", "xs", "under"]);
    expect(["offen", "läuft noch", "loading", "unbekannt"].map((word) => at(word, "sm"))).toEqual([
      "sm",
      "sm",
      "xs",
      "under",
    ]);
  });

  it("does not say it beside a score", () => {
    expect(empty({ value: 0, missing: "läuft" })).not.toContain("läuft");
  });
});
