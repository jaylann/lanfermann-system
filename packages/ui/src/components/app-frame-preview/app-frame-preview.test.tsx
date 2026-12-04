import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AppFramePreview } from "./app-frame-preview";

/** The preview's own opening tag, where its ground, mode and role stand. */
function rootTag(html: string): string {
  return html.slice(0, html.indexOf(">") + 1);
}

describe("an app frame preview", () => {
  it("carries its ground and mode in the server markup", () => {
    const root = rootTag(renderToStaticMarkup(<AppFramePreview ground="ink" mode="dark" />));
    expect(root).toContain('data-theme="ink"');
    expect(root).toContain('data-mode="dark"');
  });

  it("stands on Paper and follows the page's mode when neither is given", () => {
    const root = rootTag(renderToStaticMarkup(<AppFramePreview />));
    expect(root).toContain('data-theme="paper"');
    expect(root).not.toContain("data-mode");
  });

  it("is hidden from assistive tech without a label", () => {
    const root = rootTag(renderToStaticMarkup(<AppFramePreview ground="tint" mode="light" />));
    expect(root).toContain('aria-hidden="true"');
    expect(root).not.toContain("role=");
    expect(root).not.toContain("aria-label");
  });

  it("is an image of that name with a label", () => {
    const root = rootTag(
      renderToStaticMarkup(<AppFramePreview ground="indigo" label="Die App auf Indigo, hell" />),
    );
    expect(root).toContain('role="img"');
    expect(root).toContain('aria-label="Die App auf Indigo, hell"');
    expect(root).not.toContain("aria-hidden");
  });

  it("treats an empty label as none, so it is never an image without a name", () => {
    const root = rootTag(renderToStaticMarkup(<AppFramePreview label="" />));
    expect(root).toContain('aria-hidden="true"');
    expect(root).not.toContain("role=");
  });

  it("shows the brand while open and the mark on the rail, never both", () => {
    const brand = <b>Wortmarke</b>;
    const mark = <i>Zeichen</i>;
    const open = renderToStaticMarkup(<AppFramePreview brand={brand} mark={mark} />);
    expect(open).toContain('data-sidebar="open"');
    expect(open).toContain("Wortmarke");
    expect(open).not.toContain("Zeichen");

    const rail = renderToStaticMarkup(<AppFramePreview sidebar="rail" brand={brand} mark={mark} />);
    expect(rail).toContain('data-sidebar="rail"');
    expect(rail).toContain("Zeichen");
    expect(rail).not.toContain("Wortmarke");
  });

  it("holds only spans, so it may stand in a label or a button", () => {
    const html = renderToStaticMarkup(<AppFramePreview sidebar="rail" />);
    expect(html.match(/<(\w+)/g)?.every((tag) => tag === "<span")).toBe(true);
  });
});
