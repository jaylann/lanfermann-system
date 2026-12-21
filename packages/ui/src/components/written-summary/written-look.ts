"use client";

import { createContext } from "react";

import type { Pace } from "./written-units";

/**
 * The drafts of a written summary that Justin picks from (issue #425). Only the stories set
 * them; once he has picked, the losing forms and this context go.
 */
export type WrittenLook = {
  /** How a callout stands in the text. */
  callouts: "marker" | "fitting" | "underline" | "disc";
  /** Whether a long text is pressed into a fixed span. */
  pace: Pace;
  /** New words arrive in the accent's colour and dry to the text's. */
  ink: boolean;
  /** A callout lands in its own way (its wash is drawn, its plate seats), or fades like a word. */
  landing: "own" | "fade";
  /** The foot: one quiet line, or with the writer's mark as a small raised seal. */
  provenance: "line" | "seal";
};

export const defaultLook: WrittenLook = {
  callouts: "marker",
  pace: "pressed",
  ink: true,
  landing: "own",
  provenance: "line",
};

export const WrittenLookContext = createContext<WrittenLook>(defaultLook);
