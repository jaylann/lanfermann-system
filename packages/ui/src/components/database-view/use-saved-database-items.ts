"use client";

import { useState } from "react";

import type { DatabaseItem } from "./types";

/**
 * A database's records as saved here, for a page that keeps them on a server: `save` shows a
 * change at once (in `onItemsChange`, before the server is asked), and it stays, whatever else
 * draws the page again, until the server's next render brings new `items`, which then replace it.
 * So a saved change never jumps back while the refresh is on its way, and what the server sends
 * afterwards has the last word. Hand `shown` to the view's `items`; to take a refused change
 * back, `save` the server's `items` again.
 *
 * New means another array: the same `items` drawn again keep what was saved here. Any new array
 * replaces the whole of it, also a refresh that answers an earlier save while a later one is
 * still on its way, so a page that saves often refreshes once its last save is done.
 */
export function useSavedDatabaseItems<T extends readonly DatabaseItem[]>(
  items: T,
): readonly [shown: T, save: (next: T) => void] {
  const [shown, setShown] = useState(items);
  // State that follows a prop, compared while rendering as React asks.
  const [given, setGiven] = useState(items);
  if (given !== items) {
    setGiven(items);
    setShown(items);
  }
  return [shown, setShown];
}
