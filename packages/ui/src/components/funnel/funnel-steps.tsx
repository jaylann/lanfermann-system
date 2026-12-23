import type { useRender } from "@base-ui/react/use-render";
import { Alert02Icon, AlertCircleIcon } from "@hugeicons/core-free-icons";
import { type CSSProperties, Fragment, type ReactNode } from "react";

import { FirstLine } from "@/components/first-line/first-line";
import { Icon } from "@/components/icon/icon";
import { linkVariants } from "@/components/link/link-variants";
import { forcedBox } from "@/internal/chart/forced-colors";
import { type ChartFormat } from "@/internal/chart/format";
import { drawn } from "@/internal/drawn";
import { renderAs } from "@/internal/render-as";
import { fillStyle, troughFill } from "@/internal/trough";
import { cn } from "@/lib/cn";
import { Localized, LocalizedNumber } from "@/locale/localized";

import { amountOf, flowRows, joinCuts, rateOptions, rateText } from "./flow";

// The rows of one flow, shared by `Funnel` and `FunnelDoors`. Plain markup: server-safe.

export type FunnelStep = {
  /** What happens at the step: „Angebot gesendet“. */
  name: string;
  /** How many reached it. */
  value: number;
  /** Stays the same while the numbers change; the name when left out. */
  key?: string;
  /**
   * The share kept from the step before, where it is not the one count against the other. Left
   * out, it is taken from the two counts. The first step of a flow has none.
   * - a number from 0 to 1 (`0.31` for 31 %): the rate itself, for one counted over fewer days
   *   than the two counts. It is a share of what the funnel's `rate` names (the step before, or
   *   with `first` the first step), it is what is written, and the bar follows it.
   * - `null`: the share is not known (the step was counted on some of the days only).
   * - `false`: the step is also entered from elsewhere, so it is no share of the step before: a
   *   site's visits come from every referrer, not only from the search clicks before them.
   *
   * Without a rate a dash stands in its place, and the step has no bar, as nothing is measured
   * there; the steps after it are measured against it and rated as usual. The dash does not say
   * why: give such a step a `remark` that does.
   */
  rate?: number | null | false;
  /**
   * The decimals its rate is written with: exactly as many, whatever its size, as a number's in a
   * `DatabaseView` (`decimals`), so that both say „2,11 %“ where they show the same rate. Without it
   * a rate has none from ten percent on, one below and two under one percent („38 %“, „2,1 %“,
   * „0,08 %“). With or without it, one that is not 0 never reads as 0 („< 0,01 %“).
   */
  rateDecimals?: number;
  /** Where the step leads: the page that shows it. Its name is the link. */
  href?: string;
  /** A router's link in place of the `<a>` (`<Link href="…" />`). */
  render?: useRender.RenderProp;
  /** What one of the step is worth, quiet beside the count: „je 0,40 €“, „bis zu 0,40 € je“. */
  detail?: ReactNode;
  /** Its change against the period before: a `StatChange` with `render={<span />}`. */
  change?: ReactNode;
  /**
   * The change of its rate, a `StatChange` as well, in points: „−4 Pkt.“. Where one step has it,
   * every change of the figure stands right after what changed, the count's after the count and
   * the rate's after the rate; narrow, each stands under its own. It counts only beside a rate: a
   * step without one (the first of a flow, `rate: null` or `false`) leaves it out.
   */
  rateChange?: ReactNode;
  /**
   * What a reader has to know to read the step right, in a few words under its bar: „Gezählt an
   * elf von 28 Tagen“, „Davon 14 Verlängerungen“. It wraps where it is long.
   */
  remark?: ReactNode;
};

export type FunnelMark = {
  /**
   * The step whose rate is marked, by its key (its name without one): the step the share leads
   * into, where the rate stands.
   */
  step: string;
  /** `warning` (the default): it loses more than it used to; `danger` for worse. */
  tone?: "warning" | "danger";
  /** What the mark says, shown and heard: „Schwächster Schritt“ (the default). */
  label?: string;
  /** A short note after it: „21 % unter dem Üblichen“. */
  note?: ReactNode;
};

/** What a funnel says besides the rates; the locale's words where left out. */
export type FunnelWords = {
  /** Said for the dash of a step that is no share (`rate: false`): „kein Anteil vom Schritt davor“. */
  noRate?: string;
  /** Said for the dash of a step whose rate is not known (`rate: null`): „Anteil nicht bekannt“. */
  unknownRate?: string;
};

/** The look of each tone a mark can take. Words and the icon say it; the colour only adds. */
export const markTones = {
  warning: { icon: Alert02Icon, text: "text-warning", before: "bg-warning/30" },
  danger: { icon: AlertCircleIcon, text: "text-danger", before: "bg-danger/25" },
} as const;

/** The flow's steps the doors feed, for its first step: each door's name and its last count. */
export type FunnelJoin = readonly { name: string; value: number }[];

export type FunnelStepsProps = {
  steps: readonly FunnelStep[];
  /** The figures written here where the funnel has a locale of its own; null for the provider's. */
  locale: string | undefined;
  numbers: ChartFormat | null;
  format: Intl.NumberFormatOptions | undefined;
  rate: "previous" | "first";
  rateLabels: { previous: string; first: string } | undefined;
  tone: "neutral" | "accent";
  drawIn: boolean;
  /** The draw-in place of the first step: the bars grow one after the other. */
  queue: number;
  /** The mark, where it is in this flow. */
  mark: FunnelMark | undefined;
  words: FunnelWords | undefined;
  /** The columns the list has (`stepsColumns`). */
  columns: StepsColumns;
  /**
   * The doors that join into this flow: its first step's bar is cut into their parts, and a line
   * under it names them, `origin` before them and the part of none of them as `rest`.
   */
  join?: { parts: FunnelJoin; origin: string | undefined; rest: string | undefined };
};

/**
 * What a list of steps has columns for: name, count and rate (`plain`), a detail or a change
 * before the count as well (`details`), or a rate's change (`changes`), with which every change
 * stands after its own figure.
 */
export type StepsColumns = "plain" | "details" | "changes";

/** The columns the steps of a figure need, asked of all its flows together. */
export function stepsColumns(
  flows: readonly (readonly FunnelStep[])[],
  rate: "previous" | "first",
): StepsColumns {
  const rated = flows.some((steps) => {
    const rows = flowRows(steps, rate);
    return steps.some((step, index) => rows[index]?.kept !== null && drawn(step.rateChange));
  });
  if (rated) return "changes";
  return flows.flat().some((step) => drawn(step.detail) || drawn(step.change))
    ? "details"
    : "plain";
}

/** A step's identity, for React and for the mark. */
export const stepKey = (step: Pick<FunnelStep, "key" | "name">) => step.key ?? step.name;

/** The columns of a funnel's grid. */
const grids: Record<StepsColumns, string> = {
  plain: "grid-cols-[minmax(0,1fr)_auto_auto]",
  details: "grid-cols-[minmax(0,1fr)_auto_auto_auto_auto]",
  changes: "grid-cols-[minmax(0,1fr)_auto_auto_auto_auto_auto]",
};

/**
 * The room between a funnel's rows, and between its columns where it is `plain`. With more to a
 * row the columns part by margins: a column that holds nothing then takes no room, where a gap
 * would still stand.
 */
export function stepsGaps(columns: StepsColumns): string {
  return columns === "plain" ? "gap-4" : "gap-x-0 gap-y-4";
}

/**
 * The class of a list of steps that stands alone (a `Funnel`, a door of `FunnelDoors`). With more
 * than name, count and rate it is the container its rows fold by.
 */
export function stepsList(columns: StepsColumns): string {
  return cn(
    "grid min-w-0",
    columns !== "plain" && "@container/funnel",
    grids[columns],
    stepsGaps(columns),
  );
}

/** Where each part of a row stands. */
type RowCells = {
  name: string;
  count: string;
  rate: string;
  /** Around the detail and the change, where they fold onto a line of their own together. */
  line: string;
  detail: string;
  change: string;
  rateChange: string;
};

/**
 * Around a figure and its change in `changes`. Folded, the two are one cell over the lines of the
 * name and the detail beside it, so a name that wraps never parts them; wide, each is a cell.
 */
const pairs = {
  cell: "contents @max-2xl/funnel:row-start-1 @max-2xl/funnel:ms-5 @max-2xl/funnel:flex @max-2xl/funnel:flex-col @max-2xl/funnel:items-end @max-2xl/funnel:gap-y-0.5 @max-sm/funnel:ms-3 @max-2xs/funnel:row-start-2 @max-2xs/funnel:-mt-1",
  count: "@max-2xl/funnel:col-start-3",
  rate: "@max-2xl/funnel:col-start-5",
  /** Over both lines, for a pair and for a name with no detail under it. */
  span: "@max-2xl/funnel:row-end-[span_2] @max-2xs/funnel:row-end-auto",
} as const;

const rowCells: Record<StepsColumns, RowCells> = {
  plain: { name: "", count: "", rate: "", line: "", detail: "", change: "", rateChange: "" },
  // The detail and the change before the count. Under 32rem both stand on a line under the name,
  // close to it (2px, where the row's gap is 6px).
  details: {
    name: "col-start-1 row-start-1",
    count: "col-start-4 row-start-1 ms-4",
    rate: "col-start-5 row-start-1 ms-4",
    line: "contents @max-lg/funnel:col-start-1 @max-lg/funnel:row-start-2 @max-lg/funnel:-mt-1 @max-lg/funnel:flex @max-lg/funnel:flex-wrap @max-lg/funnel:items-baseline @max-lg/funnel:gap-x-3",
    detail:
      "col-start-2 row-start-1 ms-4 text-right whitespace-nowrap @max-lg/funnel:ms-0 @max-lg/funnel:text-left",
    change: "col-start-3 row-start-1 ms-4 @max-lg/funnel:ms-0 @max-lg/funnel:text-left",
    rateChange: "",
  },
  // Every change after its figure, 8px from it, and 32px before the next figure: the figures end
  // their column and the changes start theirs, so a pair reads as one whatever the count's width.
  // Under 42rem each change stands under its figure (`pairs`), the detail under the name; under
  // 24rem the columns stand closer; under 18rem (a phone 320px wide, a door beside others) the
  // name takes a line of its own, so it need not break inside its words.
  changes: {
    name: "col-start-1 row-start-1 @max-2xs/funnel:-col-end-1",
    count: "col-start-3 row-start-1 ms-4 @max-2xl/funnel:ms-0",
    rate: "col-start-5 row-start-1 ms-8 @max-2xl/funnel:ms-0",
    line: "",
    detail:
      "col-start-2 row-start-1 ms-4 text-end whitespace-nowrap @max-2xl/funnel:col-start-1 @max-2xl/funnel:row-start-2 @max-2xl/funnel:ms-0 @max-2xl/funnel:-mt-1 @max-2xl/funnel:text-start @max-2xl/funnel:whitespace-normal",
    change: "col-start-4 row-start-1 ms-2 @max-2xl/funnel:ms-0",
    rateChange: "col-start-6 row-start-1 ms-2 @max-2xl/funnel:ms-0",
  },
};

/**
 * The steps of one flow as rows of the list around them (a subgrid each): the name (a link
 * where the step leads somewhere), the count, the rate, what stands beside them, the bar and,
 * under it, a line each for the mark, for where a joined step's count came from and for the
 * step's remark.
 */
export function FunnelSteps({
  steps,
  locale,
  numbers,
  format,
  rate,
  rateLabels,
  tone,
  drawIn,
  queue,
  mark,
  words,
  columns,
  join,
}: FunnelStepsProps) {
  const rows = flowRows(steps, rate);
  const cells = rowCells[columns];
  const fill = tone === "accent" ? "bg-accent" : "bg-fg";
  // In forced colours the fill is the system's highlight (`troughFill`) and the step before
  // its grey: in one colour the two would be one bar, as long as the step before.
  const ghost = tone === "accent" ? "bg-accent/20" : "bg-fg/12";
  const marked = mark ? markTones[mark.tone ?? "warning"] : null;
  // With a locale of its own the figures are written here; without one a client leaf writes
  // them in the provider's, which this server-safe file cannot read.
  const count = (value: number) =>
    numbers ? numbers.value(value) : <LocalizedNumber value={value} options={format} />;
  const share = (kept: number, decimals: number | undefined) =>
    locale === undefined ? (
      <LocalizedNumber value={kept} options={rateOptions(kept, decimals)} neverAsZero />
    ) : (
      rateText(kept, locale, decimals)
    );

  return (
    <>
      {steps.map((step, index) => {
        const row = rows[index]!;
        const isMarked = mark !== undefined && stepKey(step) === mark.step;
        const tones = isMarked ? marked : null;
        const linked = step.href !== undefined || step.render !== undefined;
        const joined = index === 0 && join ? joinParts(join, step.value) : [];
        const cuts =
          index === 0 && join
            ? joinCuts(
                join.parts.map((part) => part.value),
                step.value,
              )
            : [];
        const bar = (fraction: number, kind: string, place: number) => (
          <span
            aria-hidden
            className={cn(
              "absolute inset-0 block",
              troughFill,
              "transition-[translate] spring-glide motion-reduce:transition-none",
              drawIn && "chart-grow",
              kind,
            )}
            style={{ ...fillStyle(fraction), "--chart-grow-index": place } as CSSProperties}
          />
        );
        const detail = drawn(step.detail) && (
          <span
            data-slot="funnel-step-detail"
            className={cn("text-sm text-fg-muted tabular-nums", cells.detail)}
          >
            {step.detail}
          </span>
        );
        const change = drawn(step.change) && (
          // The arrows stand in one column.
          <span
            data-slot="funnel-step-change"
            className={cn("flex text-sm whitespace-nowrap", cells.change)}
          >
            {step.change}
          </span>
        );
        const rateCell = (
          // At least 4ch, so a column of two-digit rates keeps its width; „100 %“ widens it.
          <span
            data-slot="funnel-step-rate"
            className={cn(
              "min-w-[4ch] text-end whitespace-nowrap text-fg-muted tabular-nums",
              cells.rate,
              tones && cn("font-medium", tones.text),
            )}
          >
            {row.kept !== null ? (
              <>
                {share(row.kept, step.rateDecimals)}
                <span className="sr-only">
                  {" "}
                  {rateLabels?.[rate] ?? (
                    <Localized ns="charts" name={rate === "first" ? "rateFirst" : "ratePrevious"} />
                  )}
                </span>
              </>
            ) : index > 0 && row.opens ? (
              <>
                <span aria-hidden>–</span>
                <span className="sr-only">
                  {step.rate === false
                    ? (words?.noRate ?? <Localized ns="charts" name="rateNone" />)
                    : (words?.unknownRate ?? <Localized ns="charts" name="rateUnknown" />)}
                </span>
              </>
            ) : null}
          </span>
        );
        const countCell = (
          <span
            data-slot="funnel-step-count"
            className={cn("text-end whitespace-nowrap text-fg tabular-nums", cells.count)}
          >
            {count(step.value)}
          </span>
        );
        const rateChange = row.kept !== null && drawn(step.rateChange) && (
          <span
            data-slot="funnel-step-rate-change"
            className={cn("flex text-sm whitespace-nowrap", cells.rateChange)}
          >
            {step.rateChange}
          </span>
        );
        const paired = columns === "changes";
        const remark = drawn(step.remark);
        return (
          <li
            key={stepKey(step)}
            data-slot="funnel-step"
            data-marked={isMarked ? "" : undefined}
            className={cn(
              "col-span-full grid grid-cols-subgrid items-baseline gap-y-1.5 text-control",
              columns === "plain" ? "gap-x-4" : "gap-x-0",
              // What a pair needs beyond the name's line goes to the line under it.
              paired && "@max-2xl/funnel:grid-rows-[auto_1fr]",
              // With no bar between them two links stand closer than their targets, 45px high.
              linked && row.fraction === null && "pointer-coarse:min-h-7.5",
            )}
          >
            {/* A long name wraps, a link as well; the figures stand on its first line. */}
            <span
              data-slot="funnel-step-name"
              className={cn(
                "min-w-0 wrap-break-word text-fg-body",
                cells.name,
                paired && !detail && (change || rateChange) && pairs.span,
              )}
            >
              {linked
                ? renderAs("a", step.render, {
                    href: step.href,
                    className: cn(
                      linkVariants({ variant: "row" }),
                      "overflow-visible whitespace-normal",
                    ),
                    children: step.name,
                  })
                : step.name}
            </span>
            {paired ? (
              // Read as they pair: the count and its change, the rate and its change.
              <>
                <span
                  data-slot="funnel-step-pair"
                  className={cn(pairs.cell, pairs.count, change && pairs.span)}
                >
                  {countCell}
                  {change}
                </span>
                <span
                  data-slot="funnel-step-pair"
                  className={cn(pairs.cell, pairs.rate, rateChange && pairs.span)}
                >
                  {rateCell}
                  {rateChange}
                </span>
                {detail}
              </>
            ) : (
              <>
                {countCell}
                {rateCell}
                {(detail || change) && (
                  // Its cells stand in the row's columns; folded, they share a line.
                  <span data-slot="funnel-step-details" className={cells.line}>
                    {detail}
                    {change}
                  </span>
                )}
              </>
            )}
            {/* The step before, faint, and this step over it: the gap is what was lost. A step
                that joins doors is cut where each door's part ends (a 2px gap). Where nothing is
                measured there is no bar, and the words under it move up in its place. */}
            {row.fraction !== null && (
              <span
                aria-hidden
                data-slot="funnel-step-bar"
                className="relative col-span-full block h-2 overflow-hidden rounded-full [--funnel-end:right] rtl:[--funnel-end:left]"
                style={cuts.length > 0 ? { maskImage: cutMask(cuts) } : undefined}
              >
                {row.before !== null &&
                  bar(
                    row.before,
                    cn(tones ? tones.before : ghost, forcedBox.quiet),
                    queue + index - 1,
                  )}
                {bar(row.fraction, fill, queue + index)}
              </span>
            )}
            {((isMarked && marked) || joined.length > 0 || remark) && (
              <span
                data-slot="funnel-step-words"
                className={cn(
                  "col-span-full flex flex-col gap-y-0.5 text-sm wrap-break-word text-fg-muted",
                  row.fraction === null && "-mt-1",
                )}
              >
                {isMarked && mark && marked && (
                  // The icon on the first line; a note too long for the row wraps under the words.
                  <span
                    data-slot="funnel-step-mark"
                    className={cn("flex items-start gap-x-1.5", joined.length > 0 && "mb-1")}
                  >
                    <FirstLine>
                      <Icon icon={marked.icon} size={14} className={marked.text} />
                    </FirstLine>
                    <span className="min-w-0">
                      <span className={cn("font-medium", marked.text)}>
                        {mark.label ?? <Localized ns="charts" name="marked" />}
                        {mark.note !== undefined && ":"}
                      </span>
                      {mark.note !== undefined && <span> {mark.note}</span>}
                    </span>
                  </span>
                )}
                {joined.length > 0 && (
                  <span data-slot="funnel-step-origin">
                    {join?.origin ?? <Localized ns="charts" name="origin" />}{" "}
                    {joined.map((part, at) => (
                      <Fragment key={part.key}>
                        {at > 0 && <span className="sr-only">,</span>}
                        {/* Where the line wraps, the dot stays behind and a part stays whole. */}
                        {at > 0 && <span aria-hidden>{"\u00a0· "}</span>}
                        <span className="inline-block">
                          <span className="text-fg-body tabular-nums">{count(part.value)}</span>{" "}
                          {part.name}
                        </span>
                      </Fragment>
                    ))}
                  </span>
                )}
                {remark && <span data-slot="funnel-step-remark">{step.remark}</span>}
              </span>
            )}
          </li>
        );
      })}
    </>
  );
}

/**
 * The parts a joined step's count is made of, as the line under it names them: each door's, and
 * what came through none of them where that has a name (`rest`) and there is any.
 */
function joinParts(
  join: NonNullable<FunnelStepsProps["join"]>,
  joined: number,
): { key: string; name: string; value: number }[] {
  const parts = join.parts.map(({ name, value }, index) => ({
    key: `door-${index}`,
    name,
    value: amountOf(value),
  }));
  const rest = amountOf(joined) - parts.reduce((sum, part) => sum + part.value, 0);
  return join.rest !== undefined && parts.length > 0 && rest > 0
    ? [...parts, { key: "rest", name: join.rest, value: rest }]
    : parts;
}

/** A mask that leaves a 2px gap at each cut of a bar, along the writing direction. */
function cutMask(cuts: readonly number[]): string {
  const stops = cuts.flatMap((cut) => {
    const at = `${(cut * 100).toFixed(3)}%`;
    return [
      `#000 calc(${at} - 1px)`,
      `transparent calc(${at} - 1px)`,
      `transparent calc(${at} + 1px)`,
      `#000 calc(${at} + 1px)`,
    ];
  });
  return `linear-gradient(to var(--funnel-end), #000 0, ${stops.join(", ")}, #000 100%)`;
}
