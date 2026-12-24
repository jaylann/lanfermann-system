"use client";

import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import {
  type CSSProperties,
  Fragment,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { cn } from "@/lib/cn";

import type { ReadoutDetail, ReadoutWidest } from "./details";
import {
  forcedBox,
  forcedChance,
  forcedEmpty,
  forcedKeyLine,
  forcedPicked,
  forcedSpan,
  type MarkInk,
} from "./forced-colors";
import { type MarkFigure, MarkValue } from "./mark-value";
import { MarkWords } from "./mark-words";
import { DetailLine, fitNames, ReadoutRoom, ReadoutTextRoom } from "./readout-details";
import { swatchShape } from "./swatch";

export type ReadoutRow = {
  key: string;
  /**
   * The series colour, as a CSS value; it resolves inside the readout, so on Ink. `transparent`
   * for a row that is no series (a sum, a remainder): its mark only keeps the column.
   */
  color: string;
  /**
   * A short line for a line, dots for one that is estimated, a swatch for what is filled, one of the
   * ground of chance for what is possible, an empty square for nothing. `none` where the names alone
   * tell the rows apart (a chart each): then no row has a mark, nor room for one.
   */
  mark: "line" | "dots" | "swatch" | "chance" | "empty" | "none";
  value: string;
  /**
   * `value` is words in the place of a figure (a moment known without a value): written after
   * the name, in the plain weight, so no reader takes them for a measurement.
   */
  quiet?: boolean;
  /** What is usual there, in words („üblich 148“), for what is written out: a table, the keys. */
  usual?: string;
  /** The value lies beyond what chance explains. */
  beyond?: boolean;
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
  forced?: MarkInk | "picked";
};

const markLook = {
  line: "h-0.5 w-3 rounded-full",
  dots: "h-0.5 w-3 mask-[radial-gradient(circle_closest-side,black_95%,transparent)] mask-size-[4px_2px]",
  swatch: swatchShape,
  chance: cn(swatchShape, "bg-chance"),
  empty: cn(swatchShape, "inset-ring inset-ring-line"),
} satisfies Record<Exclude<ReadoutRow["mark"], "none">, string>;

/** The mark of a row in forced colours: inked as its series, an edge for nothing, or unseen. */
function forcedMark(row: ReadoutRow): string | undefined {
  if (row.mark === "empty") return forcedEmpty;
  if (row.mark === "chance") return forcedChance;
  if (row.forced === "picked") return forcedPicked.box;
  if (row.color === "transparent") return undefined;
  const line = row.mark === "line" || row.mark === "dots";
  return (line ? forcedKeyLine : forcedBox)[row.forced ?? "kept"];
}

/**
 * Something noted where the reader is (a release, a campaign that runs), under the values: the
 * symbol of its mark, or a slice of its `ground`, its words, and what it did (`value`).
 */
export type ReadoutNote = MarkFigure & {
  key: string;
  label: string;
  /** What kind of thing it is, written after the label, quieter. */
  kind?: string;
  /** When it was, where that is not the readout's own day: „5. Okt. – 1. Nov.“. */
  when?: string;
  icon: IconSvgElement;
  /** Its colour, as a CSS value; it resolves inside the readout, so on Ink. */
  color: string;
  /** Kept for the record, it explains nothing: its ground is fainter. */
  quiet?: boolean;
  /** It counts for less: where not everything fits, what counts more stays. */
  minor?: boolean;
  /** Its mark leads somewhere. */
  leads?: boolean;
  /**
   * It is a ground without a mark, so no symbol stands for it anywhere: a slice of that ground keys
   * it, fainter where it is quiet. Not a square, which would read as a box to tick.
   */
  ground?: boolean;
  /** The place it is of, where a readout says several at once: written once above those of one. */
  heading?: string;
};

/** What a readout says of one place: when or what it is, its values, the caller's lines, its marks. */
export type ReadoutContent = {
  title?: string;
  /** Left out where the values stand elsewhere: it then needs no room for any. */
  rows?: readonly ReadoutRow[];
  details?: readonly ReadoutDetail[];
  notes?: readonly ReadoutNote[];
  /** Under the notes of what happened, where some are left out: „3 weitere“. */
  more?: string;
};

/** What keys a ground without a mark: a slice of it, fainter where it is quiet. */
export function GroundKey({ quiet, color }: { quiet?: boolean; color: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "mx-[3px] mt-[3px] h-3.5 w-2 shrink-0",
        quiet ? "bg-current/20" : "bg-current/35",
        forcedSpan(),
      )}
      style={{ color }}
    />
  );
}

/**
 * The words of a readout: when or what (muted, above), a row per series, the caller's own lines in
 * the same columns, then what is marked.
 */
export function ReadoutBody({
  title,
  rows,
  details = [],
  notes = [],
  more,
  widest,
  wraps = false,
  namesWrap = false,
  className,
}: ReadoutContent & {
  widest?: ReadoutWidest;
  wraps?: boolean;
  namesWrap?: boolean;
  /** For its insets, on a sheet that has some of its own. */
  className?: string;
}) {
  // With lines of the caller's the readout has a widest size, so its words wrap.
  const words = widest || namesWrap ? "wrap-anywhere" : "whitespace-nowrap";
  const keyed = rows?.some((row) => row.mark !== "none") ?? false;
  const alone = !rows && details.length === 0 && notes.length === 0;
  // The count is of what happened, so it stands before the periods that are only keyed.
  const counted = notes.findLastIndex(({ ground }) => !ground);
  const rest = more !== undefined && <li className="text-xs text-fg-muted">{more}</li>;
  return (
    <div className={cn("px-2.5 pt-1.5 pb-2", className)}>
      {title !== undefined && (
        <p
          className={cn(
            alone ? "text-fg" : "text-xs text-fg-muted",
            rows && "mb-1",
            wraps ? "wrap-break-word" : words,
          )}
        >
          {title}
        </p>
      )}
      <ul
        className={cn(
          "grid items-center gap-x-2 gap-y-0.5",
          widest
            ? // Long words in the place of a figure wrap, and leave the names their room. What the
              // title or a mark needs beyond the columns is left at their end, not between them.
              "grid-cols-[auto_fit-content(min(8rem,35cqw))_var(--readout-names,minmax(0,1fr))] justify-start"
            : keyed
              ? "grid-cols-[auto_auto_1fr]"
              : "grid-cols-[auto_1fr]",
        )}
      >
        {rows?.map((row) => (
          <li key={row.key} className="col-span-full grid grid-cols-subgrid items-center">
            {row.mark !== "none" && (
              <span
                aria-hidden
                className={cn(markLook[row.mark], forcedMark(row))}
                style={
                  row.mark === "empty" || row.mark === "chance"
                    ? undefined
                    : { backgroundColor: row.color }
                }
              />
            )}
            {row.quiet ? (
              // Words about the series, not a figure of it: the name leads, as in a sentence,
              // and the two take the row together, so the words do not widen the figures' column.
              <span className={cn("col-span-2 flex gap-x-2", words)}>
                <span className="text-fg-muted">{row.label}</span>
                <span data-quiet="">{row.value}</span>
              </span>
            ) : (
              <>
                <span
                  className={cn(
                    "text-right font-medium tabular-nums",
                    wraps ? "wrap-break-word" : "whitespace-nowrap",
                  )}
                >
                  {row.masked ? <MaskedValue unit={row.masked} /> : row.value}
                </span>
                <span className={cn("text-fg-muted", wraps ? "wrap-break-word" : words)}>
                  {row.label}
                </span>
              </>
            )}
          </li>
        ))}
        {details.map((line, index) => (
          <DetailLine key={line.key} line={line} after={details[index - 1]} />
        ))}
        {widest && <ReadoutRoom widest={widest} />}
      </ul>
      {widest && <ReadoutTextRoom widest={widest} />}
      {notes.length > 0 && (
        <ul
          data-slot="chart-readout-notes"
          className={cn(
            "flex flex-col gap-1",
            // Parted from values by a line; right under the day they are the day's own words.
            rows ? "mt-1.5 border-t border-hairline pt-1.5" : title !== undefined && "mt-1",
          )}
        >
          {notes.map((note, index) => (
            <Fragment key={note.key}>
              {note.heading !== undefined && note.heading !== notes[index - 1]?.heading && (
                <li className={cn("text-xs text-fg-muted", index > 0 && "mt-1")}>{note.heading}</li>
              )}
              <li data-note="" className="flex max-w-64 items-start gap-2">
                {note.ground ? (
                  <GroundKey quiet={note.quiet} color={note.color} />
                ) : (
                  <Icon
                    icon={note.icon}
                    size={14}
                    className="mt-[3px]"
                    style={{ color: note.color }}
                  />
                )}
                <span className="min-w-0 text-pretty">
                  <MarkWords label={note.label} also={[note.kind, note.when]} />
                  {note.leads && (
                    <Icon
                      icon={ArrowUpRight01Icon}
                      size={14}
                      className="ml-1 inline align-[-2px] text-fg-muted"
                    />
                  )}
                </span>
                {/* At the sheet's edge: in the words a figure would read as part of them. */}
                <MarkValue of={note} className="ml-auto pl-1" />
              </li>
              {index === counted && rest}
            </Fragment>
          ))}
          {counted < 0 && rest}
        </ul>
      )}
    </div>
  );
}

/**
 * How large a readout that says only what is marked is without its title: read from its lines, so
 * that it stays the same with one.
 */
export function untitledSize(readout: Element): { width: number; height: number } | undefined {
  const lines = [
    ...readout.querySelectorAll<HTMLElement>('[data-slot="chart-readout-notes"] > [data-note]'),
  ];
  const last = lines.at(-1);
  if (!last) return undefined;
  const widths = lines.map((line) => {
    const words = line.lastElementChild as HTMLElement;
    return words.offsetLeft + words.offsetWidth - line.offsetLeft;
  });
  // The insets are those of `ReadoutBody`.
  return {
    width: Math.max(...widths) + 20,
    height: last.offsetTop + last.offsetHeight - lines[0]!.offsetTop + 14,
  };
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
  details,
  notes,
  more,
  widest,
  wraps = false,
  namesWrap = false,
  plot,
  onFit,
  swap,
  way = 1,
  className,
  style,
}: ReadoutContent & {
  /**
   * The longest texts of all places it is shown for, where a caller adds lines of its own: the
   * sheet and its columns then keep one width from place to place, and a long name wraps where
   * 20rem or the chart (a size container, with `--readout-before` of room before it) end.
   */
  widest?: ReadoutWidest;
  /**
   * Whether a title, which may be a long name, wraps where 20rem or the chart (a size container) end,
   * and so does a row that needs more than that: a figure with a long unit.
   */
  wraps?: boolean;
  /**
   * Whether the names of the rows wrap where the chart (a size container) ends, as they do with a
   * `widest`. What of the chart stands after its plot is `--readout-after`.
   */
  namesWrap?: boolean;
  /** The plot it stands in, for a chart that places it by its width: a new size of it counts too. */
  plot?: RefObject<HTMLElement | null>;
  /** Told how wide it is before it is painted, and again when it or its `plot` changes size. */
  onFit?: (width: number) => void;
  /** What is being read; a new value swaps the content. */
  swap?: string | number;
  /** The way the reader went to it: 1 to the right or later, −1 to the left or earlier. */
  way?: 1 | -1;
  className?: string;
  /** For the place, where the chart moves it by `translate`. */
  style?: CSSProperties;
}) {
  // What stood when the last swap happened: it is what leaves at the next one.
  const [shown, setShown] = useState({
    swap,
    title,
    rows,
    details,
    notes,
    more,
    step: 0,
    way,
  });
  const [leaving, setLeaving] = useState<(ReadoutContent & { step: number; way: 1 | -1 }) | null>(
    null,
  );
  // Compared while rendering, as React asks for state that follows a prop.
  if (swap !== undefined && swap !== shown.swap) {
    // What was read before the chart was masked is not shown once more on its way out.
    const hidden = rows?.some((row) => row.masked) && !shown.rows?.some((row) => row.masked);
    setLeaving(hidden ? null : { ...shown, way });
    setShown({ swap, title, rows, details, notes, more, step: shown.step + 1, way });
  }

  // A block that leaves is dropped once its motion is over.
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLeaving(null), 400);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  // The sheet takes the size of what it holds, and eases to a new size once it has stood.
  const room = widest && JSON.stringify(widest);
  const titled = title !== undefined;
  const sheet = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const outer = sheet.current;
    const content = inner.current;
    if (!outer || !content) return;
    if (room) fitNames(content);
    const fit = () => {
      outer.style.width = `${content.offsetWidth}px`;
      outer.style.height = `${content.offsetHeight}px`;
      onFit?.(content.offsetWidth);
    };
    fit();
    const frame = requestAnimationFrame(() => {
      // Read once more, so that it eases from this size and not from one that was never painted.
      void outer.offsetWidth;
      outer.dataset.sized = "";
    });
    const watch = new ResizeObserver((entries) => {
      if (room && entries.some((entry) => entry.target !== content)) fitNames(content);
      fit();
    });
    watch.observe(content);
    if (onFit && plot?.current) watch.observe(plot.current);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
    // A title that joins before the first paint is there at once, not eased in.
  }, [onFit, plot, room, titled]);

  return (
    <div className={className} style={style}>
      <div
        ref={sheet}
        data-slot="chart-readout"
        data-theme="ink"
        className="overflow-hidden rounded-md bg-sheet text-sm text-fg depth-floating data-sized:transition-[width,height] data-sized:spring-settle"
      >
        <div
          ref={inner}
          className={cn(
            "relative w-max",
            rows && "min-w-36",
            widest || wraps
              ? "max-w-[min(20rem,calc(100cqw+var(--readout-before,0px)))]"
              : namesWrap &&
                  "max-w-[calc(100cqw+var(--readout-before,0px)+var(--readout-after,0px))]",
          )}
        >
          {leaving && (
            <div
              key={`leaving-${leaving.step}`}
              aria-hidden
              className="absolute inset-x-0 top-0 translate-x-[calc(var(--way)*-0.75rem)] opacity-0 transition-[translate,opacity] spring-leave motion-reduce:translate-x-0 starting:translate-x-0 starting:opacity-100"
              style={{ "--way": leaving.way } as CSSProperties}
            >
              <ReadoutBody
                title={leaving.title}
                rows={leaving.rows}
                details={leaving.details}
                notes={leaving.notes}
                more={leaving.more}
                widest={widest}
                wraps={wraps}
                namesWrap={namesWrap}
              />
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
            <ReadoutBody
              title={title}
              rows={rows}
              details={details}
              notes={notes}
              more={more}
              widest={widest}
              wraps={wraps}
              namesWrap={namesWrap}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
