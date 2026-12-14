import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FileGrid, FileGridSection } from "@/components/file-grid/file-grid";
import { FileGridSkeleton } from "@/components/file-grid/file-grid-skeleton";

import { FileTile } from "./file-tile";
import { FileTileSkeleton } from "./file-tile-skeleton";

/** The style of every picture well in some markup: a tile's or a loading tile's. */
const wellStyles = (html: string) =>
  Array.from(
    html.matchAll(/<(?:div|span)[^>]*(?:data-slot="file-tile-preview"|data-shape="block")[^>]*>/g),
    ([tag]) => /style="([^"]*)"/.exec(tag)?.[1],
  );

describe("the shape of a loading tile's picture", () => {
  it("is four to three by default and takes a ratio as the tile does", () => {
    expect(wellStyles(renderToStaticMarkup(<FileTileSkeleton />))).toEqual([undefined]);
    expect(wellStyles(renderToStaticMarkup(<FileTileSkeleton previewRatio={16 / 9} />))).toEqual([
      `aspect-ratio:${16 / 9}`,
    ]);
  });

  it("is the grid's in every loading tile of a grid", () => {
    const styles = wellStyles(
      renderToStaticMarkup(<FileGridSkeleton label="Lädt" rows={1} previewRatio={16 / 9} />),
    );
    expect(styles.length).toBeGreaterThan(1);
    expect(new Set(styles)).toEqual(new Set([`aspect-ratio:${16 / 9}`]));
  });

  it("is the grid's while a FileGrid loads", () => {
    const styles = wellStyles(
      renderToStaticMarkup(<FileGrid aria-label="Folien" loading previewRatio={16 / 9} />),
    );
    expect(new Set(styles)).toEqual(new Set([`aspect-ratio:${16 / 9}`]));
  });
});

describe("a FileGrid's ratio", () => {
  it("reaches each of its tiles, and a tile's own wins", () => {
    const html = renderToStaticMarkup(
      <FileGrid aria-label="Folien" previewRatio={16 / 9}>
        <FileGridSection key="folien" label="Folien">
          <FileTile key="a" name="Angebot.pdf" />
          <FileTile key="b" name="Logo.png" previewRatio={1} />
        </FileGridSection>
      </FileGrid>,
    );
    expect(wellStyles(html)).toEqual([`aspect-ratio:${16 / 9}`, "aspect-ratio:1"]);
  });
});
