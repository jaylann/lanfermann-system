"use client";

import { type CSSProperties, memo, useMemo } from "react";

import { placeOf, threadInk, threadPath } from "@/internal/thread";
import { cn } from "@/lib/cn";

import { type LaidWords, laySliderMarks, type MarksLayout, OVER } from "./slider-marks-layout";
import type { DrawnMark, SliderMarks as Marks } from "./use-slider-marks";

/**
 * Words are as large as the reader's root font size makes them, and what is reckoned for them has
 * to follow: every measure here is in px at the usual 16px, and is drawn in rem.
 */
const rem = (px: number) => `${px / 16}rem`;

/** The size of a line of words. */
const LINE = 18;
/** The fan's thread: straight out of the scale, one bend, and straight into the words. */
const FALL = { out: 10, in: 30, end: 34 };
/** Where a thread begins: at the scale, or a little under the head of an arrow. */
const FROM = { scale: 4, arrow: 10 };
/** From the scale to the first row of a stair. */
const STEP = 13;
/** The tip of the arrow of a mark past the end, from the end, and the room it takes. */
const TIP = 10;
const PAST = 12;

/** What is lit changes with the thumb that arrives. */
const paint = "transition-[stroke,fill] spring-snap";
const lit = "stroke-accent forced-colors:stroke-[Highlight]";

/**
 * What stands on the scale: a stroke for the goal, a disc where it began, a ring for any other. The
 * shape says what it is and stays; the colour says that the thumb stands on it.
 */
function Sign({ mark: { at, beyond, origin, goal }, x, here, disabled }: Pin) {
  const ink = disabled
    ? "stroke-on-disabled forced-colors:stroke-[GrayText]"
    : cn(goal ? "stroke-fg" : "stroke-fg-muted", "forced-colors:stroke-[CanvasText]");
  if (beyond) {
    // The scale ends here, the way goes on.
    const to = (px: number) => (at === 0 ? 1 - px : px);
    return (
      <path
        d={`M${to(TIP - 3.5)} -0.5L${to(TIP)} 3L${to(TIP - 3.5)} 6.5`}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={ink}
      />
    );
  }
  if (goal)
    return (
      <line
        {...{ x1: x, x2: x, y1: -1, y2: 7 }}
        strokeWidth={2}
        strokeLinecap="round"
        className={cn(paint, here ? lit : ink)}
      />
    );
  const disc = disabled
    ? "fill-on-disabled forced-colors:fill-[GrayText]"
    : here
      ? "fill-accent forced-colors:fill-[Highlight]"
      : "fill-fg-muted forced-colors:fill-[CanvasText]";
  // The colour of what it lies on, so that the way's line does not run through it.
  const ring = "fill-(--surface-below) forced-colors:fill-[Canvas]";
  return (
    <circle
      {...{ cx: x, cy: 3, r: 2.25 }}
      strokeWidth={1.5}
      className={cn(paint, here ? lit : ink, origin ? disc : ring)}
    />
  );
}

type Pin = { mark: DrawnMark; x: number; here: boolean; disabled: boolean };

/** A mark and the thread to its words, in one drawing `height` high. */
function Thread({
  mark,
  words: { from, tie },
  form,
  height,
  here,
  disabled,
}: Omit<Pin, "x"> & { words: LaidWords; form: MarksLayout["form"]; height: string }) {
  // The middle of the pixel the mark stands on.
  const [x, to] = [from + 0.5, tie + 0.5];
  const begin = mark.beyond ? FROM.arrow : FROM.scale;
  const look = cn(paint, here ? lit : cn(threadInk, disabled && "forced-colors:stroke-[GrayText]"));
  return (
    <svg
      width={1}
      aria-hidden
      fill="none"
      className={cn(
        "pointer-events-none absolute start-0 top-0 overflow-visible rtl:-scale-x-100",
        here && "z-1",
      )}
      style={{ height }}
    >
      {form !== "list" && x === to && (
        <line {...{ x1: rem(x), x2: rem(x), y1: rem(begin), y2: "100%" }} className={look} />
      )}
      {/* 16 units are 1rem: a path takes no other lengths. */}
      <svg width="1rem" height="1rem" viewBox="0 0 16 16" overflow="visible">
        {form !== "list" && x !== to && (
          <path d={threadPath(x, to, { begin, ...FALL })} className={look} />
        )}
        <Sign mark={mark} x={x} here={here} disabled={disabled} />
      </svg>
    </svg>
  );
}

/** Flat words that can be pressed: a wash under them, as any quiet button has it. */
const plate = cn(
  "touch-target isolate before:absolute before:-inset-x-1.5 before:top-0 before:-bottom-[3px] before:-z-1 before:rounded-sm before:transition-colors before:spring-seat",
  "focus-visible:outline-0 focus-visible:before:outline-2 focus-visible:before:outline-accent",
);
const wash = "hover:before:bg-hover hover:before:spring-snap active:before:bg-hover";

/**
 * What says at rest that they can be pressed: the underline a link has, in the grey of the words.
 * Those the thumb has reached have none: there is nowhere to go.
 */
const underline = (still: boolean) =>
  cn(
    "underline decoration-1 underline-offset-[0.25em] transition-[color,text-decoration-color] spring-snap",
    still ? "decoration-transparent forced-colors:no-underline" : "decoration-fg-muted",
  );

/** The lines of a stair or a list, each cut where its figure ends, which may be on a later line. */
function cutAt(figure: string, lines: readonly string[]) {
  let left = figure.length;
  return lines.map((line) => {
    const of = Math.max(0, left);
    left -= line.length + 1;
    return { value: line.slice(0, of), name: line.slice(of).trimStart() };
  });
}

/**
 * The words of a mark: its value and what stands there. Pressed, the thumb goes there; one that
 * takes no press (`press`) is the same words as text, with nothing that says it could be.
 */
function Words({
  mark: { figure, word, goal, to, beyond, press: pressable },
  words: { left, width, tie, lines, align },
  form,
  top,
  here,
  still,
  disabled,
  go,
}: Omit<Pin, "x"> & {
  words: LaidWords;
  form: MarksLayout["form"];
  /** Where they begin. In a list they follow each other. */
  top: string;
  /** The thumb is on the mark: there is nowhere to go. */
  still: boolean;
  go: Marks["go"];
}) {
  const hover = pressable && !here && "group-hover/mark:text-fg";
  const line = pressable && !disabled && underline(still);
  // Without a thread the thumb's colour does not reach the words, so there the value takes it.
  const ink = here && form === "list" ? "text-accent forced-colors:text-[Highlight]" : "text-fg";
  const valueLook = cn(
    "font-medium",
    !disabled && (goal || here ? ink : cn("text-fg-body", hover)),
    // What is underlined is the name, or the value of a mark that has none.
    !word && line,
  );
  const nameLook = cn(!disabled && !goal && cn("text-fg-muted", hover), line);
  // Words that end at their thread hang from it and not from the width they were reckoned to have.
  const hung = form === "stair" && align === "end";
  const place = {
    "data-slot": "slider-mark",
    "aria-current": here || undefined,
    className: cn(
      "text-sm leading-[1.125rem]",
      form === "list"
        ? "relative max-w-full wrap-anywhere not-first:mt-(--mark-gap) first:mt-(--mark-lead)"
        : "absolute whitespace-nowrap",
      { start: "text-start", center: "text-center", end: "text-end" }[align],
      disabled ? "text-on-disabled" : "text-fg",
      pressable && "group/mark pointer-events-auto select-none",
      pressable && !disabled && cn(plate, !still && wash),
    ),
    style:
      form === "list"
        ? undefined
        : {
            top,
            ...(hung ? { insetInlineEnd: rem(-tie - 1) } : { insetInlineStart: rem(left) }),
            minWidth: rem(width),
          },
  } as const;
  const written =
    form === "fan" ? (
      <>
        <span className={cn("block", valueLook)}>{figure}</span>
        {lines.map((line, index) => (
          <span key={index} className={cn("-mt-0.5 block", nameLook)}>
            {line}
          </span>
        ))}
      </>
    ) : (
      cutAt(figure, lines).map(({ value, name }, index) => (
        <span key={index} className="block">
          {value && <span className={valueLook}>{value}</span>}
          {value && name && " "}
          {name && <span className={nameLook}>{name}</span>}
        </span>
      ))
    );
  if (!pressable) return <div {...place}>{written}</div>;
  return (
    <button
      type="button"
      // The arrows and the page keys reach every mark on the scale from the thumb, which is the Tab
      // stop. They end before one that lies past it, so that is a stop of its own.
      tabIndex={beyond ? 0 : -1}
      disabled={disabled}
      // A press by the keyboard is a click without a count.
      onClick={({ detail }) => go(to, detail === 0)}
      {...place}
    >
      {written}
    </button>
  );
}

/** How many lines the rows before `row` take, a row as high as its tallest words. */
function linesBefore({ words }: MarksLayout, row: number) {
  let lines = 0;
  for (let one = 0; one < row; one++)
    lines += Math.max(
      1,
      ...words.filter((each) => each.row === one).map((each) => each.lines.length),
    );
  return lines;
}

/** Where a row's words begin, and with it how long a straight thread is. */
const topOf = (layout: MarksLayout, row: number) =>
  layout.form === "fan"
    ? rem(FALL.end)
    : // Under a finger the rows stand further apart, so that each takes its own press.
      `calc(${rem(STEP + LINE * linesBefore(layout, row))} + var(--mark-lead) + ${row} * var(--mark-gap))`;

/** The last row ends where its words do, and not where a next one would begin. */
const heightOf = (layout: MarksLayout) =>
  layout.form === "fan"
    ? rem(FALL.end + LINE + LINE * Math.max(...layout.words.map(({ lines }) => lines.length)))
    : `calc(${topOf(layout, 1 + Math.max(...layout.words.map(({ row }) => row)))} - var(--mark-gap) + 0.25rem)`;

/**
 * The way: a quiet line from where the value stood to the goal, and over it, in ink, what is still
 * missing from where the thumb is. So the ink shortens as one pulls, and is gone on arrival. Both
 * are cut to their ends, so nothing is laid out as they move.
 */
function Way({ marks, now, disabled }: { marks: Marks["marks"]; now: number; disabled: boolean }) {
  const goal = marks.find((mark) => mark.goal);
  if (!goal) return null;
  const origin = marks.find((mark) => mark.origin)?.at ?? now;
  // Up to the arrow of a goal past the end; else to its middle.
  const reach = goal.beyond ? TIP - 1 : 0;
  const cut = (from: number): CSSProperties => {
    const inset = (share: number, past: number) =>
      `calc(${rem(PAST - past)} + ${share} * (100% - ${rem(2 * PAST)}))`;
    const [left, right] = from < goal.at ? [from, goal.at] : [goal.at, from];
    const forth = from < goal.at || goal.at === 1;
    return {
      // Past its edges above and below: there it would cut a line that stands between two pixels.
      clipPath: `inset(-1px ${inset(1 - right, forth ? reach : 0)} -1px ${inset(left, forth ? 0 : reach)})`,
    };
  };
  // Once the thumb is past the goal nothing is missing; on it, the ink has shrunk to nothing.
  const missing = (goal.at - now) * (goal.at - origin) >= 0;
  return (
    <span
      data-slot="slider-way"
      aria-hidden
      className="absolute top-0.5 h-0.5 rtl:-scale-x-100"
      style={{ insetInline: rem(-PAST) }}
    >
      {/* The system's grey lies near its ink: there what is covered is thinner, and gone when off. */}
      <span
        className={cn(
          "absolute inset-0 bg-line",
          disabled
            ? "forced-colors:hidden"
            : "forced-colors:top-[0.5px] forced-colors:h-px forced-colors:bg-[GrayText]",
        )}
        style={cut(origin)}
      />
      <span
        data-slot="slider-way-missing"
        className={cn(
          "absolute inset-0 slider-way",
          disabled
            ? "bg-on-disabled forced-colors:bg-[GrayText]"
            : "bg-fg forced-colors:bg-[CanvasText]",
          !missing && "opacity-0",
        )}
        style={cut(missing ? now : goal.at)}
      />
    </span>
  );
}

/**
 * The marks as they stand in the widths of one layout; the style sheet shows it there. It is drawn
 * again only when a mark is reached or left (`reached`, a digit for each), not on every move.
 */
const Layout = memo(function Layout({
  layout,
  marks,
  reached,
  disabled,
  go,
}: {
  layout: MarksLayout;
  marks: readonly DrawnMark[];
  reached: string;
  disabled: boolean;
  go: Marks["go"];
}) {
  const { form, tiers } = layout;
  const rows = layout.words.map((words, index) => {
    const mark = marks[index]!;
    const still = reached[index] === "1";
    const shared = { mark, words, form, disabled, here: !disabled && still };
    const top = topOf(layout, words.row);
    return {
      at: placeOf(mark.at),
      thread: <Thread {...shared} height={top} />,
      words: <Words key={index} {...shared} {...{ top, still, go }} />,
    };
  });
  const list = form === "list";
  return (
    <div
      data-tiers={tiers.join(" ")}
      className="relative slider-marks"
      style={list ? { paddingTop: rem(STEP) } : { height: heightOf(layout) }}
    >
      {rows.map(({ at, thread, words }, index) => (
        <div key={index} className="absolute inset-y-0 w-0" style={{ insetInlineStart: at }}>
          {thread}
          {!list && words}
        </div>
      ))}
      {list && (
        // From one end of the trough to the other.
        <div className="flex flex-col items-start" style={{ marginInline: rem(-OVER) }}>
          {rows.map(({ words }) => words)}
        </div>
      )}
    </div>
  );
});

/**
 * The marks of a slider, on a scale of their own under the trough: what stands there, the thread
 * to its words, and the line for the way that is still missing. `now` is where the thumb stands,
 * from 0 to 1. Internal: `SliderControl` draws it.
 */
export function SliderMarks({
  marks: { marks: given, reached, go, lane },
  now,
  disabled,
}: {
  marks: Marks;
  now: number;
  disabled: boolean;
}) {
  // What is written and where decides, not the objects a page makes anew each time.
  const written = JSON.stringify(given);
  const { marks, layouts } = useMemo(() => {
    const list = JSON.parse(written) as DrawnMark[];
    return { marks: list, layouts: laySliderMarks(list) };
  }, [written]);
  if (marks.length === 0) return null;
  return (
    <div
      data-slot="slider-marks"
      className="pointer-events-none relative isolate col-span-2 mx-0.5 slider-marks-lane slider-geometry"
    >
      <div ref={lane} className="@container relative mx-[calc(var(--slider-thumb)/2)]">
        <Way marks={marks} now={now} disabled={disabled} />
        {layouts.map((layout) => (
          <Layout
            key={layout.tiers[0]}
            {...{ layout, marks, disabled, go }}
            reached={reached.map(Number).join("")}
          />
        ))}
      </div>
    </div>
  );
}
