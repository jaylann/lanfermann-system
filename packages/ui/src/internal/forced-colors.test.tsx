import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Spinner } from "@/components/spinner/spinner";
import { cn } from "@/lib/cn";

import { ActionArrow } from "./arrow";
import { forcedInk } from "./forced-colors";
import { ChevronDownGlyph, CloseGlyph, TickGlyph } from "./glyphs";
import { listTint } from "./list-mark";
import { listItem } from "./popup";

/** The classes of the drawing's `<svg>`: the first element of the markup. */
const classesOf = (html: string) => /^<svg[^>]*class="([^"]*)"/.exec(html)?.[1]?.split(" ") ?? [];

describe("a drawing in currentColor, in forced colours", () => {
  it("inherits its colour, importantly, and only there", () => {
    // `inherit` is what makes the browser hand an `<svg>` its parent's forced colour; important
    // outweighs a caller's class in a variant; the variant keeps it out of every other page.
    expect(forcedInk).toBe("forced-colors:text-inherit!");
  });

  it("stays beside a colour class through `cn`, whichever comes first", () => {
    expect(cn(forcedInk, "text-fg-muted").split(" ")).toEqual([forcedInk, "text-fg-muted"]);
    expect(cn("text-fg-muted hover:text-fg", forcedInk).split(" ")).toEqual([
      "text-fg-muted",
      "hover:text-fg",
      forcedInk,
    ]);
  });

  it("is on every glyph, with the caller's colour", () => {
    const glyphs = [
      <TickGlyph key="tick" className="text-fg-muted" />,
      <ChevronDownGlyph key="chevron" className="text-fg-muted group-hover:text-fg" />,
      <CloseGlyph key="close" />,
    ];
    for (const glyph of glyphs) {
      expect(classesOf(renderToStaticMarkup(glyph))).toContain(forcedInk);
    }
    const chevron = renderToStaticMarkup(<ChevronDownGlyph className="text-fg-muted" />);
    expect(classesOf(chevron)).toContain("text-fg-muted");
  });

  it("is on the spinner, with the caller's colour", () => {
    const classes = classesOf(renderToStaticMarkup(<Spinner className="text-fg-muted" />));
    expect(classes).toContain(forcedInk);
    expect(classes).toContain("text-fg-muted");
  });

  it("is on the arrow of an action, in every direction", () => {
    for (const direction of ["right", "left", "out"] as const) {
      const html = renderToStaticMarkup(
        <ActionArrow direction={direction} className="text-fg-muted" />,
      );
      expect(classesOf(html)).toContain(forcedInk);
      expect(classesOf(html)).toContain("text-fg-muted");
    }
  });
});

describe("a list row, in forced colours", () => {
  it("wears no ring of its own: the highlight says where the keyboard is", () => {
    // `outline-hidden` is a visible 2px ring there, on every row at all times.
    expect(listItem.split(" ")).toContain("outline-hidden");
    expect(listItem.split(" ")).toContain("forced-colors:outline-0");
  });

  it("takes the selection colours itself while highlighted, over the browser's backplate", () => {
    const classes = listItem.split(" ");
    expect(classes).toContain("forced-colors:data-highlighted:[forced-color-adjust:none]");
    expect(classes).toContain("forced-colors:data-highlighted:bg-[color:Highlight]");
    expect(classes).toContain("forced-colors:data-highlighted:text-[color:HighlightText]");
    expect(classes).toContain("forced-colors:data-highlighted:**:text-inherit!");
  });

  it("drops the tint of a chosen row, which covered the highlight, and outlines the row", () => {
    const classes = listTint.split(" ");
    expect(classes).toContain("forced-colors:before:hidden");
    // A whole `outline`: the row's `outline-hidden` sets every outline utility's style to none.
    expect(classes).toContain("forced-colors:data-selected:[outline:1px_solid_CanvasText]");
    // A menu's radio row says chosen with `data-checked`.
    expect(classes).toContain("forced-colors:data-checked:[outline:1px_solid_CanvasText]");
    expect(classes).toContain("data-checked:before:opacity-100");
    expect(cn(listItem, listTint).split(" ")).toEqual(
      expect.arrayContaining(["forced-colors:outline-0", "forced-colors:before:hidden"]),
    );
  });
});
