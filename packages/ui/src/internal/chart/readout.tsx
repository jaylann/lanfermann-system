"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";

import { MaskedValue } from "@/components/masked/masked-glyphs";
import { cn } from "@/lib/cn";

import { forcedBox, forcedEmpty, forcedFlag, forcedKeyLine, type MarkInk } from "./forced-colors";

export type ReadoutRow = {
  key: string;
  /**
   * The series colour, as a CSS value; it resolves inside the readout, so on Ink. `transparent`
   * for a row that is no series (a sum, a remainder): its mark only keeps the column.
   */
  color: string;
  /** A short line for a line, a swatch for what is filled, an empty square for nothing. */
  mark: "line" | "swatch" | "empty";
  value: string;
  /**
   * `value` is words in the place of a figure (a moment known without a value): written after
   * the name, in the plain weight, so no reader takes them for a measurement.
   */
  quiet?: boolean;
  /**
   * The figure is masked: glyphs are drawn in its place, with this unit beside them, and `value`
   * holds the words assistive tech hears instead („Ausgeblendet“), never the figure.
   */
  masked?: { before: string; after: string };
  label: string;
  /**
   * What the mark becomes in forced colours, as the chart's own marks of this series do. Its
   * colour and an edge (`kept`) unless the chart says more; a `transparent` one stays unseen.
   */
  forced?: MarkInk;
};

/** The mark of a row in forced colours: inked as its series, an edge for nothing, or unseen. */
function forcedMark(row: ReadoutRow): string | undefined {
  if (row.mark === "empty") return forcedEmpty;
  if (row.color === "transparent") return undefined;
  return (row.mark === "line" ? forcedKeyLine : forcedBox)[row.forced ?? "kept"];
}

/**
 * Something noted where the reader is (a release, a campaign that runs), under the values: a
 * small disc in its colour and its words.
 */
export type ReadoutNote = {
  key: string;
  label: string;
  /** Its colour, as a CSS value; it resolves inside the readout, so on Ink. */
  color: string;
  /**
   * What its disc becomes in forced colours (`forcedFlag`). A `quiet` one is hollow, a ring
   * that turns the system's grey, on every ground.
   */
  forced: MarkInk;
};

type Content = { title: string; rows: readonly ReadoutRow[]; notes?: readonly ReadoutNote[] };

/** The words of a readout: when or what (muted, above), a row per series, then what is marked. */
function Body({ title, rows, notes = [] }: Content) {
  return (
    <div className="px-2.5 pt-1.5 pb-2">
      <p className="mb-1 text-xs whitespace-nowrap text-fg-muted">{title}</p>
      <ul className="grid grid-cols-[auto_auto_1fr] items-center gap-x-2 gap-y-0.5">
        {rows.map((row) => (
          <li key={row.key} className="col-span-3 grid grid-cols-subgrid items-center">
            <span
              aria-hidden
              className={cn(
                row.mark === "line"
                  ? "h-0.5 w-3 rounded-full"
                  : row.mark === "empty"
                    ? "size-2.5 rounded-[3px] inset-ring inset-ring-line"
                    : "size-2.5 rounded-[3px]",
                forcedMark(row),
              )}
              style={row.mark === "empty" ? undefined : { backgroundColor: row.color }}
            />
            {row.quiet ? (
              // Words about the series, not a figure of it: the name leads, as in a sentence,
              // and the two take the row together, so the words do not widen the figures' column.
              <span className="col-span-2 flex gap-x-2 whitespace-nowrap">
                <span className="text-fg-muted">{row.label}</span>
                <span data-quiet="">{row.value}</span>
              </span>
            ) : (
              <>
                <span className="text-right font-medium whitespace-nowrap tabular-nums">
                  {row.masked ? <MaskedValue unit={row.masked} /> : row.value}
                </span>
                <span className="whitespace-nowrap text-fg-muted">{row.label}</span>
              </>
            )}
          </li>
        ))}
      </ul>
      {notes.length > 0 && (
        <ul
          data-slot="chart-readout-notes"
          className="mt-1.5 flex flex-col gap-0.5 border-t border-hairline pt-1.5"
        >
          {notes.map((note) => (
            <li key={note.key} className="flex max-w-60 items-start gap-2">
              <span
                aria-hidden
                className={cn(
                  "mt-1.5 size-2 shrink-0 rounded-full",
                  note.forced === "quiet" ? "border" : undefined,
                  forcedFlag[note.forced],
                )}
                style={
                  note.forced === "quiet"
                    ? { borderColor: note.color }
                    : { backgroundColor: note.color }
                }
              />
              <span>{note.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * What a chart says about what is under the pointer: when or what it is (muted, above), and
 * every series' value there. The value leads and the name follows, the reverse of a legend:
 * here the reader knows the series and wants the number. A short line or a swatch in the
 * series colour keys each row; the words stay in the text colours.
 *
 * It speaks on Ink on every ground, as tooltips do, and its sheet eases to the size of what it
 * holds. Where a chart reads separate things one after another (the columns of a bar chart, the
 * steps of a waterfall), it names each by `swap`: when that changes, the content is swapped as
 * a `NavigationMenu`'s sheet swaps its own (Justin, 2026-11-21): the new one arrives from the
 * side the reader goes to (`way`), a moment after the old one has begun to leave the other
 * way. Without `swap` the words change in place, for a line read point by point.
 *
 * The chart places it; `className` is for that place.
 */
export function Readout({
  title,
  rows,
  notes,
  swap,
  way = 1,
  className,
  style,
}: Content & {
  /** What is being read; a new value swaps the content. */
  swap?: string | number;
  /** The way the reader went to it: 1 to the right or later, −1 to the left or earlier. */
  way?: 1 | -1;
  className?: string;
  /** For the place, where the chart moves it by `translate`. */
  style?: CSSProperties;
}) {
  // What stood when the last swap happened: it is what leaves at the next one.
  const [shown, setShown] = useState({ swap, title, rows, notes, step: 0, way });
  const [leaving, setLeaving] = useState<(Content & { step: number; way: 1 | -1 }) | null>(null);
  // Compared while rendering, as React asks for state that follows a prop.
  if (swap !== undefined && swap !== shown.swap) {
    setLeaving({ title: shown.title, rows: shown.rows, notes: shown.notes, step: shown.step, way });
    setShown({ swap, title, rows, notes, step: shown.step + 1, way });
  }

  // A block that leaves is dropped once its motion is over.
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLeaving(null), 400);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  // The sheet takes the size of what it holds, and eases to a new size once it has stood.
  const sheet = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const outer = sheet.current;
    const content = inner.current;
    if (!outer || !content) return;
    const fit = () => {
      outer.style.width = `${content.offsetWidth}px`;
      outer.style.height = `${content.offsetHeight}px`;
    };
    fit();
    const frame = requestAnimationFrame(() => (outer.dataset.sized = ""));
    const watch = new ResizeObserver(fit);
    watch.observe(content);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, []);

  return (
    <div className={className} style={style}>
      <div
        ref={sheet}
        data-slot="chart-readout"
        data-theme="ink"
        className="overflow-hidden rounded-md bg-sheet text-sm text-fg depth-floating data-sized:transition-[width,height] data-sized:spring-settle"
      >
        <div ref={inner} className="relative w-max min-w-36">
          {leaving && (
            <div
              key={`leaving-${leaving.step}`}
              aria-hidden
              className="absolute inset-x-0 top-0 translate-x-[calc(var(--way)*-0.75rem)] opacity-0 transition-[translate,opacity] spring-leave motion-reduce:translate-x-0 starting:translate-x-0 starting:opacity-100"
              style={{ "--way": leaving.way } as CSSProperties}
            >
              <Body title={leaving.title} rows={leaving.rows} notes={leaving.notes} />
            </div>
          )}
          <div
            key={`shown-${shown.step}`}
            className={cn(
              "transition-[translate,opacity] spring-settle",
              // The first content stands; only a swap arrives, after the old one has begun to go.
              shown.step > 0 &&
                "delay-[70ms] starting:translate-x-[calc(var(--way)*0.75rem)] starting:opacity-0 motion-reduce:starting:translate-x-0",
            )}
            style={{ "--way": shown.way } as CSSProperties}
          >
            <Body title={title} rows={rows} notes={notes} />
          </div>
        </div>
      </div>
    </div>
  );
}
