/**
 * How a capture puts the whole page into one picture, when `--full-page` (or `--touch`, which
 * implies it) asks for it. Pure, so it is tested without a browser; `capture.ts` acts on it.
 */

/** A window or a page, in CSS pixels. */
export type Size = { width: number; height: number };

/**
 * `none`: the picture is the window. `shot`: Playwright's full-page shot, which reaches past the
 * window. `window`: the window is grown to the page and a plain shot taken.
 *
 * Under forced colours it is `window`: Chromium drops forced colours from a shot that reaches past
 * the window, whose pixels then come out in the normal palette while the page still matches
 * `(forced-colors: active)`. A plain shot of a window the page fits in keeps them.
 */
export type FullPage = "none" | "shot" | "window";

export function fullPageMethod(options: { fullPage: boolean; forcedColors: boolean }): FullPage {
  if (!options.fullPage) return "none";
  return options.forcedColors ? "window" : "shot";
}

/**
 * The window a page fits in whole: as wide and as tall as the page's scroll size, and never
 * smaller than the window it has. Undefined when the page already fits, so the window stays.
 */
export function windowForPage(windowSize: Size, pageSize: Size): Size | undefined {
  if (pageSize.width <= windowSize.width && pageSize.height <= windowSize.height) return undefined;
  return {
    width: Math.max(windowSize.width, pageSize.width),
    height: Math.max(windowSize.height, pageSize.height),
  };
}
