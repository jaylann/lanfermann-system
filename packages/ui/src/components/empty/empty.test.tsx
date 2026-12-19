import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EmptyMedia } from "./empty";

/** The classes of the media's element, as written (the markup escapes `&`). */
const classesOf = (html: string) =>
  /class="([^"]*)"/.exec(html)?.[1]?.replaceAll("&amp;", "&").split(" ") ?? [];

describe("an empty state's symbol", () => {
  it("stands on the tile's plate by default", () => {
    const classes = classesOf(renderToStaticMarkup(<EmptyMedia />));
    expect(classes).toEqual(expect.arrayContaining(["bg-surface", "size-10", "mb-2"]));
    expect(classes).not.toContain("opacity-25");
  });

  it("stands faint and alone, with more room to the title, when it is faint", () => {
    const html = renderToStaticMarkup(<EmptyMedia variant="faint" />);
    const classes = classesOf(html);
    expect(html).toContain('data-variant="faint"');
    expect(classes).toEqual(expect.arrayContaining(["text-fg-muted", "opacity-25", "mb-4"]));
    for (const plate of ["bg-surface", "inset-ring-hairline", "size-10", "mb-2"])
      expect(classes).not.toContain(plate);
  });

  it("sets a faint symbol's size and its finer stroke itself, whatever its Icon was given", () => {
    const classes = classesOf(renderToStaticMarkup(<EmptyMedia variant="faint" />));
    expect(classes).toEqual(
      expect.arrayContaining(["[&_svg]:size-16", "[&_svg_*]:[stroke-width:1.32]"]),
    );
  });

  it("keeps the bare symbol at full strength", () => {
    const classes = classesOf(renderToStaticMarkup(<EmptyMedia variant="bare" />));
    expect(classes).toContain("mb-2");
    expect(classes).not.toContain("opacity-25");
    expect(classes).not.toContain("bg-surface");
  });
});
