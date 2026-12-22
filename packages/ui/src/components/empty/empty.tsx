import type { ComponentProps } from "react";

import { Card } from "@/components/card/card";
import { iconTile } from "@/components/icon-tile/icon-tile";
import { cn } from "@/lib/cn";

export type EmptyProps = ComponentProps<"div"> & {
  /**
   * `page` (the default): the whole content of a page or a large panel. `inline`: inside
   * something else, a table without rows, a card, a list in a sheet.
   */
  size?: "page" | "inline";
};

/**
 * Straight in a `Card` (or in a `Loaded` there), the 20px its bar keeps at the sides; anywhere
 * else nothing, since what stands around it (a `CardContent`, a panel) brings the inset. A
 * property, so a caller's `px-*` replaces it in the merge.
 */
const cardInset =
  "px-(--empty-inset) [--empty-inset:0px] [[data-slot=card]>&]:[--empty-inset:1.25rem] [[data-slot=card]>[data-slot=loaded]>&]:[--empty-inset:1.25rem]";

/**
 * What stands where a list, a table or a page has nothing in it yet. It is read, so it is flat.
 * Put an `EmptyMedia` with a symbol, an `EmptyTitle`, an `EmptyText` and the first step in
 * `EmptyActions` inside.
 *
 * The title is the fact, said to the reader ("Sie haben noch kein Angebot geschrieben."). The
 * text says what will appear here, and when. The button is the first step, the thing and then
 * the action ("Erstes Angebot schreiben"). A search that finds nothing is a different case: one
 * sentence that names the kind of thing that was looked for, and no button.
 *
 * Its lines are held to 24rem. With a first step (`EmptyActions`) the measure widens to 36rem,
 * so a line of code, a sample address or two keys stand in one row rather than wrap into a
 * column; a `max-w-*` in `className` sets the measure instead, with a step or without.
 *
 * A page-size one stands in the middle of the room its parent leaves it: in a flex column that
 * fills the window under the page's header (an app page's body, `flex flex-1 flex-col`), it is
 * centred on both axes. In a block parent it is centred across and stands at the top. An inline
 * one is only ever centred across.
 *
 * Straight in a `Card`, under its `CardBar` or in a `Loaded` there, an inline one keeps its lines
 * 20px clear of the card's edges; in a `CardContent` it takes that part's inset. In a card with
 * padding of its own (`p-5`) give it `px-0`, or it stands in twice.
 */
export function Empty({ size = "page", className, ...props }: EmptyProps) {
  return (
    <div
      data-slot="empty"
      data-size={size}
      className={cn(
        "group/empty flex w-full flex-col items-center text-center",
        // The measure as a property, so a caller's `max-w-*` replaces it (in the merge) whether or
        // not a step is there; a widening `has-…:max-w-xl` would outrank it by specificity.
        "max-w-(--empty-measure) [--empty-measure:24rem] has-data-[slot=empty-actions]:[--empty-measure:36rem]",
        // Auto margins on the y axis take the free room of a flex column or a grid area, and are
        // nothing in a block.
        size === "page" ? "m-auto gap-2 py-16" : ["mx-auto gap-1.5 py-8", cardInset],
        className,
      )}
      {...props}
    />
  );
}

export type EmptyCardProps = ComponentProps<"div">;

/**
 * An empty state on a card of its own, in place of a block of an app's page that has nothing to
 * show: a report with nothing in its range, recordings when there are none. It is the inline
 * `Empty` on a `Card`, its lines kept clear of the card's edges, so it stands in the row of
 * cards as that block with nothing in it. Put the block's own symbol in `EmptyMedia`, the fact
 * in `EmptyTitle` (`level={3}` under a section's heading, 2 in place of a whole tab), what will
 * appear in `EmptyText` and, where there is one, the first step in `EmptyActions`. With a step
 * its measure widens from 24rem to 36rem, as every `Empty`'s does, so two keys or a line of
 * code stand in one row rather than wrap into a column; give the card the room.
 *
 * Inside something that already has a frame (a panel, a dialog), use `Empty size="inline"`.
 * `className` and the rest go to the card. Server-safe.
 */
export function EmptyCard({ children, ...props }: EmptyCardProps) {
  return (
    <Card {...props}>
      <Empty size="inline">{children}</Empty>
    </Card>
  );
}

export type EmptyMediaProps = ComponentProps<"div"> & {
  /**
   * `tile` (the default): the symbol stands in a small plate with a hairline. `bare`: the
   * symbol alone. `faint`: the symbol alone, large and faint, for a page-size `Empty` that
   * stands open on the page with no card around it.
   */
  variant?: "tile" | "bare" | "faint";
};

/**
 * The symbol above the title: an `Icon` at 20px (18px in an inline one). A `faint` one sets
 * its own size and stroke, so its `Icon` needs neither. It is decoration.
 */
export function EmptyMedia({ variant = "tile", className, ...props }: EmptyMediaProps) {
  return (
    <div
      data-slot="empty-media"
      data-variant={variant}
      aria-hidden
      className={cn(
        "mb-2 flex shrink-0 items-center justify-center text-fg-muted",
        // The plate is the `IconTile`'s, a size smaller in an inline empty state.
        variant === "tile" && [
          iconTile.face,
          iconTile.md,
          "group-data-[size=inline]/empty:size-9 group-data-[size=inline]/empty:rounded-md",
        ],
        // As a watermark card's symbol is drawn: quiet text, faint (a quarter of its strength
        // here, with nothing behind it), and its stroke 5.5% of the size where an icon's is
        // 7.5%: 1.32 on Hugeicons' 24px grid, CSS over the attributes `Icon` writes, so 3.5px
        // at 64. A big symbol keeps more room to the title.
        variant === "faint" && "mb-4 opacity-25 [&_svg]:size-16 [&_svg_*]:[stroke-width:1.32]",
        className,
      )}
      {...props}
    />
  );
}

export type EmptyTitleProps = ComponentProps<"h2"> & {
  /** The heading level it has in the page's outline. */
  level?: 2 | 3 | 4;
};

/** The fact, as a sentence with its full stop. */
export function EmptyTitle({ level = 2, className, ...props }: EmptyTitleProps) {
  const Tag = `h${level}` as const;
  return (
    <Tag
      data-slot="empty-title"
      className={cn(
        "leading-snug font-semibold text-balance text-fg",
        "text-lg group-data-[size=inline]/empty:text-control group-data-[size=inline]/empty:font-medium",
        className,
      )}
      {...props}
    />
  );
}

/** What will appear here, and when: one or two sentences. */
export function EmptyText({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="empty-text"
      className={cn(
        "text-pretty text-fg-muted",
        "text-control group-data-[size=inline]/empty:text-sm",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The first step, as a `Button`; a second, quieter way beside it at most. Or what has to be
 * copied for it (a line of code, a sample address): the row is as wide as the measure, so a
 * `w-full` block in it takes the whole 36rem, and keys stand centred in it.
 */
export function EmptyActions({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-actions"
      className={cn(
        // Stretched across the column: centred (the Empty's `items-center`) it would be only as
        // wide as its content, and a `w-full` child would have nothing to fill.
        "mt-4 flex flex-wrap items-center justify-center gap-2 self-stretch group-data-[size=inline]/empty:mt-3",
        className,
      )}
      {...props}
    />
  );
}
