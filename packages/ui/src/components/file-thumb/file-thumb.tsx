import type { ComponentProps } from "react";

import { mayBeTransparent } from "@/components/attachment/kinds";
import {
  FileKindSymbol,
  type FileSymbolKind,
} from "@/components/file-kind-symbol/file-kind-symbol";
import { Skeleton } from "@/components/skeleton/skeleton";
import { TickGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";

import { FileThumbPicture } from "./file-thumb-picture";

/**
 * When the mark takes the picture's place: under the pointer, with the keyboard on the row, while
 * the row's menu is open or the row is chosen, and while anything in the list is chosen, so more
 * are chosen with a press each.
 */
const markShown =
  "group-hover/thumb:opacity-100 group-focus-visible/row:opacity-100 group-data-popup-open/row:opacity-100 in-data-selected:opacity-100 [tbody:has([data-selected])_&]:opacity-100";
const pictureHides =
  "group-hover/thumb:opacity-0 group-focus-visible/row:opacity-0 group-data-popup-open/row:opacity-0 in-data-selected:opacity-0 [tbody:has([data-selected])_&]:opacity-0";

export type FileThumbProps = Omit<ComponentProps<"span">, "children"> & {
  /** What the file is (`kindOf` tells it from a name and a type), or `folder`. */
  kind: FileSymbolKind;
  /** The picture, small: an image's own address. Without it the kind's symbol stands. */
  src?: string;
  /**
   * The file's name and MIME type. With either, a picture in a format that may be see-through
   * (PNG, WebP, SVG, GIF, AVIF) lies on the quiet checker, so a dark mark does not vanish on a
   * dark well; a JPEG gets none.
   */
  name?: string;
  type?: string;
  /**
   * `contain` (the default): the whole picture inside the square, so a logo or a mark keeps its
   * edges; a see-through one lies on the checker across the whole square. `cover`: the picture
   * fills the square, cropped where it must be, for a list of photos.
   */
  fit?: "cover" | "contain";
  /**
   * `false` for a list nothing is chosen from (a trash, a history): the picture alone, with no
   * mark that would turn up under the pointer and do nothing. A row that can be chosen
   * (`useSelection`) keeps the default, `true`.
   */
  selectable?: boolean;
  /**
   * `md` (the default) is 32px, for a row of a file list. `sm` is 24px, for a row that holds one
   * line of text at the size of a control: a suggestion in a `SearchDock`, an entry in a menu.
   */
  size?: "md" | "sm";
};

/** The square and its corners at each size; the corner is about a fifth of the side. */
const square = {
  md: { box: "size-8", corner: "rounded-sm" },
  sm: { box: "size-6", corner: "rounded-xs" },
} as const;

/**
 * A row's small picture in a list of files (a `Table` with `useSelection`): the image itself,
 * or its kind's symbol on the well. It gives its place to the selection's mark, as the mark of a
 * `FileTile` shows: under the pointer, with the keyboard on its row, while the row is chosen, and
 * while anything in the list is chosen. A press on the mark adds the row to what is chosen or
 * takes it away (`data-selection-toggle`), as Cmd and a click do. The mark is a socket that takes
 * the accent plug and its drawn tick when the row is chosen; it fades in on `snap` and seats on
 * `seat`.
 *
 * In a list nothing is chosen from (`selectable={false}`) it is the picture alone: no mark, and
 * nothing changes under the pointer. A picture that does not load gives way to the kind's
 * symbol. Server-safe (the picture is a small client part of its own).
 *
 * Beside `base.css` its styles are in `app.css`.
 */
export function FileThumb({
  kind,
  src,
  name,
  type,
  fit = "contain",
  selectable = true,
  size = "md",
  className,
  ...props
}: FileThumbProps) {
  const seeThrough =
    (name !== undefined || type !== undefined) && mayBeTransparent({ name: name ?? "", type });
  return (
    <span
      data-slot="file-thumb"
      data-size={size}
      className={cn(
        "group/thumb relative flex shrink-0 items-center justify-center",
        square[size].box,
        className,
      )}
      {...props}
    >
      <span
        data-slot="file-thumb-picture"
        className={cn(
          "flex size-full items-center justify-center overflow-hidden bg-well",
          square[size].corner,
          selectable && ["transition-opacity spring-snap", pictureHides],
        )}
      >
        {src ? (
          <FileThumbPicture src={src} kind={kind} seeThrough={seeThrough} fit={fit} />
        ) : (
          <FileKindSymbol kind={kind} size={16} className="text-fg-muted" />
        )}
      </span>
      {selectable && (
        <span
          aria-hidden
          data-slot="file-thumb-mark"
          // A press on the mark adds the row to what is chosen, or takes it away (`useSelection`).
          data-selection-toggle=""
          className={cn(
            // On a touch screen a press beside the mark still hits it (`touch-target`).
            "touch-target absolute flex size-(--check-size) items-center justify-center rounded-xs bg-surface text-on-accent opacity-0 depth-socket",
            "[transition:opacity_var(--transition-duration-spring-snap)_var(--ease-spring-snap),box-shadow_var(--transition-duration-spring-seat)_var(--ease-spring-seat),background-color_var(--transition-duration-spring-seat)_var(--ease-spring-seat)]",
            markShown,
            "in-data-selected:bg-accent in-data-selected:depth-plug in-data-selected:depth-tone-accent",
          )}
        >
          {/* The tick draws in (short leg first), as a checkbox's does. */}
          <TickGlyph className="opacity-0 transition-[stroke-dashoffset,opacity] spring-snap [stroke-dasharray:1] [stroke-dashoffset:1] in-data-selected:opacity-100 in-data-selected:[stroke-dashoffset:0]" />
        </span>
      )}
    </span>
  );
}

export type FileThumbSkeletonProps = ComponentProps<"span"> & {
  /** The size of the `FileThumb` it stands in for. */
  size?: "md" | "sm";
};

/**
 * The shape of a `FileThumb` in a row that is still loading: the same square with the same
 * corners. Put a `Skeleton` line for the name beside it, inside a `SkeletonGroup`.
 */
export function FileThumbSkeleton({ size = "md", className, ...props }: FileThumbSkeletonProps) {
  return (
    <Skeleton
      shape="block"
      data-slot="file-thumb-skeleton"
      className={cn("shrink-0", square[size].box, square[size].corner, className)}
      {...props}
    />
  );
}
