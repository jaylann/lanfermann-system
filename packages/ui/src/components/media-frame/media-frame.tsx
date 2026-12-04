"use client";

import { type ComponentProps, type ReactNode, useRef } from "react";

import { usePictureLoad } from "@/internal/picture-load";
import { cn } from "@/lib/cn";

export type MediaFrameProps = Omit<ComponentProps<"span">, "children"> & {
  /**
   * The picture's address. It loads when the frame comes near the window. Without one
   * (`undefined`, `null` or empty) the `fallback` stands on the well.
   */
  src?: string | null;
  /**
   * What the picture shows, for assistive tech: „Titelfolie: Angebot Website-Relaunch“. Empty
   * (`""`) where the words beside the frame already say it, as under a tile's title.
   */
  alt: string;
  /**
   * The frame's width over its height, as a number: `16 / 9` (the default), `4 / 3`, `1`, or a
   * picture's own `width / height`. The picture fills the frame and is cropped where it must be.
   */
  ratio?: number;
  /**
   * What stands on the well where there is no picture, or where it cannot be loaded: the title
   * of what it shows, or a symbol. It fills the frame and stands in its middle, muted, unless it
   * lays itself out (`size-full` and its own alignment). Without it the well stays empty. The
   * frame may stand in a button or a link, so write it with `span`s, not `div`s.
   */
  fallback?: ReactNode;
};

/**
 * A picture of something larger, at a fixed ratio on the well: the cover of a deck in a gallery,
 * a slide in a filmstrip, a page's preview. The picture fills the frame (`cover`) and fades in
 * on `settle` once it has loaded, on a short fade under reduced motion; one that was already there (from
 * the cache, or loaded before the page woke up) is simply shown. Where there is none, or it
 * cannot be loaded, the `fallback` takes its place, so nothing ever shows a broken image.
 *
 * It takes the width of what it stands in (`w-full`), also in a flex row; a narrower one takes a
 * width of its own (`w-28`), and the ratio gives the height. Its corners are 8px; a small one in
 * a strip takes `rounded-sm`. As a `FileTile`'s `preview` it leaves its edge to the tile's well.
 * It is a `span`, so it may stand in a button or a link. For a file's own picture, contained and
 * never cropped, use a `FileTile` or a `MediaPreview`.
 */
export function MediaFrame({
  src,
  alt,
  ratio = 16 / 9,
  fallback,
  className,
  style,
  ...props
}: MediaFrameProps) {
  const pictureRef = useRef<HTMLImageElement>(null);
  const address = src || undefined;
  const picture = usePictureLoad(pictureRef, address ?? "");
  return (
    <span
      data-slot="media-frame"
      style={{ aspectRatio: String(ratio), ...style }}
      className={cn(
        "relative block w-full overflow-hidden rounded-md bg-well",
        // Its edge: a hairline drawn inside it, over the picture, as on a file tile's well. In
        // that well it is left to the well, which draws its own.
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring after:inset-ring-hairline in-data-[slot=file-tile-preview]:after:hidden",
        className,
      )}
      {...props}
    >
      {address !== undefined && picture.status !== "failed" ? (
        <img
          // A new address is a new picture: `complete` then speaks of it alone.
          key={address}
          ref={pictureRef}
          src={address}
          alt={alt}
          loading="lazy"
          decoding="async"
          // Dragging the tile or the strip it stands in moves that, not its picture.
          draggable={false}
          data-slot="media-frame-picture"
          data-loaded={picture.status === "loaded" ? "" : undefined}
          data-instant={picture.instant ? "" : undefined}
          onLoad={picture.onLoad}
          onError={picture.onError}
          className="absolute inset-0 size-full object-cover opacity-0 transition-opacity spring-settle data-instant:transition-none data-loaded:opacity-100"
        />
      ) : fallback === undefined || fallback === null ? null : (
        <span
          data-slot="media-frame-fallback"
          className="absolute inset-0 flex items-center justify-center text-fg-muted"
        >
          {fallback}
        </span>
      )}
    </span>
  );
}
