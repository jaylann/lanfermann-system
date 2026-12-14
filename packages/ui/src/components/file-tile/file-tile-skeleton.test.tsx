import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FileGrid } from "@/components/file-grid/file-grid";

import { FileTileSkeleton } from "./file-tile-skeleton";

/** The style of every loading tile's picture well in some markup. */
const wellStyles = (html: string) =>
  Array.from(
    html.matchAll(/<(?:div|span)[^>]*data-shape="block"[^>]*>/g),
    ([tag]) => /style="([^"]*)"/.exec(tag)?.[1],
  );

describe("the shape of a loading tile's picture", () => {
  it("is four to three by default and takes a ratio as the tile does", () => {
    expect(wellStyles(renderToStaticMarkup(<FileTileSkeleton />))).toEqual([undefined]);
    expect(wellStyles(renderToStaticMarkup(<FileTileSkeleton previewRatio={16 / 9} />))).toEqual([
      `aspect-ratio:${16 / 9}`,
    ]);
  });

  it("is the grid's in every loading tile while a FileGrid loads", () => {
    const styles = wellStyles(
      renderToStaticMarkup(<FileGrid aria-label="Folien" loading previewRatio={16 / 9} />),
    );
    expect(styles.length).toBeGreaterThan(1);
    expect(new Set(styles)).toEqual(new Set([`aspect-ratio:${16 / 9}`]));
  });
});
