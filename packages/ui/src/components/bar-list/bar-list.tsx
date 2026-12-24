"use client";

import type { useRender } from "@base-ui/react/use-render";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useLayoutEffect,
  useRef,
} from "react";

import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { forcedWash } from "@/internal/chart/forced-colors";
import {
  axisFormat,
  chartFormat,
  type ChartFormatFunction,
  type ChartNumberFormat,
} from "@/internal/chart/format";
import { useLive } from "@/internal/presence";
import { useReducedMotion } from "@/internal/reduced-motion";
import { renderAs } from "@/internal/render-as";
import { fillStyle, troughFill, troughTrack } from "@/internal/trough";
import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";
import { useLocale } from "@/locale/locale";

export type BarListItem = {
  /** What the row is: a customer, a page, a source. */
  name: string;
  value: number;
  /** Stays the same while the row moves; the name when left out. */
  key?: string;
  /** A symbol before the name. */
  icon?: IconSvgElement;
  /** Or a mark of its own (a site's icon, an avatar), 16px. */
  mark?: ReactNode;
  /** Where the row leads: the whole row is the link. */
  href?: string;
  /** A router's link in place of the `<a>` (`<Link href="…" />`). */
  render?: useRender.RenderProp;
};

export type BarListTone = "neutral" | "accent" | "success" | "danger";

/** A tone as the wash behind a name, as a bar and as the rows' symbols. */
const tones: Record<BarListTone, { wash: string; bar: string; icon: string }> = {
  neutral: { wash: "bg-fg/8", bar: "bg-fg", icon: "text-fg-muted" },
  accent: { wash: "bg-accent/16", bar: "bg-accent", icon: "text-fg-muted" },
  success: { wash: "bg-success/16", bar: "bg-success", icon: "text-success" },
  danger: { wash: "bg-danger/16", bar: "bg-danger", icon: "text-danger" },
};

export type BarListProps = Omit<ComponentProps<"ul">, "children"> & {
  data: readonly BarListItem[];
  /**
   * How values are written: `Intl.NumberFormat` options, bands of them by size
   * (`ChartNumberFormat`) for values that span orders of magnitude, or a function that writes one
   * amount as text (`ChartFormatFunction`). The function gets the list's locale as the kit's own take
   * it, so „2,5 s“ is `format={formatDuration}`. A Server Component can't hand one over.
   */
  format?: ChartNumberFormat | ChartFormatFunction;
  locale?: string;
  /** Largest first (the default). `false` keeps the order given, for rows with an order of their own. */
  sort?: boolean;
  /** At most this many rows; the share still counts all of them. */
  limit?: number;
  /** Also write each row's share of the whole, „38 %“. */
  share?: boolean;
  /**
   * `neutral` measures in the text colour, as a `Meter` does; `accent` is Indigo, for the one
   * list a view is about. `success` and `danger` are for a list whose rows all rose or all fell:
   * the bars and the rows' symbols take the tone, and a row weighs by how far it moved, so a
   * fall is given as it is (`-104`) and still has its bar. A colour says nothing by itself: the
   * symbols (an arrow up, an arrow down) and the signs (`signDisplay`) say it too.
   */
  tone?: BarListTone;
  /**
   * How a bar is drawn; all three stay (Justin, 2026-11-20).
   * - `wash` (the default): a quiet wash behind the name, as tall as its row. For the lists of
   *   an analytics page (pages, sources, countries), where names are read first.
   * - `thin`: name and value on one line, a thin bar under them. For a compact list in a card,
   *   where the amounts matter more than the names.
   * - `trough`: the bar lies in a `Meter`'s trough, for parts of a whole or usage against a limit.
   */
  variant?: "wash" | "thin" | "trough";
  /**
   * Whether the bars grow out of their baseline one after the other where the list first shows
   * (the default, Justin 2026-11-20). Off under reduced motion.
   */
  drawIn?: boolean;
  /**
   * Whether the numbers are hidden: glyphs stand in their place and assistive tech hears
   * „Ausgeblendet“, while the bars keep their lengths. So the shape still says how the rows
   * compare, and nothing says how large they are. Left out, it follows the nearest
   * `MaskProvider`.
   */
  masked?: boolean;
};

/**
 * Things ranked by an amount: customers by revenue, pages by visits, sources by sign-ups. A row
 * per thing, its name and its value, and a bar as long as its share of the largest, so the eye
 * compares along one baseline. One colour for every bar: the bars are one series and their
 * length already says how much.
 *
 * Name it with an `aria-label`; under a `CardBar` the heading says what is ranked. When the
 * ranking changes, the rows glide to their new places and the bars to their new lengths. A row
 * with `href` is a link as a whole.
 */
export function BarList({
  data,
  format,
  locale,
  sort = true,
  limit,
  share = false,
  tone = "neutral",
  variant: bar = "wash",
  drawIn = true,
  masked: maskedProp,
  className,
  ref,
  ...props
}: BarListProps) {
  const { tag, messages } = useLocale();
  const masked = useMasked(maskedProp);
  const live = useLive();
  const still = useReducedMotion();
  const list = useRef<HTMLUListElement>(null);
  const numbers = chartFormat(locale ?? tag, format);

  // What a row weighs on the scale: nothing where it is below zero or no number (`NaN`), so one
  // such row does not take the bars of all the others with it.
  // In a rise's or a fall's tone it weighs by its size, on either side of zero.
  const byMove = tone === "success" || tone === "danger";
  const sized = (value: number) => (byMove ? Math.abs(value) : value);
  const amount = (item: BarListItem) =>
    Number.isFinite(item.value) ? Math.max(0, sized(item.value)) : 0;
  const total = data.reduce((sum, item) => sum + amount(item), 0);
  // A row without a number goes last.
  const order = (item: BarListItem) => (Number.isNaN(item.value) ? -Infinity : sized(item.value));
  const ranked = sort ? [...data].sort((a, b) => order(b) - order(a) || 0) : [...data];
  const rows = limit === undefined ? ranked : ranked.slice(0, limit);
  const largest = Math.max(0, ...rows.map(amount));
  const keyOf = (item: BarListItem) => item.key ?? item.name;

  // A row that changes place glides there: measured before and after, moved back by the
  // difference, then let go on `glide` (FLIP). Only `translate`, so nothing is laid out again.
  // Only where the rows changed their order: a row that stands elsewhere because the page was
  // laid out anew since it was measured (a window resized, a column that wrapped) has not moved
  // in its list, and a render for another reason (masking its figures) must not send it gliding.
  const places = useRef(new Map<string, number>());
  const sequence = useRef("");
  useLayoutEffect(() => {
    const box = list.current;
    if (!box) return;
    const now = new Map<string, number>();
    const found = [...box.querySelectorAll<HTMLElement>(":scope > [data-key]")];
    const keys = found.map((row) => row.dataset.key).join("\u0000");
    const moved = keys !== sequence.current;
    sequence.current = keys;
    for (const row of found) {
      const key = row.dataset.key!;
      now.set(key, row.offsetTop);
      const before = places.current.get(key);
      if (!moved || still || before === undefined || before === row.offsetTop) continue;
      row.style.transition = "none";
      row.style.translate = `0 ${before - row.offsetTop}px`;
      // Read layout so the move back is a change of its own, then let the row go.
      void row.offsetHeight;
      row.style.transition = "";
      row.style.translate = "";
    }
    places.current = now;
  });

  return (
    <ul
      ref={mergeRefs(list, ref)}
      data-slot="bar-list"
      data-variant={bar}
      data-live={live || undefined}
      className={cn("flex min-w-0 flex-col", bar === "wash" ? "gap-1" : "gap-3", className)}
      {...props}
    >
      {rows.map((item, index) => {
        const fraction = largest > 0 ? amount(item) / largest : 0;
        const fill = (
          <span
            aria-hidden
            className={cn(
              troughFill,
              "block transition-[translate] spring-glide motion-reduce:transition-none",
              // Grown in once where the list first shows; a row that joins later grows too.
              drawIn && "chart-grow",
              // A wash is as tall as its row: a full round end would be a half circle. Its
              // end takes the radius its start has, so the bar is one even shape.
              bar === "wash" && "rounded-sm",
              bar === "wash" ? tones[tone].wash : tones[tone].bar,
              // In forced colours a fill is the system's highlight (`troughFill`); the wash,
              // which the name stands on, is only its edge there.
              bar === "wash" && forcedWash,
            )}
            style={
              // The queue of the first draw. It stays: a CSS animation would take a new delay
              // mid-way.
              { ...fillStyle(fraction), "--chart-grow-index": index } as CSSProperties
            }
          />
        );
        const name = (
          <span className="flex min-w-0 items-center gap-2">
            {item.icon ? (
              <Icon icon={item.icon} className={cn("shrink-0", tones[tone].icon)} />
            ) : item.mark ? (
              <span aria-hidden className="flex size-4 shrink-0 items-center justify-center">
                {item.mark}
              </span>
            ) : null}
            <span className="truncate">{item.name}</span>
          </span>
        );
        const figures = (
          <>
            <span className="relative text-right whitespace-nowrap text-fg tabular-nums">
              {masked ? (
                <>
                  <span className="sr-only">{messages.masked.hidden}</span>
                  <MaskedValue unit={maskUnit(locale ?? tag, axisFormat(format))} />
                </>
              ) : (
                numbers.value(item.value)
              )}
            </span>
            {/* A share says how the rows compare, as the bars do; masked, it goes with the figure. */}
            {share && !masked && (
              <span className="w-[4ch] text-right whitespace-nowrap text-fg-muted tabular-nums">
                {numbers.share(total > 0 ? amount(item) / total : 0)}
              </span>
            )}
          </>
        );

        const body =
          bar === "wash" ? (
            <>
              <span className="relative flex min-h-8 min-w-0 items-center px-2.5">
                <span aria-hidden className="absolute inset-0 overflow-hidden rounded-sm">
                  {fill}
                </span>
                <span className="relative min-w-0 text-fg-body">{name}</span>
              </span>
              {figures}
            </>
          ) : (
            <>
              <span className="min-w-0 text-fg-body">{name}</span>
              {figures}
              <span
                aria-hidden
                className={cn(
                  bar === "trough"
                    ? "relative col-span-full block h-1.5"
                    : "relative col-span-full block h-1",
                  // A thin bar is round at both ends, like the system's 2px rules (Justin,
                  // 2026-11-20).
                  bar === "trough" ? troughTrack : "overflow-hidden rounded-full",
                )}
              >
                {fill}
              </span>
            </>
          );

        const rowClass = cn(
          "grid items-center gap-x-4 text-control",
          share ? "grid-cols-[minmax(0,1fr)_auto_auto]" : "grid-cols-[minmax(0,1fr)_auto]",
          bar === "wash" ? "rounded-sm pr-2.5" : "gap-y-1.5",
        );
        // Under the pointer a washed row lights the rest of its track, flush with the bar: the
        // same edge, the same height, the same corners, so the two read as one shape. A row with
        // a thin bar takes the wash of a list row around it.
        const rowHover = bar === "wash" ? "" : "-mx-2 rounded-md px-2 py-1.5 -my-1.5";
        const key = keyOf(item);
        return (
          <li
            key={key}
            data-key={key}
            className="transition-[translate,opacity] spring-glide in-data-live:starting:opacity-0"
          >
            {item.href || item.render ? (
              renderAs("a", item.render, {
                href: item.href,
                className: cn(
                  rowClass,
                  rowHover,
                  "transition-colors spring-snap hover:bg-hover",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                ),
                children: body,
              })
            ) : (
              <div className={rowClass}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
