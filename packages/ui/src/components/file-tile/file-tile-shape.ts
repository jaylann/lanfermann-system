/**
 * The measures of a file tile, shared by `FileTile` and its loading shape (`FileTileSkeleton`),
 * so the two cannot drift apart: a skeleton stands exactly where the tile's parts will stand.
 * No `"use client"`: a skeleton is plain markup and may be a Server Component's fallback.
 */

/** The tile's own padding around its picture and words. */
export const fileTilePad = "p-1";
/**
 * The picture's well: four to three unless it is given a ratio of its own
 * (`previewRatioStyle`), its corners the tile's minus that padding.
 */
export const fileTileWell = "aspect-[4/3] rounded-md";

/**
 * The well's shape where a tile or a grid names one (`previewRatio`, width over height): an
 * inline `aspect-ratio` over the four to three of `fileTileWell`. Nothing for no ratio, or for
 * one that is no positive finite number, so a tile without one keeps the markup it always had.
 */
export function previewRatioStyle(ratio: number | undefined): { aspectRatio: string } | undefined {
  return ratio !== undefined && Number.isFinite(ratio) && ratio > 0
    ? { aspectRatio: String(ratio) }
    : undefined;
}
/** The block of words under the picture. */
export const fileTileText = "flex min-w-0 flex-col px-1.5 pt-2 pb-1";
/** The name's line. */
export const fileTileName = "text-control font-medium";
/** The line of facts under the name, kept even when it is empty. */
export const fileTileMeta = "min-h-[1lh] text-sm";

/** A width and a height in CSS pixels. */
export type Size = { width: number; height: number };

/**
 * Whether a picture drawn at its own size (never larger, contained) reaches its well's width or
 * height. One that does is its own frame; one smaller than the well both ways (a 32px favicon)
 * stands in the full well instead, which keeps its colour, corners and hairline (Justin,
 * 2026-12-15). A picture or a well with no size yet counts as filling it, so nothing changes
 * until both are known.
 */
export function pictureFillsWell(picture: Size, well: Size): boolean {
  if (picture.width <= 0 || picture.height <= 0 || well.width <= 0 || well.height <= 0) {
    return true;
  }
  return picture.width >= well.width || picture.height >= well.height;
}
