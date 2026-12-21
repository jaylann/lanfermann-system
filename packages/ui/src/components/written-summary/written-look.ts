"use client";

import { createContext } from "react";

import type { Pace } from "./written-units";

/**
 * The drafts of a written summary that Justin picks from (issue #425). Only the stories set
 * them; once he has picked, the losing forms and this context go.
 */
export type WrittenLook = {
  /** Whether a long text is pressed into a fixed span. */
  pace: Pace;
  /** New words arrive in the accent's colour and dry to the text's. */
  ink: boolean;
  /** A callout's wash is drawn in behind its words, or it fades in like a word. */
  landing: "own" | "fade";
};

export const defaultLook: WrittenLook = {
  pace: "pressed",
  ink: true,
  landing: "own",
};

export const WrittenLookContext = createContext<WrittenLook>(defaultLook);
