import type { useRender } from "@base-ui/react/use-render";
import { Alert02Icon, AlertCircleIcon } from "@hugeicons/core-free-icons";
import type { CSSProperties, ReactNode } from "react";

import { FirstLine } from "@/components/first-line/first-line";
import { Icon } from "@/components/icon/icon";
import { linkVariants } from "@/components/link/link-variants";
import { forcedBox } from "@/internal/chart/forced-colors";
import { type ChartFormat } from "@/internal/chart/format";
import { renderAs } from "@/internal/render-as";
import { fillStyle, troughFill } from "@/internal/trough";
import { cn } from "@/lib/cn";
import { numberFormatter } from "@/lib/format";
import { Localized, LocalizedNumber } from "@/locale/localized";

import { amountOf, flowRows, joinCuts, rateOptions } from "./flow";

// The rows of one flow, shared by `Funnel` and `FunnelDoors`. Plain markup: server-safe.

export type FunnelStep = {
  /** What happens at the step: „Angebot gesendet“. */
  name: string;
  /** How many reached it. */
  value: number;
  /** Stays the same while the numbers change; the name when left out. */
  key?: string;
  /**
   * `false` where the step is also entered from elsewhere, so it is no share of the step before:
   * a site's visits come from every referrer, not only from the search clicks before them. No
   * rate is drawn or said into it (a dash stands there), its bar starts afresh as the base of
   * the steps after it, and those are rated against it as usual.
   */
  rate?: false;
  /** Where the step leads: the page that shows it. Its name is the link. */
  href?: string;
  /** A router's link in place of the `<a>` (`<Link href="…" />`). */
  render?: useRender.RenderProp;
  /** What one of the step is worth, quiet beside the count: „je 0,40 €“, „bis zu 0,40 € je“. */
  detail?: ReactNode;
  /** Its change against the period before: a `StatChange` with `render={<span />}`. */
  change?: ReactNode;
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
  /** Said for the dash of a step without a rate into it: „kein Anteil vom Schritt davor“. */
  noRate?: string;
};

/** The look of each tone a mark can take. Words and the icon say it; the colour only adds. */
const markTones = {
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
  noRate: string | undefined;
  /** Whether the list has the columns of a detail and a change (`hasDetails`). */
  details: boolean;
  /** The doors that join into this flow: its first step's bar is cut into their parts. */
  join?: { parts: FunnelJoin; origin: string | undefined };
};

/** Whether any step brings a detail or a change, so the list gives them columns. */
export function hasDetails(steps: readonly FunnelStep[]): boolean {
  return steps.some((step) => step.detail !== undefined || step.change !== undefined);
}

/** A step's identity, for React and for the mark. */
export const stepKey = (step: FunnelStep) => step.key ?? step.name;

/**
 * The columns of a funnel's grid: name, count and rate; with details, the detail and the change
 * between name and count. With details the list is the container its rows fold by (narrower than
 * 32rem, the detail and the change go under the name) and its columns part by margins: a column
 * that holds nothing then takes no room, where a gap would still stand.
 */
export function stepsGrid(details: boolean): string {
  return cn(
    details
      ? "grid-cols-[minmax(0,1fr)_auto_auto_auto_auto]"
      : "grid-cols-[minmax(0,1fr)_auto_auto]",
    stepsGaps(details),
  );
}

/** The room between a funnel's rows, and between its columns where it has no details. */
export function stepsGaps(details: boolean): string {
  return details ? "gap-x-0 gap-y-4" : "gap-4";
}

/** The class of a list of steps that stands alone (a `Funnel`, a door of `FunnelDoors`). */
export function stepsList(details: boolean): string {
  return cn("grid min-w-0", details && "@container/funnel", stepsGrid(details));
}

/** Folded: the detail and the change on a line of their own under the name. */
const fold = {
  // Close under the name it belongs to (2px, where the row's gap is 6px).
  line: "@max-lg/funnel:col-start-1 @max-lg/funnel:row-start-2 @max-lg/funnel:-mt-1 @max-lg/funnel:flex @max-lg/funnel:flex-wrap @max-lg/funnel:items-baseline @max-lg/funnel:gap-x-3",
  cell: "@max-lg/funnel:ms-0 @max-lg/funnel:text-left",
};

/**
 * The steps of one flow as rows of the list around them (a subgrid each): the name (a link
 * where the step leads somewhere), the detail and the change, the count, the rate, the bar and,
 * under it, the mark's words and where a joined step's count came from.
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
  noRate,
  details,
  join,
}: FunnelStepsProps) {
  const rows = flowRows(steps, rate);
  const fill = tone === "accent" ? "bg-accent" : "bg-fg";
  // In forced colours the fill is the system's highlight (`troughFill`) and the step before
  // its grey: in one colour the two would be one bar, as long as the step before.
  const ghost = tone === "accent" ? "bg-accent/20" : "bg-fg/12";
  const marked = mark ? markTones[mark.tone ?? "warning"] : null;
  // With a locale of its own the figures are written here; without one a client leaf writes
  // them in the provider's, which this server-safe file cannot read.
  const count = (value: number) =>
    numbers ? numbers.value(value) : <LocalizedNumber value={value} options={format} />;
  const share = (kept: number) =>
    locale === undefined ? (
      <LocalizedNumber value={kept} options={rateOptions(kept)} />
    ) : (
      numberFormatter(locale, rateOptions(kept)).format(kept)
    );

  return (
    <>
      {steps.map((step, index) => {
        const row = rows[index]!;
        const isMarked = mark !== undefined && stepKey(step) === mark.step;
        const tones = isMarked ? marked : null;
        const linked = step.href !== undefined || step.render !== undefined;
        const meta = step.detail !== undefined || step.change !== undefined;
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
        return (
          <li
            key={stepKey(step)}
            data-slot="funnel-step"
            data-marked={isMarked ? "" : undefined}
            className={cn(
              "col-span-full grid grid-cols-subgrid items-baseline gap-y-1.5 text-control",
              details ? "gap-x-0" : "gap-x-4",
            )}
          >
            <span
              data-slot="funnel-step-name"
              className={cn(
                "min-w-0 text-fg-body",
                !linked && "truncate",
                details && "col-start-1 row-start-1",
              )}
            >
              {linked
                ? renderAs("a", step.render, {
                    href: step.href,
                    className: linkVariants({ variant: "row" }),
                    children: step.name,
                  })
                : step.name}
            </span>
            <span
              data-slot="funnel-step-count"
              className={cn(
                "text-right whitespace-nowrap text-fg tabular-nums",
                details && "col-start-4 row-start-1 ms-4",
              )}
            >
              {count(step.value)}
            </span>
            {/* At least 4ch, so a column of two-digit rates keeps its width; „100 %“ widens it. */}
            <span
              data-slot="funnel-step-rate"
              className={cn(
                "min-w-[4ch] text-right whitespace-nowrap text-fg-muted tabular-nums",
                details && "col-start-5 row-start-1 ms-4",
                tones && cn("font-medium", tones.text),
              )}
            >
              {row.kept !== null ? (
                <>
                  {share(row.kept)}
                  <span className="sr-only">
                    {" "}
                    {rateLabels?.[rate] ?? (
                      <Localized
                        ns="charts"
                        name={rate === "first" ? "rateFirst" : "ratePrevious"}
                      />
                    )}
                  </span>
                </>
              ) : index > 0 && step.rate === false ? (
                <>
                  <span aria-hidden>–</span>
                  <span className="sr-only">
                    {noRate ?? <Localized ns="charts" name="rateNone" />}
                  </span>
                </>
              ) : null}
            </span>
            {meta && (
              // Its cells stand in the row's columns; folded, they share a line under the name.
              <span data-slot="funnel-step-details" className={cn("contents", fold.line)}>
                {step.detail !== undefined && (
                  <span
                    data-slot="funnel-step-detail"
                    className={cn(
                      "col-start-2 row-start-1 ms-4 text-right text-sm whitespace-nowrap text-fg-muted tabular-nums",
                      fold.cell,
                    )}
                  >
                    {step.detail}
                  </span>
                )}
                {step.change !== undefined && (
                  <span
                    data-slot="funnel-step-change"
                    className={cn(
                      // The arrows stand in one column. The change sits on the text's baseline,
                      // not on its arrow's foot: the arrow is centred and leaves the baseline
                      // to the amount.
                      "col-start-3 row-start-1 ms-4 flex text-sm whitespace-nowrap *:items-baseline [&>*>svg]:self-center",
                      fold.cell,
                    )}
                  >
                    {step.change}
                  </span>
                )}
              </span>
            )}
            {/* The step before, faint, and this step over it: the gap is what was lost. A step
                that joins doors is cut where each door's part ends (a 2px gap). */}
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
            {isMarked && mark && marked && (
              // The icon on the first line; a note too long for the row wraps under the words.
              <span
                data-slot="funnel-step-mark"
                className="col-span-full flex items-start gap-x-1.5 text-sm"
              >
                <FirstLine>
                  <Icon icon={marked.icon} size={14} className={marked.text} />
                </FirstLine>
                <span className="min-w-0">
                  <span className={cn("font-medium", marked.text)}>
                    {mark.label ?? <Localized ns="charts" name="marked" />}
                    {mark.note !== undefined && ":"}
                  </span>
                  {mark.note !== undefined && <span className="text-fg-muted"> {mark.note}</span>}
                </span>
              </span>
            )}
            {index === 0 && join && join.parts.length > 0 && (
              <span data-slot="funnel-step-origin" className="col-span-full text-sm text-fg-muted">
                {join.origin ?? <Localized ns="charts" name="origin" />}{" "}
                {join.parts.map((part, at) => (
                  <span key={part.name}>
                    {at > 0 && <span className="sr-only">,</span>}
                    {at > 0 && <span aria-hidden> · </span>}
                    <span className="text-fg-body tabular-nums">
                      {count(amountOf(part.value))}
                    </span>{" "}
                    {part.name}
                  </span>
                ))}
              </span>
            )}
          </li>
        );
      })}
    </>
  );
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
