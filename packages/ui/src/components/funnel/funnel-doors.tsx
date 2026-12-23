import { type ComponentProps, type CSSProperties, type ReactNode, useId } from "react";

import { forcedBox } from "@/internal/chart/forced-colors";
import { chartFormat } from "@/internal/chart/format";
import { cn } from "@/lib/cn";
import { Localized, LocalizedSentence } from "@/locale/localized";

import {
  type FunnelMark,
  type FunnelStep,
  FunnelSteps,
  type FunnelStepsProps,
  type FunnelWords,
  type StepsColumns,
  stepsColumns,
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
  /**
   * `false` for a door whose people are not counted in the joined steps (a newsletter whose
   * clicks lead elsewhere): its rail ends at its last step, it is no part of the joined step's
   * bar, and assistive tech hears „nicht in Gemeinsam gezählt“ after its name.
   */
  joins?: boolean;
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
  /**
   * The name of the part that came through none of the doors, after theirs: „Sonstige“ („davon
   * 158 Website · 311 App Store · 171 Sonstige“). Left out, that part stands in the bar without
   * a name.
   */
  rest?: string;
  /** Said after the name of a door that does not join: „nicht in Gemeinsam gezählt“. */
  notJoined?: string;
};

export type FunnelDoorsProps = Omit<ComponentProps<"div">, "children"> & {
  /** The doors, each a short flow of its own with its own rates. */
  doors: readonly FunnelDoor[];
  /**
   * The flow the doors join. Its first step counts all of them (it may count more, people who
   * came another way: `words.rest` names them); its bar is cut where each door's part ends, and
   * a line under it says how much came through which door.
   */
  data: readonly FunnelStep[];
  /**
   * How the doors stand. Use `split` unless the doors are long and of about the same length.
   * - `split` (the default): one funnel whose head splits. The doors' steps stand one after the
   *   other in the funnel's own columns, so every count and rate lines up, and a rail beside
   *   each door runs down to where they join.
   * - `columns`: each door a funnel of its own, side by side, the flow they join under both and
   *   a line from each door into it. Where they have no room side by side they stand one under
   *   the other: narrower than 42rem; with four doors or more, or three that show a rate's
   *   change, narrower than 56rem; with four or more that show one, narrower than 75rem.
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
  /** The words a screen reader hears after a rate. Empty for none, where its `rateChange` says it. */
  rateLabels?: { previous: string; first: string };
  /** `neutral` measures in the text colour; `accent` is Indigo, for the one flow a view is about. */
  tone?: "neutral" | "accent";
  /** Whether the bars grow out of their baseline one after the other where it first shows. */
  drawIn?: boolean;
  /** The one step to look at, in a door or in the flow they join (see `Funnel`'s `mark`). */
  mark?: FunnelDoorsMark;
  /**
   * Makes the doors' names and the joined flow's headings of this level, so a reader of the page
   * can go from door to door: 3 under a card's title of level 2. It sets the tag; the names look
   * the same. Left out, they are plain text that names each door's list.
   */
  level?: 2 | 3 | 4;
  /** Its own words in place of the locale's. */
  words?: FunnelDoorsWords;
};

/** The columns of a `split` figure: the gutter of the rails, then a funnel's own (`grids`). */
const splitGrids: Record<StepsColumns, string> = {
  plain: "grid-cols-[calc(var(--gutter)-1rem)_minmax(0,1fr)_auto_auto] gap-x-4",
  details: "grid-cols-[var(--gutter)_minmax(0,1fr)_auto_auto_auto_auto] gap-x-0",
  changes: "grid-cols-[var(--gutter)_minmax(0,1fr)_auto_auto_auto_auto_auto] gap-x-0",
};

/**
 * From which width the doors of a `columns` figure stand side by side: where each has room for
 * its figures, at least 260px of it with a rate's change. Narrower they stand one under the other.
 * `--joint` shows the lines from the doors to the joined flow, which are there with the columns
 * only.
 */
function besideFrom(doors: number, columns: StepsColumns): string {
  if (doors > 3 && columns === "changes") {
    return "@min-[75rem]/doors:grid-cols-[repeat(var(--doors),minmax(0,1fr))] @min-[75rem]/doors:[--doors-gap:0px] @min-[75rem]/doors:[--joint-inset:1.25rem] @min-[75rem]/doors:[--joint:block]";
  }
  if (doors > 3 || (doors === 3 && columns === "changes")) {
    return "@4xl/doors:grid-cols-[repeat(var(--doors),minmax(0,1fr))] @4xl/doors:[--doors-gap:0px] @4xl/doors:[--joint-inset:1.25rem] @4xl/doors:[--joint:block]";
  }
  return "@2xl/doors:grid-cols-[repeat(var(--doors),minmax(0,1fr))] @2xl/doors:[--doors-gap:0px] @2xl/doors:[--joint-inset:1.25rem] @2xl/doors:[--joint:block]";
}

/** One flow of the figure: a door or the flow the doors join. */
type Flow = {
  id: string;
  name: ReactNode;
  /** What assistive tech hears before the name; nothing for the joined flow. */
  lead: ReactNode;
  /** What it hears after the name, of a door that does not join. */
  notJoined?: ReactNode;
  steps: readonly FunnelStep[];
  mark: FunnelMark | undefined;
  join?: FunnelStepsProps["join"];
};

/**
 * Two ways into one flow, side by side: a website and the App Store's own search, each a short
 * flow with its own rates (impressions, product page views, downloads), that join into the flow
 * behind them (downloads, activations, purchases). Each door is a `Funnel`'s flow of its own;
 * the joined flow's first step counts all doors, its bar cut into their parts. A door that does
 * not lead into it (`joins: false`) stands beside the others, and its line ends with it.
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
  level,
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
  const joining = doors.map((door) => door.joins !== false);
  const notJoined = words?.notJoined ?? (
    <LocalizedSentence
      ns="charts"
      name="notJoined"
      args={words?.joined === undefined ? [] : [words.joined]}
    />
  );
  const parts = doors
    .filter((door, index) => joining[index] === true && door.data.length > 0)
    .map((door) => ({ name: door.name, value: door.data.at(-1)?.value ?? 0 }));
  const flows: Flow[] = [
    ...doors.map((door, index): Flow => ({
      id: `${id}-${index}`,
      name: door.name,
      lead: words?.door ?? <Localized ns="charts" name="door" />,
      notJoined: joining[index] === true ? undefined : notJoined,
      steps: door.data,
      mark: markIn(door),
    })),
    {
      id: `${id}-joined`,
      name: words?.joined ?? <Localized ns="charts" name="joined" />,
      lead: null,
      steps: data,
      mark: markIn(null),
      join: { parts, origin: words?.origin, rest: words?.rest },
    },
  ];
  // Asked of the whole figure, so a change stands in the same place in every flow.
  const columns = stepsColumns(
    flows.map((flow) => flow.steps),
    rate,
  );
  const numbers = locale === undefined ? null : chartFormat(locale, format);
  const shared = {
    locale,
    numbers,
    format,
    rate,
    rateLabels,
    tone,
    drawIn,
    words,
    columns,
  } as const;
  const Name = level === undefined ? "p" : (`h${level}` as const);
  const name = (flow: Flow, className: string, stop?: ReactNode) => (
    <Name id={flow.id} data-slot="funnel-doors-name" className={className}>
      {stop}
      {flow.lead !== null && (
        <span className="sr-only">
          {flow.lead}
          {": "}
        </span>
      )}
      {flow.name}
      {flow.notJoined !== undefined && (
        <span className="sr-only">
          {" ("}
          {flow.notJoined}
          {")"}
        </span>
      )}
    </Name>
  );

  // The doors grow in together; the joined flow after the longest of them.
  const longest = Math.max(0, ...doors.map((door) => door.data.length));

  if (layout === "columns") {
    const joins = joining.includes(true);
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
          className={cn(
            "grid min-w-0 gap-x-12 [--doors-gap:2rem] [--joint-inset:0px] [--joint:none]",
            besideFrom(doors.length, columns),
            // Where no line leads on, the joined flow keeps its room under the doors.
            joins ? "gap-y-(--doors-gap)" : "gap-y-8",
          )}
        >
          {flows.map((flow, index) => {
            const joined = index === doors.length;
            return (
              <li
                key={joined ? "joined" : doorKey(doors[index]!)}
                data-slot={joined ? "funnel-doors-joined" : "funnel-door"}
                className={cn("flex min-w-0 flex-col", joined && "col-span-full")}
              >
                {joined && joins && <Joint joining={joining} />}
                {joined
                  ? name(
                      flow,
                      cn(
                        "relative mb-3 text-sm font-medium text-fg",
                        joins && "ps-(--joint-inset)",
                      ),
                      joins && <JointStop />,
                    )
                  : name(flow, "mb-3 text-sm font-medium text-fg")}
                <ol aria-labelledby={flow.id} data-slot="funnel" className={stepsList(columns)}>
                  <FunnelSteps
                    {...shared}
                    steps={flow.steps}
                    queue={joined ? longest : 0}
                    mark={flow.mark}
                    join={flow.join}
                  />
                </ol>
                {/* From the door's last bar down to where the doors join. */}
                {joining[index] === true && (
                  <span
                    aria-hidden
                    data-slot="funnel-door-tail"
                    className="ms-1 mt-3 [display:var(--joint)] min-h-3 flex-1 border-s border-line"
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
  // The gutter holds the most rails that stand side by side: a door's own and those of the doors
  // before it, on their way to the joined steps. The names stand 36px in, past the rails; narrow,
  // 24px, and three rails or more stand closer there, so the names keep their room.
  const rails = Math.max(1, ...joining.map((_, index) => 1 + railsPassing(joining, index)));
  const crowded = rails > 2;
  const gutter = {
    "--gutter-wide": `max(2.25rem, ${rails * 10 + 5}px)`,
    "--gutter-narrow": crowded ? `${rails * 6 + 8}px` : "1.5rem",
  } as CSSProperties;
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
        style={gutter}
        className={cn(
          "grid min-w-0 [--gutter:var(--gutter-wide)] [--rail-step:10px]",
          columns === "changes"
            ? "@max-2xl/funnel:[--gutter:var(--gutter-narrow)]"
            : "@max-lg/funnel:[--gutter:var(--gutter-narrow)]",
          crowded &&
            (columns === "changes"
              ? "@max-2xl/funnel:[--rail-step:6px]"
              : "@max-lg/funnel:[--rail-step:6px]"),
          splitGrids[columns],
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
              <Rails index={index} joining={joining} />
              {name(flow, "col-start-2 col-end-[-1] mb-3 text-sm font-medium text-fg")}
              <ol
                aria-labelledby={flow.id}
                data-slot="funnel"
                className={cn(
                  "col-start-2 col-end-[-1] grid grid-cols-subgrid",
                  stepsGaps(columns),
                )}
              >
                <FunnelSteps
                  {...shared}
                  steps={flow.steps}
                  queue={joined ? longest : 0}
                  mark={flow.mark}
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

/** How many doors before this flow join, so their rails are still on their way beside it. */
function railsPassing(joining: readonly boolean[], index: number): number {
  return joining.slice(0, index).filter(Boolean).length;
}

/** A stop on a line: centred on the place its `inset-inline-start` and `top` give. */
const stopDot = cn(
  "absolute size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg-muted rtl:translate-x-1/2",
  forcedBox.quiet,
);

/** The x of a rail in the gutter, from its start: the first on the round end of a bar. */
const railX = (rail: number) => `calc(${rail} * var(--rail-step) + 3.5px)`;

/**
 * The rails of a `split` figure beside one flow, drawn in its gutter. Each door has a rail that
 * starts at a stop beside its name and runs down past the doors after it; beside the joined flow
 * every rail turns into the first, which carries on along the joined steps. The rail of a door
 * that does not join ends with its last step. Hairlines in the colour of the list's rules; the
 * stops are dots of the muted text colour.
 */
function Rails({ index, joining }: { index: number; joining: readonly boolean[] }) {
  const joined = index === joining.length;
  const passing = railsPassing(joining, index);
  const own = joined ? 0 : passing;
  // The middle of the name's line: the stop stands there, and a rail starts or turns there.
  const stop = index === 0 ? "0.5lh" : "calc(1.75rem + 0.5lh)";
  // Borders, not fills: in forced colours a fill is painted over in the system's ground.
  const line = "absolute border-s border-line";
  return (
    <span
      aria-hidden
      data-slot="funnel-doors-rails"
      className="pointer-events-none absolute inset-y-0 start-0 w-5 text-sm"
    >
      {Array.from({ length: joined ? Math.min(1, passing) : passing }, (_, rail) => (
        // A door before this one passes by; beside the joined flow the first rail runs on.
        <span
          key={rail}
          className={cn(line, "inset-y-0")}
          style={{ insetInlineStart: railX(rail) }}
        />
      ))}
      {(!joined || passing === 0) && (
        <span
          className={cn(line, "bottom-0")}
          style={{ insetInlineStart: railX(own), top: stop }}
        />
      )}
      {joined &&
        Array.from({ length: Math.max(0, passing - 1) }, (_, at) => {
          const rail = at + 1;
          // Down beside the doors, then round into the first rail at the stop.
          return (
            <span
              key={rail}
              className="absolute top-0 rounded-ee-md border-e border-b border-line"
              style={{
                insetInlineStart: railX(0),
                width: `calc(${rail} * var(--rail-step) + 1px)`,
                height: stop,
              }}
            />
          );
        })}
      <span
        className={stopDot}
        style={{ insetInlineStart: `calc(${railX(own)} + 0.5px)`, top: stop }}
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
    <span aria-hidden className="absolute inset-0 [display:var(--joint)]">
      <span className="absolute start-1 top-0 h-1/2 border-s border-line" />
      <span
        className={cn(stopDot, "top-1/2")}
        style={{ insetInlineStart: "calc(0.25rem + 0.5px)" }}
      />
    </span>
  );
}

/**
 * Where the doors of a `columns` figure join: each joining door's line comes down from its last
 * bar and turns towards the start, where one line leads on into the joined flow.
 */
function Joint({ joining }: { joining: readonly boolean[] }) {
  // Where the first door does not join, the line starts where the others turn into it, and they
  // end where its corner begins.
  const corner = joining[0] === true ? 0 : 8;
  return (
    <span
      aria-hidden
      data-slot="funnel-doors-joint"
      className="relative [display:var(--joint)] h-5"
    >
      {corner === 0 ? (
        <span className="absolute inset-y-0 start-1 border-s border-line" />
      ) : (
        <span
          className="absolute start-1 top-[calc(0.625rem-1px)] bottom-0 rounded-ss-md border-s border-t border-line"
          style={{ width: corner }}
        />
      )}
      {joining.map(
        (joins, at) =>
          joins &&
          at > 0 && (
            <span
              key={at}
              className="absolute top-0 h-2.5 rounded-ee-md border-e border-b border-line"
              // To the start of door `at`: its share of the row and the gaps before it.
              style={{
                insetInlineStart: `calc(0.25rem + ${corner}px)`,
                width: `calc(${at} * (100% + 3rem) / var(--doors) + ${1 - corner}px)`,
              }}
            />
          ),
      )}
    </span>
  );
}
