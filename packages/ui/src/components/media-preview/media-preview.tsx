"use client";

import { type ComponentProps, useEffect, useLayoutEffect, useRef, useState } from "react";

import { kindOf, mayBeTransparent, typeWord } from "@/components/attachment/kinds";
import {
  FileKindSymbol,
  type FileSymbolKind,
} from "@/components/file-kind-symbol/file-kind-symbol";
import { Link } from "@/components/link/link";
import { cn } from "@/lib/cn";
import { useMediaQuery } from "@/lib/use-media-query";
import { useLocale } from "@/locale/locale";

/** A picture's or a video's own size in pixels. */
export type NaturalSize = { width: number; height: number };

export type MediaPreviewProps = Omit<ComponentProps<"div">, "children"> & {
  /** Where the file can be loaded from. */
  src: string;
  /** Its name, which names the preview for assistive tech and, with `type`, tells its kind. */
  name: string;
  /** Its MIME type. Without it the extension says what it is. */
  type?: string;
  /** What it is, where name and type cannot tell. */
  kind?: FileSymbolKind;
  /** Called with a picture's or a video's own size once it has loaded: 1600 × 900. */
  onNaturalSize?: (size: NaturalSize) => void;
  /**
   * How a PDF is shown. `frame`: in the browser's own viewer. `link`: its symbol with a link
   * that opens it in a new tab, and no frame at all. `auto` (the default): the link on a touch
   * device, where browsers draw no PDF inside a page, the frame elsewhere.
   */
  pdf?: "auto" | "frame" | "link";
  /** The words of the link that opens a PDF: „PDF öffnen“. */
  openLabel?: string;
  /**
   * Where the link that opens a PDF leads, where that is not `src`: the file's own address,
   * while the preview loads one that changes with every version (`?v=…`) so it never shows an
   * old one from the cache. `src` without it.
   */
  href?: string;
  /**
   * Room above a PDF's frame. `keys`: a row of small keys (`size="sm"`, 12px from the edge)
   * stays free above the frame, for an inspector that draws its keys in the preview's top
   * corner, where they would cover the viewer's own bar. The frame is then laid over the box
   * and no longer gives it a height: give the preview its height (a class, or the room it
   * fills), or it stays 160px tall. `none` (the default): the frame fills the box, at least
   * 320px tall. Pictures and videos are not moved: keys may stand over them.
   */
  frameInset?: "none" | "keys";
};

/**
 * The room `frameInset="keys"` leaves above a PDF's frame: a small key's height with 12px above
 * and below it, so it follows the density. The frame is given its height rather than both its
 * edges: a frame is a replaced element, which a top and a bottom do not stretch.
 */
const belowKeys = {
  frame: "absolute inset-x-0 bottom-0 h-[calc(100%-var(--control-sm)-1.5rem)] w-full",
  symbol: "top-[calc(var(--control-sm)+1.5rem)]",
};

/**
 * A picture, which fades in on `settle` once it has loaded and then reports its own size. Its
 * box is the picture as it is drawn (contained, never larger than its own size), so one that
 * may be see-through has the `checker` as that box's background: behind the picture only,
 * fading in with it, and gone with it when the symbol takes its place.
 */
function Picture({
  src,
  name,
  seeThrough,
  onLoaded,
  onFail,
}: {
  src: string;
  name: string;
  seeThrough: boolean;
  onLoaded: (size: NaturalSize) => void;
  onFail: () => void;
}) {
  const picture = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const report = useRef(onLoaded);
  useEffect(() => {
    report.current = onLoaded;
  });
  // A picture from the cache may have loaded before React was listening.
  useLayoutEffect(() => {
    const element = picture.current;
    if (!element?.complete || element.naturalWidth === 0) return;
    setLoaded(true);
    report.current({ width: element.naturalWidth, height: element.naturalHeight });
  }, []);
  return (
    <img
      ref={picture}
      src={src}
      alt={name}
      decoding="async"
      draggable={false}
      data-slot="media-preview-picture"
      data-loaded={loaded ? "" : undefined}
      onLoad={(event) => {
        // A picture the page already holds is complete at once (reported above) and fires
        // its load after that: its size is said once.
        if (loaded) return;
        setLoaded(true);
        onLoaded({
          width: event.currentTarget.naturalWidth,
          height: event.currentTarget.naturalHeight,
        });
      }}
      onError={onFail}
      className={cn(
        "h-auto max-h-full w-auto max-w-full opacity-0 transition-opacity spring-settle data-loaded:opacity-100",
        seeThrough && "checker",
      )}
    />
  );
}

/**
 * What a file holds, shown in an inspector or a dialog: a picture contained on the well (its own
 * size reported once it has loaded, `onNaturalSize`, for a fact line like „1600 × 900 px“), a
 * video or a piece of audio with the browser's own controls (only its length is loaded until it
 * is played), a PDF in the browser's own viewer, and for anything else the symbol of its kind,
 * large, with its type. A picture that cannot be loaded gives its place to the symbol. Nothing
 * travels: the picture fades in on `settle`. A picture that may be see-through (a PNG, WebP,
 * SVG, GIF, AVIF or icon, by `type` or else by the name's extension) lies on the quiet
 * `checker`, behind the picture only, so a black logo shows in the dark and a white one in the
 * light; a JPEG keeps the plain well.
 *
 * Give it its height (a class, or the room of the inspector); it fills it. An inspector that
 * draws keys in the preview's top corner keeps them off a PDF's viewer with `frameInset="keys"`,
 * and one that previews a versioned address opens the plain one with `href`.
 *
 * Beside `base.css` its styles are in `app.css`.
 */
export function MediaPreview({
  src,
  name,
  type,
  kind: kindProp,
  onNaturalSize,
  pdf = "auto",
  openLabel,
  href,
  frameInset = "none",
  className,
  ...props
}: MediaPreviewProps) {
  const { messages } = useLocale();
  const kind = kindProp ?? kindOf({ name, type });
  // A phone or tablet draws no PDF inside a page: there the frame would stay an empty box.
  const touch = useMediaQuery("(hover: none) and (pointer: coarse)");
  const framed = pdf === "frame" || (pdf === "auto" && !touch);
  // The address whose picture failed: a new address is tried again.
  const [failed, setFailed] = useState<string | null>(null);
  const shown = failed === src ? "symbol" : kind;
  return (
    <div
      data-slot="media-preview"
      data-kind={kind}
      className={cn(
        "relative flex min-h-40 items-center justify-center overflow-hidden rounded-lg bg-well",
        // Its edge: a hairline drawn inside it, over what it shows.
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring after:inset-ring-hairline",
        className,
      )}
      {...props}
    >
      {shown === "image" ? (
        <Picture
          key={src}
          src={src}
          name={name}
          seeThrough={mayBeTransparent({ name, type })}
          onLoaded={(size) => onNaturalSize?.(size)}
          onFail={() => setFailed(src)}
        />
      ) : shown === "video" ? (
        <video
          src={src}
          controls
          preload="metadata"
          aria-label={name}
          data-slot="media-preview-video"
          onLoadedMetadata={(event) =>
            onNaturalSize?.({
              width: event.currentTarget.videoWidth,
              height: event.currentTarget.videoHeight,
            })
          }
          className="max-h-full max-w-full"
        />
      ) : shown === "audio" ? (
        <div className="flex w-full flex-col items-center gap-4 p-6">
          <FileKindSymbol kind="audio" size={48} className="text-fg-muted" />
          <audio
            src={src}
            controls
            preload="metadata"
            aria-label={name}
            data-slot="media-preview-audio"
            className="w-full max-w-sm"
          />
        </div>
      ) : shown === "pdf" ? (
        <>
          {/* The symbol stands behind the frame, which has no face of its own: while the
              viewer loads, and where a browser draws none, the box still says what it holds.
              Without a frame it is what is shown, with the way to open the file. */}
          <div
            data-slot="media-preview-symbol"
            className={cn(
              "flex flex-col items-center gap-2 p-6",
              framed && "absolute inset-0 justify-center",
              // In the middle of the frame it stands behind.
              framed && frameInset === "keys" && belowKeys.symbol,
            )}
          >
            <FileKindSymbol kind="pdf" size={48} className="text-fg-muted" />
            <span className="text-sm text-fg-muted">
              {typeWord({ name, type }, messages.attachment.kinds)}
            </span>
            {!framed && (
              <Link external href={href ?? src} className="mt-1 text-control">
                {openLabel ?? messages.mediaPreview.open}
              </Link>
            )}
          </div>
          {framed && (
            <iframe
              src={src}
              title={name}
              loading="lazy"
              data-slot="media-preview-document"
              className={cn(
                "border-0",
                frameInset === "keys" ? belowKeys.frame : "relative size-full min-h-80",
              )}
            />
          )}
        </>
      ) : (
        <div data-slot="media-preview-symbol" className="flex flex-col items-center gap-2 p-6">
          <FileKindSymbol kind={kind} size={48} className="text-fg-muted" />
          {kind !== "folder" && (
            <span className="text-sm text-fg-muted">
              {typeWord({ name, type }, messages.attachment.kinds)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
