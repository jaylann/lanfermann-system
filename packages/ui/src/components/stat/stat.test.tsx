import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SkeletonGroup } from "@/components/skeleton/skeleton";
import { LocaleProvider } from "@/locale/locale";

import { StatLabel, StatValue } from "./stat";

describe("a figure that is still on its way", () => {
  it("draws a placeholder in place of its children and says that it loads", () => {
    const html = renderToStaticMarkup(<StatValue loading>12.480,00 €</StatValue>);
    expect(html).not.toContain("12.480,00 €");
    expect(html).toContain('data-slot="stat-value-placeholder"');
    expect(html).toContain('data-slot="skeleton"');
    expect(html).toContain(">Wird geladen<");
  });

  it("leaves saying it to a skeleton group around it", () => {
    const html = renderToStaticMarkup(
      <SkeletonGroup label="Die Messwerte werden geladen.">
        <StatValue loading />
      </SkeletonGroup>,
    );
    // The group's sentence is read once; each figure's own word is hidden inside one.
    expect(html).toMatch(
      /data-slot="stat-value-loading" class="[^"]*in-data-\[slot=skeleton-group\]:hidden/,
    );
  });

  it("says it in the reader's language", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <StatValue loading />
      </LocaleProvider>,
    );
    expect(html).toContain(">Loading<");
  });

  it("keeps the total it is a part of", () => {
    const html = renderToStaticMarkup(
      <StatValue loading total="von 7">
        2
      </StatValue>,
    );
    expect(html).toContain(">von 7<");
    expect(html).not.toMatch(/>2</);
  });

  it("draws the figure and nothing else once it has come", () => {
    const html = renderToStaticMarkup(<StatValue>12.480,00 €</StatValue>);
    expect(html).toContain(">12.480,00 €</p>");
    expect(html).not.toContain("data-loading");
    expect(html).not.toContain("Wird geladen");
  });
});

describe("the mark before a figure's label", () => {
  it("stands before the words", () => {
    const html = renderToStaticMarkup(
      <StatLabel mark={<svg aria-hidden />}>Position bei Google</StatLabel>,
    );
    expect(html).toContain('data-slot="stat-label-mark"');
    expect(html.indexOf("<svg")).toBeLessThan(html.indexOf("Position bei Google"));
  });

  it("keeps no room for a mark that draws nothing", () => {
    for (const mark of [undefined, null, false, []]) {
      const html = renderToStaticMarkup(<StatLabel mark={mark}>Verfügbarkeit</StatLabel>);
      expect(html).not.toContain("stat-label-mark");
      expect(html).toContain(">Verfügbarkeit</p>");
    }
  });
});
