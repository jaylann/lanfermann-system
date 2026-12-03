import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LabeledPart } from "./labeled-part";

describe("a labelled part", () => {
  it("is a section named by its heading, a level 3 one by default", () => {
    const html = renderToStaticMarkup(<LabeledPart title="Verfügbarkeit">99,98 %</LabeledPart>);
    const id = /<h3 id="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeDefined();
    expect(html).toContain(`<section data-slot="labeled-part" aria-labelledby="${id}"`);
    expect(html).toContain(">Verfügbarkeit</h3>");
  });

  it("takes the level of its place in the outline", () => {
    const html = renderToStaticMarkup(<LabeledPart title="Ereignisse" level={4} />);
    expect(html).toContain(">Ereignisse</h4>");
  });

  it("stands its count at the end of the label's row, and keeps no room for none", () => {
    const counted = renderToStaticMarkup(<LabeledPart title="Rechnungen" count="12" />);
    expect(counted).toMatch(/labeled-part-bar.*<h3[^>]*>Rechnungen<\/h3>.*>12<\/span>/);
    for (const count of [undefined, null, ""]) {
      const html = renderToStaticMarkup(<LabeledPart title="Rechnungen" count={count} />);
      expect(html).not.toContain("labeled-part-bar");
    }
  });

  it("leaves the naming to the caller who names it", () => {
    const html = renderToStaticMarkup(
      <LabeledPart title="Rechnungen" aria-label="Offene Posten" />,
    );
    expect(html).toContain('aria-label="Offene Posten"');
    expect(html).not.toContain("aria-labelledby");
  });
});
