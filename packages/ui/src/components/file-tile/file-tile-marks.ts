"use client";

import { createContext } from "react";

/**
 * Where a tile's upload bar, cancel key and selection mark stand while its picture is its own
 * frame (a wide photo, an upright one):
 *
 *   area     on the corners of the tile's picture area, whatever the picture's shape (today):
 *            every tile's marks stand in the same place, but a wide photo's bar lies on the
 *            tile's bare surface under it, and an upright photo's mark beside it.
 *   picture  on the corners of the picture's own frame: the marks lie on the picture, and
 *            stand in a different place from tile to tile.
 *
 * An open pick of Justin's (#290), so it is a switch for the review board
 * (`Components/FileTile`, „Marks on the picture“) and no prop: not exported from the library.
 * A tile whose well is the frame (no picture, a small one, one still loading) is the same in
 * both.
 */
export type FileTileMarks = "area" | "picture";

export const FileTileMarksContext = createContext<FileTileMarks>("area");

/** How far a picture's frame stands in from its well's edges, in CSS pixels. */
export type FrameInset = { x: number; y: number };

/** The inset to keep: the one there was, unless the new one differs. */
export function nextFrameInset(was: FrameInset | null, next: FrameInset | null): FrameInset | null {
  return was?.x === next?.x && was?.y === next?.y ? was : next;
}
