import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Spinner } from "@/components/spinner/spinner";
import { cn } from "@/lib/cn";

import { ActionArrow } from "./arrow";
import { forcedInk } from "./forced-colors";
import { ChevronDownGlyph, CloseGlyph, TickGlyph } from "./glyphs";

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
