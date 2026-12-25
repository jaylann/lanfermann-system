import { ArrowDown02Icon, ArrowRight02Icon } from "@hugeicons/core-free-icons";
import type { ComponentProps, CSSProperties, ReactNode } from "react";

import { Icon } from "@/components/icon/icon";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { Toggle } from "@/components/toggle/toggle";
import { drawn } from "@/internal/drawn";
import { cn } from "@/lib/cn";

import type { FunnelRiverProps } from "../funnel-river";
import { markTones } from "../funnel-steps";
import { countType, pourOf, toneOf, unknownType } from "../river-lit";
import { RiverName } from "../river-name";
import type { RiverPlan } from "./across-plan";
import type { LaneView, LossView, NoteView, RiverView, StepView, WayView } from "./across-view";
import type { LossTone, RiverPart } from "./across-water";

// What stands beside the water of a `FunnelRiver` that runs across, in both of its figures.

/** What either figure is drawn from. */
export type FigureProps = {
  id: string;
  view: RiverView;
  plan: RiverPlan;
  /** The part that is lit, and the one that is chosen. */
  lit: RiverPart | null;
  chosen: RiverPart | null;
  /** Whether a fault has a colour of its own (`tone="accent"`). */
  hasColours: boolean;
  /** Chooses the way into a step, or lets go of it; without it nothing can be pressed. */
  choose: ((step: string, isChosen: boolean) => void) | undefined;
  numbers: Pick<FunnelRiverProps, "locale" | "format">;
  className: string;
};

/**
 * The order of the river's columns, -1 for the doors' and one past the last for its end: when each
 * pours in, and what it lies over, which is all that comes after it.
 */
export function orderOf({ doors, steps, ends }: RiverView) {
  const [first, last] = [doors.length > 0 ? 1 : 0, ends.length > 0 ? 1 : 0];
  return {
    pours: (at: number) => [at + first, steps.length + first + last] as const,
    /** With room between two of them for who leaves there, and for who waits under those. */
    layer: (at: number) => 3 * (steps.length - at) + 3,
  };
}

/**
 * A cell of the figure with water in it: between two lines of the river, or over a row whose stream
 * leads down to it. `pours`: its place in the order the river pours in.
 */
export function Cell({
  pours: [at, many],
  past = 14,
  layer,
  turned,
  className,
  style,
  children,
}: {
  pours: readonly [at: number, many: number];
  /** How far behind it its water reaches along the river, in px. */
  past?: number;
  /** What lies over what: a part of the river over those that come after it. */
  layer: number;
  turned?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden
      data-slot="funnel-river-cell"
      className={className}
      style={{ ...style, zIndex: layer }}
    >
      <span
        data-slot="funnel-river-pieces"
        data-turned={turned || undefined}
        className="rtl:-scale-x-100"
        style={{ ...pourOf(at, many), "--pour-past": `${past}px` } as CSSProperties}
      >
        {children}
      </span>
    </span>
  );
}

/** The sign of a fault. Its words say what it is; the sign is how it is found among the others. */
export const Fault = ({ tone, className }: { tone: LossTone | undefined; className?: string }) =>
  tone && (
    <Icon
      icon={markTones[tone].icon}
      size={16}
      className={cn("mt-0.5 shrink-0 self-start", markTones[tone].text, className)}
    />
  );

/** A step's count, or what stands in its place; what it changed by, and what one of it is worth. */
export function Count({
  step: { value, figure, isUnknown, change, detail, noShare },
  numbers,
}: {
  step: StepView;
  numbers: FigureProps["numbers"];
}) {
  return (
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
      {value !== null ? (
        <RollingNumber
          dir="ltr"
          data-slot="funnel-river-step-count"
          className={cn(countType, "min-w-max")}
          value={value}
          {...numbers}
        />
      ) : (
        drawn(figure) && (
          <span
            data-slot={`funnel-river-step-${isUnknown ? "unknown" : "figure"}`}
            className={cn("whitespace-nowrap", isUnknown ? unknownType : countType)}
          >
            {figure}
          </span>
        )
      )}
      {drawn(change) && (
        <span data-slot="funnel-river-step-change" className="text-sm leading-5 whitespace-nowrap">
          {change}
        </span>
      )}
      {drawn(detail) && (
        <span
          data-slot="funnel-river-step-detail"
          className="text-sm leading-5 text-fg-muted tabular-nums"
        >
          {detail}
        </span>
      )}
      {noShare !== null && <span className="sr-only">{noShare}</span>}
    </span>
  );
}

/** What a reader has to know about a step: the words of its mark, its remark, what its width is. */
export const Notes = ({ notes }: { notes: readonly NoteView[] }) =>
  notes.map(({ key, words, mark }) => (
    <div
      key={key}
      data-slot={`funnel-river-step-${key}`}
      className="text-xs leading-4 text-pretty text-fg-muted tabular-nums"
    >
      {mark && (
        <span className={cn("font-medium", toneOf(mark).text)}>
          {mark.label}
          {drawn(words) && ": "}
        </span>
      )}
      {words}
    </div>
  ));

/**
 * What share goes on to the next step. It is a key where the way can be chosen: raised, as all that
 * can be pressed is, and down and Indigo while it is the one chosen.
 */
export function Share({
  way,
  part,
  turned = false,
  view: { labels },
  chosen,
  choose,
  className,
}: {
  way: WayView;
  part: RiverPart;
  turned?: boolean;
  className?: string;
} & Pick<FigureProps, "view" | "chosen" | "choose">) {
  const { share, words, isApart, mark, change, name, into } = way;
  // Running down, what it is a share of may be longer than the line.
  const wraps = turned && isApart;
  const look = cn(
    "inline-flex items-baseline gap-1 text-sm tabular-nums",
    wraps
      ? "min-w-0 shrink text-start leading-5 whitespace-normal"
      : "shrink-0 leading-6 whitespace-nowrap",
    mark && cn("font-medium", toneOf(mark).text),
  );
  const said = (
    <>
      <Icon
        icon={mark ? toneOf(mark).icon : turned ? ArrowDown02Icon : ArrowRight02Icon}
        size={14}
        className={cn(
          "shrink-0",
          wraps ? "mt-0.75 self-start" : "self-center",
          !turned && !mark && "rtl:-scale-x-100",
        )}
      />
      <span className={wraps ? "min-w-0 wrap-break-word" : undefined}>
        {share}
        {turned && !isApart && ` ${labels.goOn}`}
        {words !== "" && <span className={isApart ? undefined : "sr-only"}> {words}</span>}
        <span className="sr-only"> {labels.until(name)}</span>
      </span>
    </>
  );
  return (
    <span
      data-slot="funnel-river-step-rate"
      data-step={part}
      className={cn("inline-flex items-baseline gap-1.5 text-sm text-fg-muted", className)}
    >
      {choose ? (
        <Toggle
          size="sm"
          data-slot="funnel-river-way"
          pressed={chosen === part}
          onPressedChange={(isChosen) => choose(into, isChosen)}
          className={cn(
            look,
            wraps ? longKeyLook : keyLook,
            !mark && "font-normal text-fg-body data-pressed:text-accent",
          )}
        >
          {said}
        </Toggle>
      ) : (
        <span className={look}>{said}</span>
      )}
      {drawn(change) && (
        <span data-slot="funnel-river-step-rate-change" className="whitespace-nowrap">
          {change}
        </span>
      )}
    </span>
  );
}
/** A key as low as its line lets it be, round as a tag is. */
const keyLook = "h-[calc(var(--control-sm)-0.125rem)] items-center rounded-full px-2";
/** The same with words on more than one line. */
const longKeyLook =
  "h-auto min-h-[calc(var(--control-sm)-0.125rem)] items-center rounded-2xl px-2 py-0.5";

export type LineProps = Omit<ComponentProps<"div">, "children">;

/** Who left, under the stream that lands on them: how many first, then why. */
export const Loss = ({
  loss: { of, count, remark, tone },
  className,
  ...props
}: LineProps & { loss: LossView }) => (
  <div className={cn("flex min-w-0 flex-col", className)} {...props}>
    <span className="flex items-center gap-1.5 leading-5 font-medium text-fg tabular-nums">
      <Fault tone={tone} />
      <span dir="ltr">{count}</span>
    </span>
    {of && (
      <span className="text-sm leading-5 wrap-break-word text-fg-muted">
        <RiverName of={of} />
      </span>
    )}
    {drawn(remark) && <span className="text-xs leading-4 text-fg-muted">{remark}</span>}
  </div>
);

/**
 * What a stream at either end of the river is: its name, its count, and a small line under them. A
 * part of three columns, `name`, `count` and `figure`; the first line of each stands on one.
 */
export function Lane({
  lane: { of, count, tone, isWord, isUnknown, apart, remark },
  isGone = false,
  under,
  figure,
  className,
  ...props
}: LineProps & {
  lane: LaneView;
  /** They have left: their name is quieter. */
  isGone?: boolean;
  /** Under its count. */
  under?: ReactNode;
  /** A column of its own after the count. */
  figure?: ReactNode;
}) {
  return (
    <div className={cn("content-center items-baseline text-sm leading-5", className)} {...props}>
      <span
        className={cn(
          "col-start-1 row-start-1 wrap-break-word",
          isUnknown ? "text-fg-muted italic" : isGone ? "text-fg-muted" : "text-fg-body",
          tone && "flex items-baseline gap-1.5",
        )}
      >
        <Fault tone={tone} />
        {of && (
          <span>
            <RiverName of={of} />
          </span>
        )}
      </span>
      <span
        className={cn(
          "col-start-2 row-start-1 text-end tabular-nums",
          isWord ? "max-w-32 text-fg-muted italic" : "font-medium whitespace-nowrap text-fg",
        )}
      >
        {isWord ? count : <span dir="ltr">{count}</span>}
      </span>
      {drawn(figure) && (
        <span className="col-start-3 row-start-1 text-end whitespace-nowrap text-fg-muted tabular-nums">
          {figure}
        </span>
      )}
      {(drawn(apart) || drawn(remark)) && (
        <span className="col-start-1 row-start-2 text-xs leading-4 text-fg-muted">
          {drawn(apart) && <span className="block">{apart}</span>}
          {remark}
        </span>
      )}
      {drawn(under) && (
        <span className="col-start-2 row-start-2 text-end text-xs leading-4 whitespace-nowrap text-fg-muted tabular-nums">
          {under}
        </span>
      )}
    </div>
  );
}

/** What share of a door reached the second step. What it is the share until stands over them. */
export const Kept = ({
  kept,
  view: { through, labels },
  turned = false,
}: {
  kept: string;
  view: RiverView;
  turned?: boolean;
}) => (
  <span className="inline-flex items-baseline gap-0.5">
    <Icon
      icon={turned ? ArrowDown02Icon : ArrowRight02Icon}
      size={12}
      className={cn("self-center", !turned && "rtl:-scale-x-100")}
    />
    {kept}
    {through !== null && <span className="sr-only"> {labels.until(through)}</span>}
  </span>
);
