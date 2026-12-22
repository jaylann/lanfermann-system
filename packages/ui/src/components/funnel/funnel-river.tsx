"use client";

import { ArrowDown02Icon } from "@hugeicons/core-free-icons";
import {
  type CSSProperties,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { Icon } from "@/components/icon/icon";
import { linkVariants } from "@/components/link/link-variants";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { drawn } from "@/internal/drawn";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";
import { numberFormatter } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { flowRows, rateOptions } from "./flow";
import type { FunnelDoor, FunnelDoorsProps } from "./funnel-doors";
import { type FunnelMark, type FunnelStep, markTones, stepKey } from "./funnel-steps";
import { type RiverLine, riverLines, type RiverStream, unnamedPart } from "./river";
import { glintShape, sectionCorners, sectionShape } from "./river-shape";

export type FunnelRiverProps = Omit<FunnelDoorsProps, "doors" | "data" | "layout" | "tone"> & {
  /** The doors, each a stream of its own. Left out, the river is the one flow of `data`. */
  doors?: readonly FunnelDoor[];
  /**
   * The flow the doors join, or the only one. Its first step counts all of them; what it counts
   * beyond them wells up between them, and `words.rest` names it.
   */
  data: readonly FunnelStep[];
  /** `accent` (the default) is Indigo; `neutral` is the text colour, for a flow among others. */
  tone?: "neutral" | "accent";
};

/** One flow of the figure: a door, or the flow the doors join. */
type Flow = {
  id: string;
  name: string;
  /** What assistive tech hears before the name, and after it. */
  lead?: ReactNode;
  after?: ReactNode;
  steps: readonly FunnelStep[];
  mark: FunnelMark | undefined;
};

/** What is said about a step besides its figures; `mark` for the one to look at. */
type Note = { key: string; about: string; words: ReactNode; mark?: FunnelMark };

/** The look of a mark. */
const toneOf = (mark: FunnelMark) => markTones[mark.tone ?? "warning"];

/** How long a step stays lit while the pointer crosses the ground to the next one (ms). */
const GRACE = 140;
/** How long the river pours in (ms), and how far into it the water reaches a share of its way. */
const POUR = 1100;
const pouredTo = (share: number) => Math.round(POUR * (1 - Math.sqrt(1 - share)));

/** The step the pointer or the keyboard's focus is on, in the figures or in the water. */
function useLit() {
  const [lit, setLit] = useState<string | null>(null);
  const letGo = useRef(0);
  useEffect(() => () => window.clearTimeout(letGo.current), []);
  const point = (target: EventTarget | null) => {
    const step =
      target instanceof Element
        ? (target.closest("[data-step]")?.getAttribute("data-step") ?? null)
        : null;
    window.clearTimeout(letGo.current);
    if (step !== null) setLit(step);
    else letGo.current = window.setTimeout(() => setLit(null), GRACE);
  };
  return {
    lit,
    pointing: {
      onPointerOver: (event: PointerEvent) => {
        if (event.pointerType === "mouse") point(event.target);
      },
      onPointerLeave: () => point(null),
      onFocus: (event: FocusEvent) => point(event.target),
      onBlur: () => point(null),
    },
  };
}

const JOINED = "joined";
const stepId = (stream: RiverStream, step: number) => `${stream} ${step}`;

/** The sections of one line's streams, in a box a little higher than the row they stand beside. */
function Water({ line, lit }: { line: RiverLine; lit: string | null }) {
  return line.stretches.map((stretch) => {
    const { stream, step, below } = stretch;
    const id = stepId(stream, step);
    const under = below && stepId(below.stream, below.step);
    const quiet = lit !== null && lit !== id;
    return (
      <span
        key={stream}
        data-slot="funnel-river-section"
        data-step={stream === "rest" ? undefined : id}
        data-quiet={quiet || undefined}
        data-lit={lit === id || undefined}
        style={
          {
            "--deep": `${Math.round(stretch.deep * 100)}%`,
            "--edge-cut": sectionShape(stretch, 0),
            "--face-cut": sectionShape(stretch, 1),
            "--corners": sectionCorners(stretch),
          } as CSSProperties
        }
      >
        {below && stretch.foot === "tongue" && (
          <span
            data-slot="funnel-river-glint"
            data-quiet={(lit !== null && lit !== under) || undefined}
            data-lit={lit === under || undefined}
            style={
              {
                "--deep": `${Math.round(below.deep * 100)}%`,
                "--glint-cut": glintShape(stretch.to),
              } as CSSProperties
            }
          />
        )}
        <span data-slot="funnel-river-edge" />
        <span data-slot="funnel-river-face">
          {stretch.open && <span data-slot="funnel-river-break" />}
        </span>
      </span>
    );
  });
}

/**
 * A flow as a river that runs from top to bottom: each door a stream as wide as its count, all on
 * one scale, that join where the doors do; the river narrows from step to step, and every step's
 * figures stand beside it. It takes the doors, steps and words of a `FunnelDoors`, so one can stand
 * in the place of the other; without doors it is one flow, as a `Funnel`.
 *
 * Use it where the amounts matter as much as the shares: how much more comes through one door than
 * through the other, and what is left of both in the end. Where only the shares do, or for a list
 * of flows, take a `Funnel`. The steps are counts of the same days, not the same people, so a step
 * may be larger than the one before it: the river then widens.
 *
 * Two doors stand on either side of the river, equal steps (by `key`, or name) on one line. One
 * flow, or three doors and more, stand beside it, one after the other. A first step more than five
 * times everything after it (impressions before clicks) is too large for the scale: it is as wide
 * as there is room, with two waves across it. A share stands where the water narrows to its step; a
 * step without one (`rate: false` or `null`) has none there, and assistive tech hears why.
 *
 * Pointing at a step, in the figures or in the water, lights it. Name the river with an
 * `aria-label`: it is a group of ordered lists, a door's each and the joined flow's.
 */
export function FunnelRiver({
  doors = [],
  data,
  format,
  locale: ownLocale,
  rate = "previous",
  rateLabels,
  tone = "accent",
  drawIn = true,
  mark,
  level,
  words,
  className,
  ...props
}: FunnelRiverProps) {
  const id = useId();
  const { messages, tag } = useLocale();
  const { lit, pointing } = useLit();
  const charts = messages.charts;
  const locale = ownLocale ?? tag;

  const doorKey = (door: FunnelDoor) => door.key ?? door.name;
  const shown = doors.filter((door) => door.data.length > 0);
  const flows: Flow[] = [
    ...shown.map((door, index) => ({
      id: `${id}-${index}`,
      name: door.name,
      lead: words?.door ?? charts.door,
      after:
        door.joins === false ? (words?.notJoined ?? charts.notJoined(words?.joined)) : undefined,
      steps: door.data,
      mark: mark !== undefined && mark.door === doorKey(door) ? mark : undefined,
    })),
    {
      id: `${id}-joined`,
      name: words?.joined ?? charts.joined,
      steps: data,
      mark: mark !== undefined && mark.door === undefined ? mark : undefined,
    },
  ];
  const joinedAt = shown.length;
  const beside = shown.length === 2;

  // --- the water ------------------------------------------------------------------------------------

  const counted = (steps: readonly FunnelStep[]) =>
    steps.map((step) => ({ key: stepKey(step), value: step.value }));
  const from = shown.map((door) => ({ steps: counted(door.data), joins: door.joins !== false }));
  const into = { steps: counted(data) };
  const lines = riverLines(from, into, beside);
  const unnamed = unnamedPart(from, into);

  // --- the rows of the figure -----------------------------------------------------------------------

  // Each line has a row for its figures and one under it for the shares that come on from there;
  // where the flows stand one after the other, a row for each name as well.
  const heads = shown.length > 0;
  const rows: string[] = beside ? ["auto"] : [];
  const nameRow: number[] = [];
  const figureRow: number[] = [];
  /** The line each step of each flow stands on. */
  const lineOf = flows.map(() => new Map<number, number>());
  lines.forEach((line, at) => {
    const side = line.joined === null ? line.doors.findIndex((step) => step !== null) : joinedAt;
    if (line.joined === null) {
      line.doors.forEach((step, door) => {
        if (step !== null) lineOf[door]!.set(step, at);
      });
    } else lineOf[joinedAt]!.set(line.joined, at);
    const first = line.joined === 0 || line.doors[side] === 0;
    if (!beside && heads && first) {
      rows.push("auto");
      nameRow[side] = rows.length;
    }
    rows.push("auto");
    figureRow[at] = rows.length;
    if (at < lines.length - 1) rows.push("minmax(1.25rem, auto)");
  });

  // --- the figures ----------------------------------------------------------------------------------

  const percent = (kept: number) => numberFormatter(locale, rateOptions(kept)).format(kept);
  /** A note's words: a mark's after its label, and at the foot after the step they are about. */
  const wordsOf = ({ mark, about, words: said }: Note, atFoot: boolean) => {
    const spoken = said !== undefined && said !== null;
    if (!mark) {
      return (
        <>
          {atFoot && <span className="text-fg-body">{about}: </span>}
          {said}
        </>
      );
    }
    return (
      <>
        <span className={cn("font-medium", toneOf(mark).text)}>
          {mark.label ?? charts.marked}
          {(atFoot || spoken) && ":"}
        </span>
        {atFoot && ` ${about}${spoken ? "," : ""}`}
        {spoken && <> {said}</>}
      </>
    );
  };
  const Name = level === undefined ? "p" : (`h${level}` as const);
  const notes: Note[] = [];
  /** Words in the step's column where that is wide enough, else at the foot of the figure. */
  const inColumn = beside ? "hidden @xl/river:block" : "block";

  const list = (flow: Flow, side: number) => {
    const joined = side === joinedAt;
    if (flow.steps.length === 0) return null;
    const start = beside && !joined ? 1 : (nameRow[side] ?? figureRow[lineOf[side]!.get(0)!]!);
    const last = figureRow[lineOf[side]!.get(flow.steps.length - 1)!]!;
    /** A row of the figure as a line of this flow's own grid. */
    const own = (row: number) => row - start + 1;
    const kept = flowRows(flow.steps, rate);
    // The first door of two stands before the river, its figures set towards the water.
    const before = beside && side === 0;
    return (
      <li
        key={flow.id}
        data-slot={joined ? "funnel-river-joined" : "funnel-river-door"}
        className={cn(
          "grid min-w-0 grid-rows-subgrid",
          // One column: what stands on the same row lies over each other, not beside.
          !(beside && joined) && "grid-cols-1",
          !beside
            ? "col-start-2"
            : joined
              ? "col-span-full grid-cols-subgrid"
              : before
                ? "col-start-1"
                : "col-start-3",
        )}
        style={{ gridRow: `${start} / ${last + 1}` }}
      >
        {heads && (
          <Name
            id={flow.id}
            data-slot="funnel-river-name"
            className={cn(
              "text-sm leading-5 font-medium text-fg",
              beside && joined ? "sr-only" : "col-start-1 row-start-1 pb-2",
              before && "text-end",
              !beside && side > 0 && "pt-3",
            )}
          >
            {flow.lead !== undefined && <span className="sr-only">{flow.lead}: </span>}
            {flow.name}
            {flow.after !== undefined && <span className="sr-only"> ({flow.after})</span>}
          </Name>
        )}
        <ol
          aria-labelledby={heads ? flow.id : undefined}
          className={cn(
            "row-span-full grid min-w-0 grid-rows-subgrid",
            beside && joined ? "col-span-full grid-cols-subgrid" : "col-start-1 grid-cols-1",
          )}
        >
          {flow.steps.map((step, index) => {
            const at = lineOf[side]!.get(index)!;
            const row = figureRow[at]!;
            // Its share stands under the step before it, where the water narrows.
            const share = index > 0 ? kept[index]!.kept : null;
            const top = share !== null ? figureRow[lineOf[side]!.get(index - 1)!]! + 1 : row;
            const marked = flow.mark?.step === stepKey(step) ? flow.mark : undefined;
            const look = marked && toneOf(marked);
            const ident = stepId(joined ? JOINED : side, index);
            const linked = step.href !== undefined || step.render !== undefined;
            const isJoint = joined && heads && index === 0;
            const about = heads && !joined ? `${step.name} (${flow.name})` : step.name;

            const remarks: Note[] = [];
            if (marked) remarks.push({ key: "mark", about, mark: marked, words: marked.note });
            if (isJoint && words?.rest !== undefined && unnamed > 0) {
              remarks.push({
                key: "rest",
                about,
                words: (
                  <>
                    <span className="text-fg-body tabular-nums">
                      {numberFormatter(locale, format).format(unnamed)}
                    </span>{" "}
                    {words.rest}
                  </>
                ),
              });
            }
            if (drawn(step.remark)) remarks.push({ key: "remark", about, words: step.remark });
            if (beside) notes.push(...remarks.map((n) => ({ ...n, key: `${ident} ${n.key}` })));

            const name = linked
              ? renderAs("a", step.render, {
                  href: step.href,
                  className: cn(
                    linkVariants({ variant: "row" }),
                    "overflow-visible whitespace-normal text-inherit hover:text-fg",
                  ),
                  children: step.name,
                })
              : step.name;
            /** The joined flow's names stand on the other side of the river. */
            const across = beside && joined;
            return (
              <li
                key={stepKey(step)}
                data-slot="funnel-river-step"
                data-marked={marked ? "" : undefined}
                data-step={ident}
                className={cn(
                  "grid min-w-0 grid-rows-subgrid",
                  across ? "col-span-full grid-cols-subgrid" : "col-start-1 grid-cols-1",
                )}
                style={{ gridRow: `${own(top)} / ${own(row) + 1}` }}
              >
                {/* From the figures to the bank, and on through behind the joined river. */}
                <span
                  aria-hidden
                  data-slot="funnel-river-rule"
                  className={cn(
                    "relative h-px self-start bg-line/30 forced-colors:bg-[GrayText]",
                    at > 0 && "-top-px",
                    across ? "col-span-full" : "col-start-1",
                    beside && !joined && (before ? "-me-(--gap)" : "-ms-(--gap)"),
                  )}
                  style={{
                    gridRow: "-2",
                    marginInlineStart: beside
                      ? undefined
                      : `calc(-1 * var(--gap) - ${bankOf(lines[at], joined ? JOINED : side)} * var(--river))`,
                  }}
                />
                {across && (
                  <span
                    data-slot="funnel-river-step-name"
                    className={cn(
                      "col-start-1 min-w-0 pt-2.5 text-end leading-5 wrap-break-word text-fg-body transition-colors spring-settle @max-sm/river:pt-3 @max-sm/river:text-sm @max-sm/river:leading-5",
                      lit === ident && "text-fg",
                    )}
                    style={{ gridRow: "-2" }}
                  >
                    {name}
                  </span>
                )}
                <span
                  className={cn(
                    "flex min-w-0 flex-col pt-2",
                    before ? "items-end text-end" : "items-start",
                    across ? "col-start-3" : "col-start-1",
                  )}
                  style={{ gridRow: "-2" }}
                >
                  {!across && (
                    <span
                      data-slot="funnel-river-step-name"
                      className={cn(
                        "max-w-full text-sm leading-5 wrap-break-word text-fg-muted transition-colors spring-settle",
                        lit === ident && "text-fg",
                      )}
                    >
                      {name}
                    </span>
                  )}
                  <span
                    className={cn(
                      "flex max-w-full flex-wrap items-baseline gap-x-2 leading-7 @xl/river:gap-x-2.5",
                      before && "flex-row-reverse",
                    )}
                  >
                    <RollingNumber
                      // Its digits are boxes side by side: a number reads from the left everywhere.
                      dir="ltr"
                      data-slot="funnel-river-step-count"
                      className="text-lg leading-7 font-medium text-fg tabular-nums"
                      value={step.value}
                      locale={locale}
                      format={format}
                    />
                    {drawn(step.change) && (
                      <span
                        data-slot="funnel-river-step-change"
                        className="text-sm leading-5 whitespace-nowrap"
                      >
                        {step.change}
                      </span>
                    )}
                    {drawn(step.detail) && (
                      <span
                        data-slot="funnel-river-step-detail"
                        className="text-sm leading-5 text-fg-muted tabular-nums"
                      >
                        {step.detail}
                      </span>
                    )}
                  </span>
                  {index > 0 && share === null && (
                    <span className="sr-only">
                      {step.rate === false
                        ? (words?.noRate ?? charts.rateNone)
                        : (words?.unknownRate ?? charts.rateUnknown)}
                    </span>
                  )}
                  {remarks.map((note) => (
                    <span
                      key={note.key}
                      data-slot={`funnel-river-step-${note.key}`}
                      className={cn("mt-0.5 text-sm leading-5 text-pretty text-fg-muted", inColumn)}
                    >
                      {wordsOf(note, false)}
                    </span>
                  ))}
                </span>
                {share !== null && (
                  <span
                    data-slot="funnel-river-step-rate"
                    className={cn(
                      "row-start-1 flex flex-wrap items-center gap-x-1.5 self-end pt-1.5 pb-1 text-sm leading-4 text-fg-muted",
                      before && "flex-row-reverse",
                      across ? "col-start-3" : "col-start-1",
                    )}
                  >
                    <span
                      className={cn(
                        "flex items-center gap-x-1 whitespace-nowrap tabular-nums",
                        look && cn("font-medium", look.text),
                      )}
                    >
                      <Icon icon={look?.icon ?? ArrowDown02Icon} size={13} />
                      {percent(share)}
                      <span className="sr-only">
                        {" "}
                        {rateLabels?.[rate] ??
                          (rate === "first" ? charts.rateFirst : charts.ratePrevious)}
                      </span>
                    </span>
                    {drawn(step.rateChange) && (
                      <span data-slot="funnel-river-step-rate-change" className="whitespace-nowrap">
                        {step.rateChange}
                      </span>
                    )}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </li>
    );
  };

  const lists = flows.map(list);

  return (
    <div
      data-slot="funnel-river"
      data-tone={tone}
      data-draw-in={drawIn || undefined}
      role="group"
      className={cn("@container/river min-w-0", className)}
      {...props}
    >
      <div
        className={cn(
          "relative isolate grid gap-x-(--gap)",
          beside
            ? cn(
                "grid-cols-[minmax(0,1fr)_var(--river)_minmax(0,1fr)] [--gap:0.5rem] [--river:4.5rem]",
                "@min-[17rem]/river:[--gap:0.75rem] @min-[17rem]/river:[--river:6.25rem]",
                "@sm/river:[--river:7.75rem] @xl/river:[--gap:1.5rem] @xl/river:[--river:14rem]",
              )
            : cn(
                "grid-cols-[var(--river)_minmax(0,1fr)] [--gap:1rem] [--river:5.5rem]",
                "@2xs/river:[--river:6.5rem] @sm/river:[--river:9rem]",
                "@xl/river:[--gap:1.5rem] @xl/river:[--river:16rem]",
              ),
        )}
        style={{ gridTemplateRows: rows.join(" ") }}
        {...pointing}
      >
        {/* One list of flows, each a list of its steps. The rows are the whole figure's, so what
            stands on one line does so in every one of them. */}
        <ol
          data-slot="funnel-river-list"
          className="col-span-full row-span-full grid grid-cols-subgrid grid-rows-subgrid"
        >
          {lists}
        </ol>
        <div
          aria-hidden
          data-slot="funnel-river-course"
          className={cn(
            "pointer-events-none row-span-full row-start-1 grid grid-rows-subgrid rtl:-scale-x-100",
            beside ? "col-start-2" : "col-start-1",
          )}
        >
          {lines.map((line, at) => (
            <div
              key={at}
              data-slot="funnel-river-row"
              // Every section lies on the one after it.
              style={{
                gridRow: `${figureRow[at]} / ${figureRow[at + 1] ?? -1}`,
                zIndex: lines.length - at,
              }}
            >
              <div
                data-slot="funnel-river-water"
                style={
                  {
                    "--pour-from": `${pouredTo(at / lines.length)}ms`,
                    "--pour-for": `${pouredTo((at + 1) / lines.length) - pouredTo(at / lines.length)}ms`,
                  } as CSSProperties
                }
              >
                <Water line={line} lit={lit} />
              </div>
            </div>
          ))}
        </div>
      </div>
      {notes.length > 0 && (
        <ul
          data-slot="funnel-river-notes"
          className="mt-4 flex flex-col gap-1 text-sm leading-5 text-fg-muted @xl/river:hidden"
        >
          {notes.map((note) => (
            <li key={note.key} className="flex items-start gap-1.5">
              {note.mark && (
                <span className="flex h-5 shrink-0 items-center">
                  <Icon
                    icon={toneOf(note.mark).icon}
                    size={14}
                    className={toneOf(note.mark).text}
                  />
                </span>
              )}
              <span className="min-w-0 text-pretty">{wordsOf(note, true)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** How far a stream's bank towards the figures is from them, as a share of the river. */
function bankOf(line: RiverLine | undefined, stream: RiverStream): number {
  const stretch = line?.stretches.find((each) => each.stream === stream);
  return stretch ? Math.max(0, Math.round((1 - stretch.from[1]) * 1e4) / 1e4) : 0;
}
