"use client";

import { type RefObject, useLayoutEffect, useState } from "react";

/** Where a picture stands: on its way, there, or not to be had. */
export type PictureStatus = "loading" | "loaded" | "failed";

export type PictureLoad = {
  status: PictureStatus;
  /**
   * The picture was there when it was first looked at: from the cache, or loaded by the
   * server's page before it woke up. It is shown as it stands, without a fade.
   */
  instant: boolean;
  /** For the picture's `onLoad`. */
  onLoad: () => void;
  /** For the picture's `onError`. */
  onError: () => void;
};

/**
 * Follows the loading of one `<img>` at `src`, for a picture that fades in once it has loaded
 * and gives way to something else where it cannot be loaded.
 *
 * The contract: `pictureRef` is the `<img>`'s ref, the handlers go on it, and the `<img>` takes
 * `key={src}`, so a new address is a new element whose `complete` speaks of that address
 * alone. A new address starts over at `loading`.
 *
 * A picture may have loaded (or failed) before React was listening: one from the cache, or one
 * the server's page loaded before it hydrated. Its events are gone, so the element itself is
 * asked before the first paint. A lazy picture that has not started yet has no `currentSrc`
 * and is left to its events.
 */
export function usePictureLoad(
  pictureRef: RefObject<HTMLImageElement | null>,
  src: string,
): PictureLoad {
  const [seen, setSeen] = useState<{ src: string; status: PictureStatus; instant: boolean }>({
    src,
    status: "loading",
    instant: false,
  });
  // Compared while rendering, as React asks for state that follows a prop.
  if (seen.src !== src) setSeen({ src, status: "loading", instant: false });

  useLayoutEffect(() => {
    const element = pictureRef.current;
    if (!element?.complete || element.currentSrc === "") return;
    setSeen({ src, status: element.naturalWidth > 0 ? "loaded" : "failed", instant: true });
  }, [pictureRef, src]);

  const settle = (status: PictureStatus) =>
    setSeen((was) => (was.src === src ? { ...was, status } : was));
  return {
    status: seen.src === src ? seen.status : "loading",
    instant: seen.src === src && seen.instant,
    onLoad: () => settle("loaded"),
    onError: () => settle("failed"),
  };
}
