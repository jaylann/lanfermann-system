"use client";

import { type ComponentProps, useLayoutEffect, useRef, useState } from "react";

import { SeriesSwatch } from "@/components/series-swatch/series-swatch";
import { forcedBox } from "@/internal/chart/forced-colors";
import { chartFormat, type ChartNumberFormat, shareOptions } from "@/internal/chart/format";
import { type SeriesColor, seriesColorAt, seriesPaint } from "@/internal/chart/series-color";
import { cn } from "@/lib/cn";
import { neverAsZero, numberFormatter } from "@/lib/format";
import { useLocale } from "@/locale/locale";

export type SegmentedBarItem = {
  name: string;
  value: number;
  /** Stays the same while the parts change; the name when left out. */
  key?: string;
  /**
   * The colour this part wears wherever it stands: one of the six series colours, or `muted`
   * for a remainder („Sonstige“). Without it the place decides (the first is 1, the second 2).
   * Name the colour of every part of a bar, or of none.
   */
  color?: SeriesColor;
};

export type SegmentedBarProps = Omit<ComponentProps<"div">, "children"> & {
  /** The parts of the whole, in the order they stand. Six at most; fold the rest into one. */
  data: readonly SegmentedBarItem[];
  /** What is split, in a few words: „Rechnungen nach Stand“. */
  label: string;
  /**
   * `thin` (8px, no text) stands beside the figures that name the parts, in a row of a table
   * or above a list. `tall` (28px) stands alone and prints each part's share inside it, where
   * it fits.
   */
  size?: "thin" | "tall";
  /**
   * How amounts are written: `Intl.NumberFormat` options, or bands of them by size
   * (`ChartNumberFormat`) for amounts that span orders of magnitude.
   */
  format?: ChartNumberFormat;
  locale?: string;
  /** The names of the parts under the bar, with their shares. Leave it off beside a list that names them. */
  legend?: boolean;
  /** Whether the bar draws itself in from the left where it first shows. */
  drawIn?: boolean;
};

/**
 * One whole split into its parts: invoices by state, a budget by category. Each part takes its
 * share of the width in the series colours (by its place, or the `color` it names), a 2px gap
 * between two. For parts that are compared
 * with each other, or more than six, use a `BarList`; a donut is not offered (an angle is
 * harder to read than a length).
 *
 * Pointing at a part, or its name in the legend, quiets the others. The whole split is its
 * accessible name, in words; a part too small to round to a percent is „unter 1 %“ there.
 *
 * Beside a list the page writes itself (`legend={false}`), a `SeriesSwatch` before each name is
 * the legend's own square.
 */
export function SegmentedBar({
  data,
  label,
  size = "thin",
  format,
  locale,
  legend = true,
  drawIn = true,
  className,
  onPointerLeave,
  ...props
}: SegmentedBarProps) {
  const { tag, messages } = useLocale();
  const numbers = chartFormat(locale ?? tag, format);
  const percents = numberFormatter(locale ?? tag, shareOptions);
  const [active, setActive] = useState<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  // What a part weighs: nothing where it is below zero or no number (`NaN`), so one such part
  // does not take the whole bar with it.
  const amount = (item: SegmentedBarItem) =>
    Number.isFinite(item.value) ? Math.max(0, item.value) : 0;
  const total = data.reduce((sum, item) => sum + amount(item), 0);
  type Part = {
    item: SegmentedBarItem;
    key: string;
    index: number;
    share: number;
    start: number;
    end: number;
  };
  // Each part starts where the one before it ends.
  const parts = data.reduce<Part[]>((list, item, index) => {
    const share = total > 0 ? amount(item) / total : 0;
    const start = list.at(-1)?.end ?? 0;
    return [...list, { item, key: item.key ?? item.name, index, share, start, end: start + share }];
  }, []);
  const drawn = parts.filter((part) => part.share > 0);
  const firstDrawn = drawn[0]?.key;
  const lastDrawn = drawn.at(-1)?.key;
  const radius = size === "tall" ? 5 : 4;
  const colorOf = (part: Part) => part.item.color ?? seriesColorAt(part.index);
  const paintOf = (part: Part) => seriesPaint(colorOf(part));
  const percent = (value: number) => `${Math.round(value * 100000) / 1000}%`;

  // A share printed in a part shows only where it fits with room on both sides; it is never
  // cut. Measured after layout and again when the bar changes its width.
  useLayoutEffect(() => {
    const box = bar.current;
    if (!box || size !== "tall") return;
    const check = () => {
      for (const text of box.querySelectorAll<HTMLElement>("[data-share]")) {
        text.dataset.fits = String(text.scrollWidth <= text.clientWidth + 0.5);
      }
    };
    check();
    const watch = new ResizeObserver(check);
    watch.observe(box);
    return () => watch.disconnect();
  }, [size, data]);

  // A part that is there is never said to be „0 %“. In words: a „<“ is not always read out.
  const shareSaid = (share: number) => {
    const text = numbers.share(share);
    return neverAsZero(share, percents) === text
      ? text
      : messages.charts.underShare(numbers.share(0.01));
  };
  const said = parts
    .map((part) => `${part.item.name} ${shareSaid(part.share)} (${numbers.value(part.item.value)})`)
    .join(", ");

  return (
    <div
      data-slot="segmented-bar"
      data-size={size}
      className={cn("flex min-w-0 flex-col gap-3", className)}
      {...props}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        setActive(null);
      }}
    >
      <div
        ref={bar}
        role="img"
        aria-label={`${label}: ${said}`}
        className={cn("relative", size === "tall" ? "h-7" : "h-2")}
      >
        <div className={cn("absolute inset-0", drawIn && "chart-draw")}>
          {drawn.map((part) => {
            // Each part is the whole bar, cut down to its share: the cut moves when the shares
            // change, and nothing is laid out again. Two parts meet across a 2px gap.
            const left = `calc(${percent(part.start)} + ${part.key === firstDrawn ? 0 : 1}px)`;
            const right = `calc(${percent(1 - part.end)} + ${part.key === lastDrawn ? 0 : 1}px)`;
            return (
              <div
                key={part.key}
                aria-hidden
                data-quiet={active !== null && active !== part.key ? "" : undefined}
                onPointerEnter={() => setActive(part.key)}
                // In forced colours a part keeps its colour, and the share printed on it. Its
                // edge runs round the whole bar, which the cut leaves above and below the
                // part; the 2px gap, the system's ground, is what divides two parts.
                className={cn(
                  "absolute inset-0 transition-[clip-path,opacity] spring-settle data-quiet:opacity-35",
                  forcedBox.kept,
                )}
                style={{
                  backgroundColor: paintOf(part).fill,
                  clipPath: `inset(0 ${right} 0 ${left} round ${radius}px)`,
                }}
              >
                {size === "tall" && (
                  <span
                    data-share
                    className="absolute top-0 flex h-full items-center overflow-hidden text-xs font-semibold whitespace-nowrap tabular-nums data-[fits=false]:invisible"
                    style={{
                      left: `calc(${percent(part.start)} + 8px)`,
                      width: `calc(${percent(part.share)} - 16px)`,
                      color: paintOf(part).on,
                    }}
                  >
                    {numbers.share(part.share)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {legend && (
        <ul aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {parts.map((part) => (
            <li
              key={part.key}
              onPointerEnter={() => setActive(part.key)}
              className={cn(
                "flex items-center gap-2 text-fg-body transition-opacity spring-settle",
                active !== null && active !== part.key && "opacity-50",
              )}
            >
              <SeriesSwatch color={colorOf(part)} />
              {part.item.name}
              <span className="text-fg-muted tabular-nums">{numbers.share(part.share)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
