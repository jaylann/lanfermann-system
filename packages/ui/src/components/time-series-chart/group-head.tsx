import { Fragment, memo, type ReactNode } from "react";

import { MaskedValue } from "@/components/masked/masked-glyphs";
import { longest } from "@/internal/chart/details";
import { forcedKeyLine, type MarkInk } from "@/internal/chart/forced-colors";
import { cn } from "@/lib/cn";

/** What stands for one series of a chart in a group, on the day its column says. */
export type GroupFigure = {
  key: string;
  label: string;
  color: string;
  forced: MarkInk;
  /** Its figure, or `words` in the place of one; nothing until the group has its days. */
  text: string | undefined;
  words: boolean;
  /** The figure is masked: glyphs stand for it, with this unit beside them. */
  masked: { before: string; after: string } | undefined;
  /** What the column keeps room for (`patternsOf`), so the plots keep their width. */
  figures: readonly string[];
  notes: readonly string[];
  /** Said after the figure, quieter: its share of the whole, or what is usual. */
  aside?: string;
  /** The figure's colour, a class, where it is beyond the usual, and its sign where it is masked. */
  tone?: string;
  sign?: string;
  /** Figures with something after them, for the room they take. */
  pairs?: readonly { figure: string; aside: string }[];
};

const digits = /\p{Decimal_Number}/gu;

/** The figures as they take room, with 0 for every digit: digits are of one width. */
export const patternsOf = (texts: readonly string[]): readonly string[] =>
  longest(texts.map((text) => text.replace(digits, "0")));

/** The widest thing it may hold, unseen and without height, in the place of what it holds. */
const room = "invisible col-start-1 row-start-1 h-0 whitespace-pre";

/**
 * Room for the widest of `labels`, dates of one form: the widest weekday, day and month together,
 * since letters differ in width.
 */
export const DateRoom = memo(function DateRoom({ labels }: { labels: readonly string[] }) {
  const words: Set<string>[] = [];
  for (const label of labels)
    label
      .replace(digits, "0")
      .split(/\s+/)
      .forEach((word, place) => (words[place] ??= new Set()).add(word));
  return (
    <span className={cn(room, "flex")}>
      {words.map((each, place) => (
        <span key={place} className="grid">
          {[...each].map((word) => (
            <span key={word} className="col-start-1 row-start-1">
              {place > 0 ? ` ${word}` : word}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
});

/** The head of a column of lanes: as large as the key that stands there at rest. */
export const laneDay = "text-xs/5 proportional-nums";

const asideText = "ml-2 text-sm font-normal text-fg-muted";

function Figure({ figure, className }: { figure: GroupFigure; className?: string }) {
  const { text, words, masked, figures, notes, aside, tone = "text-fg", sign, pairs = [] } = figure;
  return (
    <span className={cn("grid justify-items-end tabular-nums", className)}>
      <span className="col-start-1 row-start-1 whitespace-nowrap">
        {words ? (
          <span data-quiet="" className="text-sm text-fg-muted">
            {text}
          </span>
        ) : (
          <span className={cn("font-medium", tone)}>
            {masked && text !== undefined ? (
              <>
                {sign}
                <MaskedValue unit={masked} />
              </>
            ) : (
              text
            )}
          </span>
        )}
        {aside && <span className={asideText}>{aside}</span>}
      </span>
      {masked && <MaskedValue unit={masked} className={cn(room, "font-medium")} />}
      {figures.map((pattern) => (
        <span key={pattern} className={cn(room, "font-medium")}>
          {pattern}
        </span>
      ))}
      {pairs.map((pair) => (
        <span key={pair.figure + pair.aside} className={cn(room, "font-medium")}>
          {pair.figure}
          <span className={asideText}>{pair.aside}</span>
        </span>
      ))}
      {notes.map((note) => (
        <span key={note} className={cn(room, "text-sm")}>
          {note}
        </span>
      ))}
    </span>
  );
}

/**
 * A chart's place in the column of its group: its name and its value on the day the column says,
 * beside its plot, or over it where the group is narrow. A chart with several series has a line for
 * each. The words change in place, all charts' at once: the column is the readout.
 */
export function GroupHead({
  name,
  figures,
  lane = false,
  dates,
}: {
  name: string;
  figures: readonly GroupFigure[];
  /** In a group with `stretches`, whose figures say what the picture is about: larger, also narrow. */
  lane?: boolean;
  /** The chart's own dates, which the column keeps room for until the group has its days. */
  dates: readonly string[] | undefined;
}) {
  return (
    <div
      aria-hidden
      data-slot="time-series-chart-head"
      className="col-span-full mb-(--group-name) flex items-baseline justify-between gap-3 text-sm @2xl/group:col-span-1 @2xl/group:col-start-3 @2xl/group:row-start-1 @2xl/group:mb-0 @2xl/group:flex-col @2xl/group:items-start @2xl/group:justify-center @2xl/group:gap-0.5 @2xl/group:pl-3"
    >
      <span
        className={cn(
          "text-balance text-fg-muted @2xl/group:max-w-36",
          // Beside words as quiet as „wie sonst“ a quiet name would be one label with them.
          lane && "text-fg-body",
        )}
      >
        {name}
      </span>
      {figures.length === 1 ? (
        <Figure
          figure={figures[0]!}
          className={cn("@2xl/group:justify-items-start @2xl/group:text-base", lane && "text-base")}
        />
      ) : (
        // Over the plot the figures end at its edge, as a single one does: the name goes before.
        <span className="grid grid-flow-row-dense grid-cols-[auto_auto_auto] items-baseline gap-x-2">
          {figures.map((figure) => (
            <Fragment key={figure.key}>
              <span
                className={cn("h-0.5 w-3 self-center rounded-full", forcedKeyLine[figure.forced])}
                style={{ backgroundColor: figure.color }}
              />
              <Figure figure={figure} className="col-start-3 @2xl/group:col-start-2" />
              <span className="col-start-2 text-fg-muted @2xl/group:col-start-3 @2xl/group:max-w-36">
                {figure.label}
              </span>
            </Fragment>
          ))}
        </span>
      )}
      {dates && (
        // Without height, and without the gap it would add until the group has its days.
        <span
          className={cn("hidden tabular-nums @2xl/group:-mt-0.5 @2xl/group:grid", lane && laneDay)}
        >
          <DateRoom labels={dates} />
        </span>
      )}
    </div>
  );
}

/**
 * What a chart's plot stands in where it is `grouped`: a box as high as its row, which the head
 * beside it may make higher than the plot. A size container, so that the marks that join the plots
 * of a group can say in CSS how much that is (`--group-rest`, `chart.css`). A chart of its own has
 * no head and no such box.
 */
export function PlotRow({ grouped, children }: { grouped: boolean; children: ReactNode }) {
  return grouped ? (
    <div className="[container-type:size] col-start-2 row-start-1">{children}</div>
  ) : (
    children
  );
}
