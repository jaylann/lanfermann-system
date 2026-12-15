"use client";

import { useRef } from "react";

import {
  FileKindSymbol,
  type FileSymbolKind,
} from "@/components/file-kind-symbol/file-kind-symbol";
import { usePictureLoad } from "@/internal/picture-load";
import { cn } from "@/lib/cn";

/**
 * The picture of a `FileThumb`. It is a part of its own because it keeps one thing in mind: an
 * address whose picture did not load shows the kind's symbol instead of the browser's broken
 * image, until another address is given. That holds for a picture that failed before React was
 * listening as well (the server's page asks for it before it wakes up): the element itself is
 * asked when the part mounts (`usePictureLoad`), as a `FileTile` does.
 */
export function FileThumbPicture({
  src,
  kind,
  seeThrough,
  symbolSize = 16,
  fit = "cover",
}: {
  src: string;
  kind: FileSymbolKind;
  seeThrough: boolean;
  /** `cover` fills the square and may crop; `contain` shows the whole picture inside it. */
  fit?: "cover" | "contain";
  /** The size of the symbol that stands in for a picture that did not load. */
  symbolSize?: number;
}) {
  const picture = useRef<HTMLImageElement>(null);
  const load = usePictureLoad(picture, src);
  if (load.status === "failed")
    return <FileKindSymbol kind={kind} size={symbolSize} className="text-fg-muted" />;
  return (
    <img
      // A new address is a new element, so `complete` speaks of that address alone.
      key={src}
      ref={picture}
      src={src}
      alt=""
      loading="lazy"
      draggable={false}
      onLoad={load.onLoad}
      onError={load.onError}
      className={cn(
        fit === "cover" && "size-full object-cover",
        // A see-through picture that is contained still fills the box, and is drawn whole inside
        // it, so the checker (finer here, for a square of 32px) covers the whole square, the
        // bands beside the picture too (Justin, 2026-11-28). An opaque one is a box of the
        // picture's own shape, with the well in the bands.
        fit === "contain" &&
          (seeThrough ? "size-full object-contain" : "h-auto max-h-full w-auto max-w-full"),
        seeThrough && "checker [--checker-cell:0.25rem]",
      )}
    />
  );
}
