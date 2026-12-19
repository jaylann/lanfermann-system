import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LabeledPart } from "./labeled-part";

/** The id of the part's heading and the reference that names the section, wherever they stand. */
function naming(html: string) {
  return {
    heading: /<h\d[^>]*\sid="([^"]+)"/.exec(html)?.[1],
    section: /<section[^>]*\saria-labelledby="([^"]+)"/.exec(html)?.[1],
  };
}

describe("a labelled part", () => {
  it("is a section named by its heading, a level 3 one by default", () => {
    const html = renderToStaticMarkup(<LabeledPart title="Verfügbarkeit">99,98 %</LabeledPart>);
    const { heading, section } = naming(html);
    expect(heading).toBeDefined();
    expect(section).toBe(heading);
    expect(html).toMatch(/<h3[^>]*>Verfügbarkeit<\/h3>/);
  });

  it("keeps its name when a caller passes the attribute without a value", () => {
    const html = renderToStaticMarkup(
      <LabeledPart title="Verfügbarkeit" aria-labelledby={undefined} aria-label={undefined} />,
    );
    const { heading, section } = naming(html);
    expect(heading).toBeDefined();
    expect(section).toBe(heading);
  });

  it("takes the level of its place in the outline", () => {
    const html = renderToStaticMarkup(<LabeledPart title="Ereignisse" level={4} />);
    expect(html).toContain(">Ereignisse</h4>");
  });

  it("stands its count at the end of the label's row, and keeps no room for none", () => {
    const counted = renderToStaticMarkup(<LabeledPart title="Rechnungen" count="12" />);
    expect(counted).toMatch(/labeled-part-bar.*<h3[^>]*>Rechnungen<\/h3>.*>12<\/span>/);
    for (const count of [undefined, null, "", []]) {
      const html = renderToStaticMarkup(<LabeledPart title="Rechnungen" count={count} />);
      expect(html).not.toContain("labeled-part-bar");
    }
  });

  it("stands its actions at the end of the label's row, after the label", () => {
    const html = renderToStaticMarkup(
      <LabeledPart title="Öffentliche Adresse" actions={<button type="button">Kopieren</button>}>
        lanfermann.dev/a/7
      </LabeledPart>,
    );
    expect(html).toMatch(
      /labeled-part-bar.*<h3[^>]*>Öffentliche Adresse<\/h3><div data-slot="labeled-part-actions"[^>]*><button type="button">Kopieren<\/button><\/div><\/div>lanfermann\.dev\/a\/7/,
    );
    expect(html).not.toContain("labeled-part-count");
    // The label goes by the part's width, not the window's.
    expect(html).toMatch(/data-slot="labeled-part-bar" class="[^"]*@container\/labeled-part/);
    expect(html).toMatch(/<h3[^>]*class="[^"]*@sm\/labeled-part:basis-0/);
  });

  it("takes the actions' room of the label's line only, so the label does not move", () => {
    const html = renderToStaticMarkup(
      <LabeledPart title="Rechnungen" actions={<button type="button">Neu</button>} />,
    );
    const actions = /data-slot="labeled-part-actions" class="([^"]+)"/.exec(html)?.[1] ?? "";
    expect(actions.split(" ")).toEqual(
      expect.arrayContaining([
        "-my-[calc((var(--control-sm)-1lh)/2)]",
        "min-h-(--control-sm)",
        "text-base",
        "ms-auto",
        "touch-row",
      ]),
    );
  });

  it("stands a count beside the label when the row ends in actions", () => {
    const html = renderToStaticMarkup(
      <LabeledPart
        title="Rechnungen"
        count="12 offen"
        actions={<button type="button">Neue Rechnung</button>}
      />,
    );
    expect(html).toMatch(
      /labeled-part-bar[^>]*><div data-slot="labeled-part-label"[^>]*><h3[^>]*>Rechnungen<\/h3><span data-slot="labeled-part-count"[^>]*>12 offen<\/span><\/div><div data-slot="labeled-part-actions"[^>]*><button type="button">Neue Rechnung<\/button><\/div>/,
    );
    // The pair takes the row's room as the label alone would; the label itself does not.
    expect(html).toMatch(/data-slot="labeled-part-label" class="[^"]*@sm\/labeled-part:basis-0/);
    expect(html).not.toMatch(/<h3[^>]*basis-0/);
  });

  it("keeps a count's row as it was when there are no actions", () => {
    for (const actions of [undefined, null, false, "", []]) {
      const html = renderToStaticMarkup(
        <LabeledPart title="Rechnungen" count="12" actions={actions} />,
      );
      expect(html).toMatch(
        /<div data-slot="labeled-part-bar" class="flex items-baseline justify-between gap-3"><h3[^>]*>Rechnungen<\/h3><span data-slot="labeled-part-count"[^>]*>12<\/span><\/div>/,
      );
      expect(html).not.toContain("labeled-part-actions");
      expect(html).not.toContain("labeled-part-label");
      expect(html).not.toContain("@container");
    }
  });

  it("draws no actions and no row for none", () => {
    for (const actions of [undefined, null, false, "", []]) {
      const html = renderToStaticMarkup(<LabeledPart title="Rechnungen" actions={actions} />);
      expect(html).not.toContain("labeled-part-actions");
      expect(html).not.toContain("labeled-part-bar");
      expect(html).toMatch(/<section[^>]*><h3[^>]*>Rechnungen<\/h3><\/section>/);
    }
  });

  it("is named by its label alone, not by its actions", () => {
    const html = renderToStaticMarkup(
      <LabeledPart
        title="Transkript"
        count="3"
        actions={<button type="button">Als TXT laden</button>}
      />,
    );
    const { heading, section } = naming(html);
    expect(heading).toBeDefined();
    expect(section).toBe(heading);
    expect(html).toMatch(/<h3[^>]*>Transkript<\/h3>/);
  });

  it("leaves the naming to the caller who names it", () => {
    const html = renderToStaticMarkup(
      <LabeledPart title="Rechnungen" aria-label="Offene Posten" />,
    );
    expect(html).toContain('aria-label="Offene Posten"');
    expect(html).not.toContain("aria-labelledby");
    const referred = renderToStaticMarkup(
      <LabeledPart title="Rechnungen" aria-labelledby="kunde-rechnungen" />,
    );
    expect(naming(referred).section).toBe("kunde-rechnungen");
  });
});
