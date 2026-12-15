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

  it("stands its sidebar on the page's ground by default, or on a quieter surface", () => {
    const plain = renderToStaticMarkup(<AppFramePreview />);
    expect(rootTag(plain)).toContain('data-sidebar-surface="ground"');
    const sidebarTag = (html: string) =>
      /<span[^>]*data-slot="app-frame-preview-sidebar"[^>]*>/.exec(html)?.[0] ?? "";
    expect(sidebarTag(plain)).toContain("bg-ground");
    expect(sidebarTag(plain)).toContain("border-hairline");
    expect(sidebarTag(plain)).not.toContain("bg-surface-quiet");

    const quiet = renderToStaticMarkup(<AppFramePreview sidebarSurface="quiet" />);
    expect(rootTag(quiet)).toContain('data-sidebar-surface="quiet"');
    expect(sidebarTag(quiet)).toContain("bg-surface-quiet");
    expect(sidebarTag(quiet)).toContain("border-hairline");
    expect(sidebarTag(quiet)).not.toContain("bg-ground");

    // The current row: the tint on the ground, the page's ground on the quiet surface (on Tint
    // and Indigo the tint is that surface's own colour).
    const currentTag = (html: string) =>
      /<span[^>]*forced-colors:outline[^>]*>/.exec(html)?.[0] ?? "";
    expect(currentTag(plain)).toContain("bg-tint");
    expect(currentTag(quiet)).toContain("bg-ground");
    expect(currentTag(quiet)).not.toContain("bg-tint");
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

  it("draws the stand-ins for a brand or mark that renders nothing", () => {
    const open = renderToStaticMarkup(<AppFramePreview />);
    const rail = renderToStaticMarkup(<AppFramePreview sidebar="rail" />);
    // As `brand={project.wordmark && <img />}` hands them over; the header was left blank.
    for (const nothing of [null, undefined, false, true, ""]) {
      expect(renderToStaticMarkup(<AppFramePreview brand={nothing} />)).toBe(open);
      expect(renderToStaticMarkup(<AppFramePreview sidebar="rail" mark={nothing} />)).toBe(rail);
    }
  });

  it("draws its stand-ins in the reader's text colours in forced colours", () => {
    // Forced colours paint every fill in the canvas colour: the frame stood empty.
    for (const sidebar of ["open", "rail"] as const) {
      const html = renderToStaticMarkup(<AppFramePreview sidebar={sidebar} />);
      const classLists = [...html.matchAll(/class="([^"]*)"/g)].map(
        (match) => match[1]?.split(" ") ?? [],
      );
      const standIns = classLists.filter((classes) =>
        classes.some((name) => /^bg-(fg|accent|line)$/.test(name)),
      );
      expect(standIns.length).toBeGreaterThan(0);
      for (const classes of standIns) {
        const forced = classes.includes("bg-line")
          ? "forced-colors:bg-[GrayText]"
          : "forced-colors:bg-[CanvasText]";
        expect(classes).toContain(forced);
      }
      // The current place is a tint, so it keeps an edge.
      const current = classLists.filter((classes) => classes.includes("bg-tint"));
      expect(current).toHaveLength(1);
      expect(current[0]).toContain("forced-colors:outline");
      expect(current[0]).toContain("forced-colors:-outline-offset-1");
    }
  });

  it("puts the sidebar, where a caller's brand stands, out of reach", () => {
    const html = renderToStaticMarkup(<AppFramePreview brand={<a href="/">Start</a>} />);
    const sidebar = /<span[^>]*data-slot="app-frame-preview-sidebar"[^>]*>/.exec(html)?.[0];
    expect(sidebar).toContain('inert=""');
  });

  it("holds only spans, so it may stand in a label or a button", () => {
    const html = renderToStaticMarkup(<AppFramePreview sidebar="rail" />);
    expect(html.match(/<(\w+)/g)?.every((tag) => tag === "<span")).toBe(true);
  });
});
