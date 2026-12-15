import type { ComponentProps, ReactNode } from "react";

import type { GroundMode, GroundName } from "@/components/ground/ground";
import { cn } from "@/lib/cn";

export type AppFramePreviewProps = Omit<
  ComponentProps<"span">,
  "children" | "aria-label" | "aria-labelledby" | "aria-hidden" | "role"
> & {
  /** The ground the app is shown on. Paper when left out. */
  ground?: GroundName;
  /**
   * The mode it is shown in, whatever the page's: `light` stays light on a dark page, `dark` is
   * dark on a light one, so the two can stand side by side (an appearance choice). Left out, it
   * follows the page, as the app itself would. One level only, as with `Ground`: a `dark` preview
   * inside a light scope on a dark page (`<Ground mode="light">`) comes out light.
   */
  mode?: GroundMode;
  /** The sidebar open, with its names (the default), or collapsed to its rail of symbols. */
  sidebar?: "open" | "rail";
  /**
   * What the sidebar stands on. `ground` (the default): the page's own ground behind a hairline,
   * as the kit's `Sidebar` stands. `quiet`: a quieter surface of its own (`surface-quiet`), still
   * behind the hairline, for an app whose sidebar is set apart from its page. Its current row
   * then stands on the page's ground instead of the tint.
   */
  sidebarSurface?: "ground" | "quiet";
  /**
   * The brand in the open sidebar's header, as the real header draws it: a `Wordmark` at 20, or
   * a project's icon beside its name. It is drawn at the sidebar's real size and shrunk with the
   * rest of the picture. A bar stands in its place when it draws nothing (left out, `null`,
   * `false`).
   */
  brand?: ReactNode;
  /**
   * The brand on the rail, where the word does not fit: a `Logomark` at 20, a project's icon.
   * Drawn at real size and shrunk as `brand` is. A small block stands in when it draws nothing.
   */
  mark?: ReactNode;
  /**
   * What the picture shows, for assistive tech: „Die Seitenleiste auf Tinte, dunkel“. With it the
   * preview is an image of that name (`role="img"`); without it, it is hidden from assistive
   * tech, for where the words beside it already say what it shows (the name of a choice). The
   * only way to name it: `aria-label`, `role` and `aria-hidden` are not taken.
   */
  label?: string;
};

/**
 * The picture is an app 800px (50rem) wide, drawn at the preview's width. Every length inside is
 * a share of that width (`cqw`), one `cqw` standing for 8px of the app: its open sidebar is 240px
 * (30cqw), its rail 48px (6cqw), its rows 32px (4cqw), as the kit's `Sidebar` measures them. The
 * brand and the mark are drawn at real size and shrunk by this scale, the preview's width over
 * 800px, so a `Wordmark` at 20 keeps its place in the header at any size.
 */
const shrunk = "[scale:tan(atan2(100cqw,50rem))]";

/** A line of text, drawn as a rounded bar. */
const bar = "block shrink-0 rounded-full";

/*
 * What a bar or a block is drawn in. Forced colours paint every fill in the canvas colour, which
 * left the frame, the sidebar's edge and the card with nothing in them. There a stand-in is
 * drawn in the reader's text colours, as a `Skeleton` is: a title, the brand and the card's
 * heading in the text colour, the quiet lines and symbols in the quiet one. The picture no
 * longer shows a ground there, only the app's layout.
 */
const strong = "bg-fg forced-colors:bg-[CanvasText]";
const accent = "bg-accent forced-colors:bg-[CanvasText]";
const quiet = "bg-line forced-colors:bg-[GrayText]";

/** A row of the sidebar: a symbol and, while open, its name. The first is the current place. */
const row = "flex h-[4cqw] shrink-0 items-center gap-[1cqw] rounded-[1cqw] ps-[1cqw]";

/** The current place: a tint, and an edge in forced colours, as on the `Sidebar`'s own entry. */
const current = "forced-colors:outline forced-colors:-outline-offset-1";
/**
 * The current place's wash, by what the sidebar stands on. On the quiet surface the tint is no
 * wash at all on Tint and Indigo, where the two are the same colour, so there the place takes
 * the page's own ground.
 */
const currentWash = { ground: "bg-tint", quiet: "bg-ground" } as const;

/** The names of the entries, by width: three places, then a group of two. */
const entries = [
  ["w-[11cqw]", "w-[14cqw]", "w-[9cqw]"],
  ["w-[12cqw]", "w-[8cqw]"],
];

/**
 * Whether a brand or a mark draws something. `null`, `undefined`, `true`, `false` and `""` render
 * nothing (`brand={project.icon && <Icon />}`), so the stand-in takes their place.
 */
function draws(node: ReactNode): boolean {
  return node !== null && node !== undefined && typeof node !== "boolean" && node !== "";
}

/**
 * What stands in the sidebar's header: the caller's brand (open) or mark (rail), drawn in the
 * real header's box and shrunk from its start, or a placeholder of the same weight.
 */
function HeaderBrand({ open, brand, mark }: { open: boolean; brand: ReactNode; mark: ReactNode }) {
  if (open && !draws(brand)) {
    return <span className={cn(bar, "ms-[1cqw] h-[1.75cqw] w-[13cqw]", strong)} />;
  }
  if (open) {
    // The real header's row, 224 by 32, its brand 8px in.
    return (
      <span
        className={cn(
          "absolute top-1/2 left-0 flex h-8 w-56 origin-left -translate-y-1/2 items-center gap-2 ps-2 text-control font-medium",
          shrunk,
        )}
      >
        {brand}
      </span>
    );
  }
  if (!draws(mark)) {
    return (
      <span className="flex w-[4cqw] justify-center">
        <span className={cn("block size-[2.5cqw] rounded-[0.5cqw]", strong)} />
      </span>
    );
  }
  // The rail's square, 32 by 32, the mark in its middle.
  return (
    <span
      className={cn(
        "absolute top-1/2 left-0 flex size-8 origin-left -translate-y-1/2 items-center justify-center",
        shrunk,
      )}
    >
      {mark}
    </span>
  );
}

/**
 * A picture of an app on a ground: a sidebar, open or on its rail, with the brand in its header,
 * on the page's ground or on a quieter surface of its own (`sidebarSurface`), and beside it a
 * page with its title and a card. Bars stand for the text, so nothing needs to
 * be read. For where a choice is shown rather than described: the thumbnails of an appearance
 * setting (one per ground and mode), a brand seen in the sidebar it will stand in.
 *
 * It holds nothing that can be pressed or focused, and is not the kit's `Sidebar` made small:
 * give `brand` and `mark` drawings, not links. Its sidebar, where they stand, is `inert`, so even
 * a link there is neither focused nor pressed; a press on the picture still reaches what holds
 * it (a `RadioCard`). It is a picture only, so `label` names it or it is hidden; the words of a
 * choice that shows it stand beside it.
 *
 * It takes the width of what it stands in (`w-full`) and is 16:10, everything inside in
 * proportion to its width; give it a width where it stands in a row that sizes by content. Made
 * of `span`s, so it may stand in a `RadioCard`'s label, a button or a link. Server-safe.
 */
export function AppFramePreview({
  ground = "paper",
  mode,
  sidebar = "open",
  sidebarSurface = "ground",
  brand,
  mark,
  label,
  className,
  ...props
}: AppFramePreviewProps) {
  const open = sidebar === "open";
  return (
    <span
      // The caller's attributes first: its ground, mode and name are the preview's own.
      {...props}
      data-slot="app-frame-preview"
      data-theme={ground}
      data-mode={mode}
      data-sidebar={sidebar}
      data-sidebar-surface={sidebarSurface}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={cn(
        "@container flex aspect-[16/10] w-full overflow-hidden rounded-md border border-line bg-ground text-fg",
        className,
      )}
    >
      <span
        data-slot="app-frame-preview-sidebar"
        // A caller's brand or mark can never be reached, whatever it is.
        inert
        className={cn(
          "flex shrink-0 flex-col overflow-hidden border-r border-hairline px-[1cqw]",
          sidebarSurface === "quiet" ? "bg-surface-quiet" : "bg-ground",
          open ? "w-[30cqw]" : "w-[6cqw]",
        )}
      >
        <span
          data-slot="app-frame-preview-brand"
          className="relative flex h-[6cqw] shrink-0 items-center"
        >
          <HeaderBrand open={open} brand={brand} mark={mark} />
        </span>
        <span className="flex flex-col gap-[2cqw] pt-[1cqw]">
          {entries.map((group, groupIndex) => (
            <span key={group.join()} className="flex flex-col gap-[0.25cqw]">
              {group.map((width, index) => (
                <span
                  key={width}
                  className={cn(
                    row,
                    open ? "w-full" : "w-[4cqw]",
                    groupIndex === 0 && index === 0 && [current, currentWash[sidebarSurface]],
                  )}
                >
                  <span className={cn("block size-[2cqw] shrink-0 rounded-[0.5cqw]", quiet)} />
                  {open ? <span className={cn(bar, "h-[1.25cqw]", quiet, width)} /> : null}
                </span>
              ))}
            </span>
          ))}
        </span>
      </span>
      <span
        data-slot="app-frame-preview-page"
        className="flex min-w-0 flex-1 flex-col gap-[3cqw] px-[4cqw] pt-[2cqw] pb-[4cqw]"
      >
        <span className={cn(bar, "h-[2cqw] w-[24cqw]", strong)} />
        <span
          data-slot="app-frame-preview-card"
          className="flex flex-1 flex-col gap-[1.75cqw] rounded-[1.5cqw] border border-hairline bg-surface p-[3cqw]"
        >
          <span className={cn(bar, "h-[1.5cqw] w-[14cqw]", accent)} />
          <span className={cn(bar, "h-[1.25cqw] w-[38cqw] max-w-full", quiet)} />
          <span className={cn(bar, "h-[1.25cqw] w-[30cqw] max-w-full", quiet)} />
        </span>
      </span>
    </span>
  );
}
