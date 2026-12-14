import { createContext } from "react";

import type { Glide } from "@/internal/glide";

/**
 * What a `FileGrid` tells the parts inside it: that they stand in a grid (a tile is then a row
 * of it, for assistive tech), the glide its sections share, so a section that grows moves the
 * sections below it as well, and the shape of its tiles' previews (`previewRatio`), so every
 * row of the grid is as tall.
 */
export type FileGridContextValue = {
  glide: Glide | null;
  inGrid: boolean;
  previewRatio?: number;
};

export const FileGridContext = createContext<FileGridContextValue>({
  glide: null,
  inGrid: false,
});
