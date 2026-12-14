import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { IconTile } from "./icon-tile";

/** The classes of the tile's element. */
const classesOf = (html: string) => /class="([^"]*)"/.exec(html)?.[1]?.split(" ") ?? [];

describe("an icon tile", () => {
  it("keeps an edge in forced colours, which drop its ring", () => {
    const classes = classesOf(renderToStaticMarkup(<IconTile className="text-sm font-semibold" />));
    expect(classes).toContain("inset-ring-hairline");
    expect(classes).toContain("forced-colors:border");
    expect(classes).toContain("forced-colors:border-[CanvasText]");
  });

  it("is flat unless asked to be raised", () => {
    const classes = classesOf(renderToStaticMarkup(<IconTile />));
    expect(classes).toContain("bg-surface");
    expect(classes).not.toContain("depth-raised");
  });

  it("wears a fitting's face when raised, at both sizes, with no ring or border of its own", () => {
    for (const size of ["md", "sm"] as const) {
      const html = renderToStaticMarkup(<IconTile variant="raised" size={size} />);
      const classes = classesOf(html);
      expect(html).toContain('data-variant="raised"');
      expect(classes).toEqual(expect.arrayContaining(["bg-raised", "depth-raised"]));
      // `depth-raised` draws the forced-colours outline itself.
      for (const flat of [
        "bg-surface",
        "inset-ring",
        "inset-ring-hairline",
        "forced-colors:border",
      ])
        expect(classes).not.toContain(flat);
    }
  });
});
