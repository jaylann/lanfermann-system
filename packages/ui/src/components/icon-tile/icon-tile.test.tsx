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
});
