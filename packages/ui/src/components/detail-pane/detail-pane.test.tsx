import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DetailPane, DetailPaneLayout, StickyDetailPane } from "./detail-pane";

/** The opening tag of the first element whose `data-slot` is `slot`. */
const tagOf = (html: string, slot: string) =>
  new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";
/** The classes of that element. */
const classesOf = (html: string, slot: string) =>
  /class="([^"]*)"/.exec(tagOf(html, slot))?.[1]?.split(" ") ?? [];

const close = () => undefined;

describe("a detail pane on a server", () => {
  it("stands beside the content, also where the page can close it: the window is not known", () => {
    const html = renderToStaticMarkup(
      <DetailPaneLayout open onOpenChange={close}>
        <p>Liste</p>
        <StickyDetailPane label="Auftrag">Treppe ölen</StickyDetailPane>
      </DetailPaneLayout>,
    );
    const layout = tagOf(html, "detail-pane-layout");
    expect(layout).toContain('data-open=""');
    expect(layout).not.toContain("data-drawer");
    const pane = tagOf(html, "detail-pane");
    expect(pane).toContain('aria-label="Auftrag"');
    expect(pane).not.toContain("inert");
    expect(html).toContain("Treppe ölen");
    // No sheet: nothing of a dialog is drawn.
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain("data-detail-pane");
  });

  it("is out of reach while the layout is closed", () => {
    const html = renderToStaticMarkup(
      <DetailPaneLayout open={false}>
        <p>Liste</p>
        <DetailPane aria-label="Details">Nichts gewählt</DetailPane>
      </DetailPaneLayout>,
    );
    // The attribute, not the `data-open:` variants among its classes.
    expect(tagOf(html, "detail-pane-layout")).not.toContain('data-open=""');
    expect(tagOf(html, "detail-pane")).toContain('inert=""');
  });

  it("does not hand `onOpenChange` on to its element", () => {
    const html = renderToStaticMarkup(
      <DetailPaneLayout open onOpenChange={close} id="auftraege">
        <p>Liste</p>
      </DetailPaneLayout>,
    );
    const layout = tagOf(html, "detail-pane-layout");
    expect(layout).toContain('id="auftraege"');
    expect(layout.toLowerCase()).not.toContain("onopenchange");
  });
});

describe("a sticky pane's spacing", () => {
  const pane = (padded: boolean) =>
    renderToStaticMarkup(
      <DetailPaneLayout open>
        <p>Liste</p>
        <StickyDetailPane label="Auftrag" padded={padded}>
          <h2>Treppe ölen</h2>
        </StickyDetailPane>
      </DetailPaneLayout>,
    );

  it("gives padded content the card's inner spacing, inside the box that scrolls", () => {
    const html = pane(true);
    expect(classesOf(html, "detail-pane-body")).toEqual(["px-6", "py-5"]);
    expect(html.indexOf('data-slot="detail-pane-scroll"')).toBeLessThan(
      html.indexOf('data-slot="detail-pane-body"'),
    );
    expect(html.indexOf('data-slot="detail-pane-body"')).toBeLessThan(html.indexOf("<h2>"));
  });

  it("adds none where the content brings its own", () => {
    const html = pane(false);
    expect(html).not.toContain("detail-pane-body");
    expect(html).toContain("<h2>Treppe ölen</h2>");
  });

  it("adds none unless asked", () => {
    const html = renderToStaticMarkup(
      <DetailPaneLayout open>
        <p>Liste</p>
        <StickyDetailPane label="Auftrag">Treppe ölen</StickyDetailPane>
      </DetailPaneLayout>,
    );
    expect(html).not.toContain("detail-pane-body");
  });
});
