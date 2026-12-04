import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FileThumb } from "./file-thumb";

/** The class of the square the picture stands in. */
const pictureClassOf = (html: string) =>
  /data-slot="file-thumb-picture" class="([^"]*)"/.exec(html)?.[1] ?? "";

describe("FileThumb", () => {
  it("carries the selection's mark, which the picture gives way to", () => {
    const html = renderToStaticMarkup(<FileThumb kind="pdf" />);
    expect(html).toContain('data-slot="file-thumb-mark"');
    expect(html).toContain("data-selection-toggle");
    expect(pictureClassOf(html)).toContain("group-hover/thumb:opacity-0");
  });

  it("is the picture alone in a list nothing is chosen from", () => {
    const html = renderToStaticMarkup(
      <FileThumb kind="image" src="hero.webp" name="hero.webp" selectable={false} />,
    );
    expect(html).not.toContain('data-slot="file-thumb-mark"');
    expect(html).not.toContain("data-selection-toggle");
    // Nothing would take its place, so it never fades: not under the pointer, not when chosen.
    expect(pictureClassOf(html)).not.toContain("opacity-0");
    expect(pictureClassOf(html)).toContain("bg-well");
  });
});
