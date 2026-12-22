import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { StickyRail } from "./sticky-rail";

/** The rail's own element: the first tag of the markup. */
const railOf = (html: string) => /^<div[^>]*>/.exec(html)?.[0] ?? "";
/** The classes of the first element whose `data-slot` is `slot`. */
const classesOf = (html: string, slot: string) =>
  new RegExp(`data-slot="${slot}"[^>]*class="([^"]*)"`).exec(html)?.[1]?.split(" ") ?? [];

describe("a sticky rail", () => {
  it("always stands without `shown`: in reach, no transition, no clip", () => {
    const html = renderToStaticMarkup(<StickyRail>Ordner</StickyRail>);
    const rail = railOf(html);
    expect(rail).not.toContain("inert");
    expect(rail).not.toContain("data-shut");
    const classes = classesOf(html, "sticky-rail");
    expect(classes).toContain("sticky");
    expect(classes).not.toContain("transition-[width]");
    expect(classes).not.toContain("overflow-x-clip");
    expect(classesOf(html, "sticky-rail-content")).not.toContain("transition-opacity");
  });

  it("sticks under the app's bar, on the pane's line, and is never taller than the window", () => {
    const classes = classesOf(renderToStaticMarkup(<StickyRail>Ordner</StickyRail>), "sticky-rail");
    expect(classes).toContain(
      "[--sticky-rail-stuck:calc(var(--app-shell-top,0px)+var(--detail-pane-top,1.5rem))]",
    );
    expect(classes).toContain("top-[calc(var(--sticky-rail-stuck)-var(--own-scroller-inset,0px))]");
    expect(classes).toContain(
      "max-h-[calc(min(100svh,var(--own-scroller-height,100svh))-var(--sticky-rail-stuck)-1.5rem)]",
    );
  });

  it("open, it is in reach and widens and narrows on its springs", () => {
    const html = renderToStaticMarkup(<StickyRail shown>Ordner</StickyRail>);
    expect(railOf(html)).not.toContain("inert");
    const classes = classesOf(html, "sticky-rail");
    expect(classes).toEqual(
      expect.arrayContaining(["transition-[width]", "spring-settle", "data-shut:w-0"]),
    );
    expect(classes).not.toContain("overflow-x-clip");
    expect(classesOf(html, "sticky-rail-content")).toContain("opacity-100");
  });

  it("shut, it is out of reach, clipped to nothing and faded", () => {
    const html = renderToStaticMarkup(<StickyRail shown={false}>Ordner</StickyRail>);
    const rail = railOf(html);
    expect(rail).toContain('inert=""');
    expect(rail).toContain('data-shut=""');
    expect(classesOf(html, "sticky-rail")).toContain("overflow-x-clip");
    expect(classesOf(html, "sticky-rail-content")).toContain("opacity-0");
  });

  it("lets the caller change its width and gutter, and keeps its own props", () => {
    const html = renderToStaticMarkup(
      <StickyRail id="ordner" className="[--sticky-rail-width:12rem]">
        Ordner
      </StickyRail>,
    );
    const classes = classesOf(html, "sticky-rail");
    expect(classes).toContain("[--sticky-rail-width:12rem]");
    expect(classes).not.toContain("[--sticky-rail-width:13.5rem]");
    expect(railOf(html)).toContain('id="ordner"');
  });
});
