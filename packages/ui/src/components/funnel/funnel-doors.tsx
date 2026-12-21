import { type ComponentProps, type CSSProperties, type ReactNode, useId } from "react";

import { forcedBox } from "@/internal/chart/forced-colors";
import { chartFormat } from "@/internal/chart/format";
import { cn } from "@/lib/cn";
import { Localized } from "@/locale/localized";

import {
  type FunnelMark,
  type FunnelStep,
  FunnelSteps,
  type FunnelStepsProps,
  type FunnelWords,
  hasDetails,
  stepsGaps,
  stepsList,
} from "./funnel-steps";

export type FunnelDoor = {
  /** Where people come in: „Website“, „App Store“. It stands over the door's steps. */
  name: string;
  /** Stays the same while the numbers change; the name when left out. */
  key?: string;
  /** The door's steps in their order. Its last one feeds the flow the doors join. */
  data: readonly FunnelStep[];
};

export type FunnelDoorsMark = FunnelMark & {
  /** The door the marked step is in, by its key (its name without one); left out: the flow the doors join. */
  door?: string;
};

export type FunnelDoorsWords = FunnelWords & {
  /** Said before a door's name: „Eingang“. */
  door?: string;
  /** The name of the flow the doors join, over it: „Gemeinsam“. */
  joined?: string;
  /** Before the doors' parts of its first step: „davon“. */
  origin?: string;
};

export type FunnelDoorsProps = Omit<ComponentProps<"div">, "children"> & {
  /** The doors, each a short flow of its own with its own rates. */
  doors: readonly FunnelDoor[];
  /**
   * The flow the doors join. Its first step counts all of them (it may count more, people who
   * came another way); its bar is cut where each door's part ends, and a line under it says how
   * much came through which door.
   */
  data: readonly FunnelStep[];
  /**
   * How the doors stand. Use `split` unless the doors are long and of about the same length.
   * - `split` (the default): one funnel whose head splits. The doors' steps stand one after the
   *   other in the funnel's own columns, so every count and rate lines up, and a rail beside
   *   each door runs down to where they join.
   * - `columns`: each door a funnel of its own, side by side, the flow they join under both and
   *   a line from each door into it. Where the place is narrower than 42rem the doors stand
   *   one under the other.
   */
  layout?: "split" | "columns";
  /** How the counts are written, as `Intl.NumberFormat` options. */
  format?: Intl.NumberFormatOptions;
  /** The locale the counts are written with; the nearest `LocaleProvider`'s when left out. */
  locale?: string;
  /**
   * What each step's rate is measured against, in its own flow: the step before (`previous`)
   * or the flow's first step (`first`).
   */
  rate?: "previous" | "first";
  /** The words a screen reader hears after a rate. */
  rateLabels?: { previous: string; first: string };
  /** `neutral` measures in the text colour; `accent` is Indigo, for the one flow a view is about. */
  tone?: "neutral" | "accent";
  /** Whether the bars grow out of their baseline one after the other where it first shows. */
  drawIn?: boolean;
  /** The one step to look at, in a door or in the flow they join (see `Funnel`'s `mark`). */
  mark?: FunnelDoorsMark;
  /** Its own words in place of the locale's. */
  words?: FunnelDoorsWords;
};

/** One flow of the figure: a door or the flow the doors join. */
type Flow = {
  id: string;
  name: ReactNode;
  /** What assistive tech hears before the name; nothing for the joined flow. */
  lead: ReactNode;
  steps: readonly FunnelStep[];
  mark: FunnelMark | undefined;
  join?: FunnelStepsProps["join"];
};

/**
 * Two ways into one flow, side by side: a website and the App Store's own search, each a short
 * flow with its own rates (impressions, product page views, downloads), that join into the flow
 * behind them (downloads, activations, purchases). Each door is a `Funnel`'s flow of its own;
 * the joined flow's first step counts all doors, its bar cut into their parts.
 *
 * Name it with an `aria-label`; it is a group around an ordered list: each door, then the flow
 * they join, each an ordered list of its steps named by the door. Plain markup and server-safe.
 */
export function FunnelDoors({
  doors,
  data,
  layout = "split",
  format,
  locale,
  rate = "previous",
  rateLabels,
  tone = "neutral",
  drawIn = true,
  mark,
  words,
  className,
  style,
  ...props
}: FunnelDoorsProps) {
  const id = useId();
  const doorKey = (door: FunnelDoor) => door.key ?? door.name;
  const markIn = (door: FunnelDoor | null): FunnelMark | undefined =>
    mark !== undefined && (door === null ? mark.door === undefined : mark.door === doorKey(door))
      ? mark
      : undefined;
  const parts = doors
    .filter((door) => door.data.length > 0)
    .map((door) => ({ name: door.name, value: door.data.at(-1)?.value ?? 0 }));
  const flows: Flow[] = [
    ...doors.map((door, index): Flow => ({
      id: `${id}-${index}`,
      name: door.name,
      lead: words?.door ?? <Localized ns="charts" name="door" />,
      steps: door.data,
      mark: markIn(door),
    })),
    {
      id: `${id}-joined`,
      name: words?.joined ?? <Localized ns="charts" name="joined" />,
      lead: null,
      steps: data,
      mark: markIn(null),
      join: { parts, origin: words?.origin },
    },
  ];
  const numbers = locale === undefined ? null : chartFormat(locale, format);
  const shared = {
    locale,
    numbers,
    format,
    rate,
    rateLabels,
    tone,
    drawIn,
    noRate: words?.noRate,
  } as const;
  const name = (flow: Flow, className: string, stop?: ReactNode) => (
    <p id={flow.id} data-slot="funnel-doors-name" className={className}>
      {stop}
      {flow.lead !== null && (
        <span className="sr-only">
          {flow.lead}
          {": "}
        </span>
      )}
      {flow.name}
    </p>
  );

  // The doors grow in together; the joined flow after the longest of them.
  const longest = Math.max(0, ...doors.map((door) => door.data.length));

  if (layout === "columns") {
    return (
      <div
        data-slot="funnel-doors"
        data-layout="columns"
        role="group"
        className={cn("@container/doors min-w-0", className)}
        style={{ "--doors": Math.max(1, doors.length), ...style } as CSSProperties}
        {...props}
      >
        <ol
          data-slot="funnel-doors-list"
          className="grid min-w-0 gap-y-8 @2xl/doors:grid-cols-[repeat(var(--doors),minmax(0,1fr))] @2xl/doors:gap-x-12 @2xl/doors:gap-y-0"
        >
          {flows.map((flow, index) => {
            const joined = index === doors.length;
            const details = hasDetails(flow.steps);
            return (
              <li
                key={joined ? "joined" : doorKey(doors[index]!)}
                data-slot={joined ? "funnel-doors-joined" : "funnel-door"}
                className={cn("flex min-w-0 flex-col", joined && "col-span-full")}
              >
                {joined && <Joint doors={doors.length} />}
                {joined
                  ? name(
                      flow,
                      "relative mb-3 text-sm font-medium text-fg @2xl/doors:ps-5",
                      <JointStop />,
                    )
                  : name(flow, "mb-3 text-sm font-medium text-fg")}
                <ol aria-labelledby={flow.id} data-slot="funnel" className={stepsList(details)}>
                  <FunnelSteps
                    {...shared}
                    steps={flow.steps}
                    queue={joined ? longest : 0}
                    mark={flow.mark}
                    details={details}
                    join={flow.join}
                  />
                </ol>
                {/* From the door's last bar down to where the doors join. */}
                {!joined && (
                  <span
                    aria-hidden
                    data-slot="funnel-door-tail"
                    className="ms-1 mt-3 hidden min-h-3 flex-1 border-s border-line @2xl/doors:block"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  // One grid for the whole figure: a gutter for the rails, then the columns of the steps, which
  // every flow's rows share (subgrids), so the counts and the rates line up from door to door.
  const details = flows.some((flow) => hasDetails(flow.steps));
  return (
    <div
      data-slot="funnel-doors"
      data-layout="split"
      role="group"
      className={cn("@container/funnel min-w-0", className)}
      style={style}
      {...props}
    >
      <ol
        data-slot="funnel-doors-list"
        className={cn(
          "grid min-w-0",
          // The names stand 36px in, past the rails; narrow, 24px, the rails' own room.
          details
            ? "grid-cols-[2.25rem_minmax(0,1fr)_auto_auto_auto_auto] gap-x-0 @max-lg/funnel:grid-cols-[1.5rem_minmax(0,1fr)_auto_auto_auto_auto]"
            : "grid-cols-[1.25rem_minmax(0,1fr)_auto_auto] gap-x-4 @max-lg/funnel:grid-cols-[0.5rem_minmax(0,1fr)_auto_auto]",
        )}
      >
        {flows.map((flow, index) => {
          const joined = index === doors.length;
          return (
            <li
              key={joined ? "joined" : doorKey(doors[index]!)}
              data-slot={joined ? "funnel-doors-joined" : "funnel-door"}
              className={cn(
                "relative col-span-full grid grid-cols-subgrid content-start",
                index > 0 && "pt-7",
              )}
            >
              <Rails index={index} doors={doors.length} first={index === 0} />
              {name(flow, "col-start-2 col-end-[-1] mb-3 text-sm font-medium text-fg")}
              <ol
                aria-labelledby={flow.id}
                data-slot="funnel"
                className={cn(
                  "col-start-2 col-end-[-1] grid grid-cols-subgrid",
                  stepsGaps(details),
                )}
              >
                <FunnelSteps
                  {...shared}
                  steps={flow.steps}
                  queue={joined ? longest : 0}
                  mark={flow.mark}
                  details={details}
                  join={flow.join}
                />
              </ol>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** A stop on a line: centred on the place its `inset-inline-start` and `top` give. */
const stopDot = cn(
  "absolute size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg-muted rtl:translate-x-1/2",
  forcedBox.quiet,
);

/** The x of a rail in the gutter, from its start: 10px apart, the first on the round end of a bar. */
const railX = (rail: number) => `${rail * 10 + 3.5}px`;

/**
 * The rails of a `split` figure beside one flow, drawn in its gutter. Each door has a rail that
 * starts at a stop beside its name and runs down past the doors after it; beside the joined flow
 * every rail turns into the first, which carries on along the joined steps. Hairlines in the
 * colour of the list's rules; the stops are dots of the muted text colour.
 */
function Rails({ index, doors, first }: { index: number; doors: number; first: boolean }) {
  const joined = index === doors;
  // The middle of the name's line: the stop stands there, and a rail starts or turns there.
  const stop = first ? "0.5lh" : "calc(1.75rem + 0.5lh)";
  // Borders, not fills: in forced colours a fill is painted over in the system's ground.
  const line = "absolute border-s border-line";
  return (
    <span
      aria-hidden
      data-slot="funnel-doors-rails"
      className="pointer-events-none absolute inset-y-0 start-0 w-5 text-sm"
    >
      {Array.from({ length: joined ? 1 : index }, (_, rail) => (
        // A door before this one passes by; beside the joined flow the first rail runs on.
        <span
          key={rail}
          className={cn(line, "inset-y-0")}
          style={{ insetInlineStart: railX(rail) }}
        />
      ))}
      {!joined && (
        <span
          className={cn(line, "bottom-0")}
          style={{ insetInlineStart: railX(index), top: stop }}
        />
      )}
      {joined &&
        Array.from({ length: doors - 1 }, (_, at) => {
          const rail = at + 1;
          // Down beside the doors, then round into the first rail at the stop.
          return (
            <span
              key={rail}
              className="absolute top-0 rounded-ee-md border-e border-b border-line"
              style={{
                insetInlineStart: railX(0),
                width: `calc(${rail * 10}px + 1px)`,
                height: stop,
              }}
            />
          );
        })}
      <span
        className={stopDot}
        style={{ insetInlineStart: `calc(${railX(joined ? 0 : index)} + 0.5px)`, top: stop }}
      />
    </span>
  );
}

/**
 * The stop beside the joined flow's name in a `columns` figure, where the line from the doors
 * ends: as the rails of a `split` one end in a stop beside each name.
 */
function JointStop() {
  return (
    <span aria-hidden className="hidden @2xl/doors:contents">
      <span className="absolute start-1 top-0 h-1/2 border-s border-line" />
      <span
        className={cn(stopDot, "top-1/2")}
        style={{ insetInlineStart: "calc(0.25rem + 0.5px)" }}
      />
    </span>
  );
}

/**
 * Where the doors of a `columns` figure join: each door's line comes down from its last bar,
 * and every line after the first turns towards the first, which leads on into the joined flow.
 */
function Joint({ doors }: { doors: number }) {
  return (
    <span
      aria-hidden
      data-slot="funnel-doors-joint"
      className="relative hidden h-5 @2xl/doors:block"
    >
      <span className="absolute inset-y-0 start-1 border-s border-line" />
      {Array.from({ length: doors - 1 }, (_, at) => (
        <span
          key={at}
          className="absolute start-1 top-0 h-2.5 rounded-ee-md border-e border-b border-line"
          // The start of door `at + 1`: its share of the row and the gaps before it.
          style={{ width: `calc(${at + 1} * (100% + 3rem) / var(--doors) + 1px)` }}
        />
      ))}
    </span>
  );
}
