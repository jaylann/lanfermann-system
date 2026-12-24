"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import { type CSSProperties, type ReactNode, useId, useState } from "react";

import { forcedBox, forcedRule } from "@/internal/chart/forced-colors";
import { middle, pct, type RowAxis, rowAxis, thicknesses } from "@/internal/chart/row-axis";
import { usualPaint } from "@/internal/chart/usual";
import { textWidthAtMost } from "@/internal/text-width";
import { cn } from "@/lib/cn";

import {
  drawnChance,
  foldOf,
  type Held,
  isJudged,
  isOutside,
  type Judged,
  MIN_ROWS,
  type Outside,
  type QuietSection,
  type Section,
} from "./outliers";
import {
  chanceBox,
  FoldKey,
  FoldPanel,
  HIDDEN,
  keyPair,
  Name,
  OutlierFrame,
  PartBox,
  Rates,
  Said,
  Worth,
} from "./parts";
import { type OutlierFigures, type OutlierProps, useOutliers } from "./use-outliers";

export type OutlierListProps = OutlierProps & {
  /**
   * How many rows stand from the start at the least; the rest is folded away. All that really differ
   * always stand, so there may be more. 5 when left out; `Infinity` folds none away.
   */
  minRows?: number;
};

/** The thickest bar, and the height of the ground of chance, the same in every row, in px. */
const THICKEST = 28;
const GROUND = 12;
/** A bar hardly thinner than the ground would leave a step of a px beside it: it is as thick or thinner. */
const NEARLY = GROUND - 2;
/** The round of a corner that stands free. */
const ROUND = 3;

/**
 * The columns every row shares, however long its figures are. On a phone each row has two of its own,
 * so that a long figure takes the room of its own name only, and the drawing stands below.
 */
const COLUMNS = {
  all: "grid @min-[44rem]/outliers:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto_auto] @min-[44rem]/outliers:gap-x-6",
  /** Where no row has anything to say about its worth. */
  worthless:
    "grid @min-[44rem]/outliers:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto] @min-[44rem]/outliers:gap-x-6",
};
const SHARED =
  "col-span-full grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 @min-[44rem]/outliers:grid-cols-subgrid @min-[44rem]/outliers:gap-x-6";

type Marks = { axis: RowAxis; thick: ReadonlyMap<string, number>; ink: (held: Outside) => string };

/**
 * Parts of a whole held against all the others together, a row each: a course against the other
 * courses, a machine against the other machines. Every row hangs on one line, the others' rate. What
 * chance allows a part of its size lies around that line as a quiet ground, and only what goes past
 * it has a colour: as long as the rate is off, as thick as that is worth. At the row's end stand the
 * figures: the rate and the others', and what the distance is worth.
 *
 * Use it where people look up each figure, or where the parts lead somewhere they compare by row. An
 * `OutlierPlot` takes the same `data` and tells at a glance who stands out from many. For a value
 * before and after per row take a `Dumbbell`, for one amount per row a `BarList`, for a goal per row
 * a `Bullet`: none of them knows what is only chance.
 *
 * The caller says how far chance reaches (`chance`). Among many parts that has to be far, 99 of 100:
 * see `OutlierPart`. The parts that differ stand first, by what they are worth; the others are folded
 * away under a key and keep the same scale. The bars are for the eye: the rows are lists whose words
 * say all of it.
 */
export function OutlierList({
  data,
  label,
  unit,
  worthUnit,
  format,
  rateFormat,
  locale,
  colors,
  better,
  masked,
  maskCount,
  maskScale,
  drawIn = true,
  defaultOpen = false,
  minRows = MIN_ROWS,
  empty,
  words: wordsProp,
  className,
  ...props
}: OutlierListProps) {
  const [open, setOpen] = useState(defaultOpen);
  const figures = useOutliers({
    data,
    unit,
    worthUnit,
    format,
    rateFormat,
    locale,
    masked,
    maskCount,
    maskScale,
    words: wordsProp,
  });
  return (
    <OutlierFrame
      data-slot="outlier-list"
      label={label}
      figures={figures}
      empty={empty}
      className={className}
      {...props}
    >
      <OutlierRows
        {...{ label, figures, colors, better, drawIn, minRows, open }}
        onOpenChange={setOpen}
      />
    </OutlierFrame>
  );
}

/**
 * All of the list inside its figure. An `OutlierPlot` that is a list on a narrow page (`plotFrom`) is
 * this one, with the plot's own fold.
 */
export function OutlierRows({
  label,
  figures,
  colors,
  better,
  drawIn,
  minRows,
  open,
  onOpenChange,
}: Pick<OutlierListProps, "label" | "colors" | "better"> & {
  figures: OutlierFigures;
  drawIn: boolean;
  minRows: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { rows, words } = figures;

  const judged = rows.filter(isJudged);
  const outside = rows.filter(isOutside);
  // Every mark and every range, those folded away too: unfolding them moves nothing.
  const axis = rowAxis(
    judged.flatMap(({ gap, low, high }) => [gap, low, high]),
    0.04,
  );
  const px = thicknesses(
    outside.map(({ worth }) => worth ?? 0),
    THICKEST,
  );
  const thick = new Map(
    outside.map(({ key }, at) => [key, px[at] === NEARLY ? GROUND : Math.max(2, px[at]!)]),
  );
  const ink = ({ stand }: Outside) => usualPaint(stand, better, colors).ink;
  const marks: Marks = { axis, thick, ink };
  const { shown, folded, hidden } = foldOf(rows, minRows);
  const valued = outside.length > 0 || rows.some(({ stand }) => stand === "few");
  /** No row stands from the start (`minRows={0}`): then what explains the rows unfolds with them. */
  const none = shown.length === 0;
  const dots = [...shown, ...(open || none ? folded : [])].some(({ kind }) => kind === "within");
  // A part within chance is on a side as well, and its dot shows it.
  const [lower, higher] = [judged.some(({ gap }) => gap < 0), judged.some(({ gap }) => gap > 0)];
  const [start] = shown;

  /** The row with the widest rate and the one with the widest worth, unseen in their heads (`Sizer`). */
  const widest = (text: (held: Held) => string) => {
    const widths = rows.map((held) => textWidthAtMost(text(held), 1));
    return rows[widths.indexOf(Math.max(...widths))];
  };
  const longRate = widest((held) =>
    held.rate === null
      ? words.unknown
      : figures.scaleless
        ? // Every row of glyphs is as wide as the next one, and tells no rate by its width.
          (figures.side(held) ?? `${figures.rateMask.before}${HIDDEN}${figures.rateMask.after}`)
        : figures.rate(held.rate) +
          (held.others === null ? "" : words.instead(figures.rate(held.others))),
  );
  const longWorth = widest(({ stand, worth }) =>
    stand === "few" ? words.tooFew(figures.units) : worth === null ? "" : figures.worth(worth),
  );

  const sections = (list: readonly Section[], stands: boolean) =>
    list.map((section, at) => (
      <Rows
        key={section.kind}
        section={section}
        first={stands && at === 0}
        figures={figures}
        marks={marks}
        valued={valued}
        drawIn={drawIn && stands}
        label={section.kind === "outside" ? label : words[section.kind]}
      />
    ));

  // On a phone two long heads wrap beside each other.
  const heads = (
    <div
      aria-hidden
      className={cn(
        SHARED,
        "grid-cols-[minmax(min-content,1fr)_auto] px-2 pb-2 text-xs text-fg-muted",
      )}
    >
      <span className="@min-[44rem]/outliers:hidden">{words.rate}</span>
      {/* The head of the first rows shares the line, where they have one. */}
      <span className="hidden @min-[44rem]/outliers:block">
        {start?.head && start.kind !== "outside" && words[start.kind]}
      </span>
      <span className="relative hidden h-4 @min-[44rem]/outliers:block">
        {judged.length > 0 && (
          <span
            className="absolute -translate-x-1/2 whitespace-nowrap text-fg-body"
            style={{ left: pct(axis.at(0)) }}
          >
            {lower && <span className="absolute right-full mr-4 text-fg-muted">{words.lower}</span>}
            {words.others}
            {higher && (
              <span className="absolute left-full ml-4 text-fg-muted">{words.higher}</span>
            )}
          </span>
        )}
      </span>
      <span className="hidden text-right @min-[44rem]/outliers:block">
        {words.rate}
        {longRate && (
          <Sizer>
            <Rates held={longRate} figures={figures} />
          </Sizer>
        )}
      </span>
      {valued && (
        <span className="text-right">
          {outside.length > 0 && words.worth}
          {longWorth && (
            <Sizer>
              <Worth held={longWorth} figures={figures} />
            </Sizer>
          )}
        </span>
      )}
    </div>
  );
  const key = judged.length > 0 && (
    <Key outside={outside} dots={dots} marks={marks} figures={figures} />
  );

  return (
    <Collapsible.Root open={open} onOpenChange={onOpenChange}>
      {/* The rows reach a little past the figure, so that their words stand on its edge. */}
      <div className={cn("-mx-2", valued ? COLUMNS.all : COLUMNS.worthless)}>
        {!none && heads}
        {sections(shown, true)}
        {hidden > 0 && (
          <FoldPanel className={SHARED}>
            <div className={cn(SHARED, "content-start")}>
              {none && heads}
              {sections(folded, false)}
              {none && key && <div className="col-span-full px-2">{key}</div>}
            </div>
          </FoldPanel>
        )}
      </div>
      {!none && key}
      {hidden > 0 && (
        <FoldKey open={open} hidden={hidden} none={none} figures={figures}>
          {foldedWords(shown, folded, words)}
        </FoldKey>
      )}
    </Collapsible.Root>
  );
}

/**
 * What is folded away: how many of each kind, and where all are of one, only what they are, since the
 * key counts them. Nothing where rows of that kind stand over it already.
 */
function foldedWords(
  shown: readonly Section[],
  folded: readonly QuietSection[],
  words: OutlierFigures["words"],
): string | undefined {
  const [only] = folded;
  if (folded.length === 1 && only) {
    const stands = shown.some(({ kind }) => kind === only.kind);
    return stands ? undefined : words[only.kind];
  }
  return folded
    .map(({ kind, rows }) =>
      kind === "within" ? words.withinCount(rows.length) : words.unjudgedCount(rows.length),
    )
    .join(", ");
}

/** Keeps a column as wide as its longest figure, also while the row that has it is folded away. */
const Sizer = ({ children }: { children: ReactNode }) => (
  <span className="invisible block h-0 overflow-hidden text-control whitespace-nowrap">
    {children}
  </span>
);

/** The rows of one kind under their head. */
function Rows({
  section: { rows, head },
  first,
  label,
  figures,
  marks,
  valued,
  drawIn,
}: {
  section: Section;
  /** Right under the heads of the columns. */
  first: boolean;
  label: string;
  figures: OutlierFigures;
  marks: Marks;
  /** Whether there is a column for what the parts are worth. */
  valued: boolean;
  drawIn: boolean;
}) {
  const id = useId();
  const nought = pct(marks.axis.at(0));
  return (
    <div className={cn(SHARED, head && !first && "mt-6")}>
      {head && (
        <p
          id={id}
          className={cn(
            "col-span-full px-2 pb-2 text-xs text-fg-muted",
            first && "@min-[44rem]/outliers:hidden",
          )}
        >
          {label}
        </p>
      )}
      <ul
        aria-label={head ? undefined : label}
        aria-labelledby={head ? id : undefined}
        className={SHARED}
      >
        {rows.map((held, at) => (
          <li key={held.key} className={cn(SHARED, "border-t border-hairline")}>
            <PartBox
              part={held.part}
              className={cn(SHARED, "items-center rounded-md px-2 text-control leading-5")}
            >
              <span
                className={cn(
                  "min-w-0 pt-2.5 wrap-break-word text-fg-body @min-[44rem]/outliers:py-2",
                  isOutside(held) && "@min-[44rem]/outliers:py-3",
                )}
              >
                <Name held={held} figures={figures} />
              </span>
              {/* On a phone the drawing is a strip of its own under the words; a row nobody can judge
                  has nothing to draw there. */}
              <span
                aria-hidden
                className={cn(
                  "relative order-3 col-span-full mt-1 mb-2 h-7 self-stretch @min-[44rem]/outliers:order-none @min-[44rem]/outliers:col-span-1 @min-[44rem]/outliers:my-0 @min-[44rem]/outliers:h-auto",
                  !isJudged(held) && "hidden @min-[44rem]/outliers:block",
                )}
              >
                {isJudged(held) && (
                  <>
                    <span
                      className={cn("absolute inset-0", drawIn && "outlier-open")}
                      style={{ "--nought": nought, "--at": at } as CSSProperties}
                    >
                      <RowMarks held={held} marks={marks} />
                    </span>
                    {/* The others: one line through every row that is held against them, over the
                        hairlines between the rows. */}
                    <span
                      className={cn(
                        "absolute -inset-y-px w-px -translate-x-1/2 bg-line",
                        forcedRule,
                      )}
                      style={{ left: nought }}
                    />
                  </>
                )}
              </span>
              <span
                className={cn(
                  "order-2 col-span-full whitespace-nowrap tabular-nums @min-[44rem]/outliers:order-none @min-[44rem]/outliers:col-span-1 @min-[44rem]/outliers:pb-0 @min-[44rem]/outliers:text-right",
                  !isJudged(held) && "pb-2.5",
                )}
              >
                <Said>{figures.words.rate}</Said>
                <Rates held={held} figures={figures} />
              </span>
              {valued && (
                <span className="order-1 self-start pt-2.5 text-right whitespace-nowrap text-fg tabular-nums @min-[44rem]/outliers:order-none @min-[44rem]/outliers:self-center @min-[44rem]/outliers:pt-0">
                  {held.worth !== null && <Said>{figures.words.worth}</Said>}
                  <Worth held={held} figures={figures} />
                </span>
              )}
            </PartBox>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** From this thickness on a bar that is not final has an outline to dash. */
const OUTLINED = 10;

/** So much of a bar is seen at the least, in px. */
const LEAST = 2;

/** A row's marks: the ground of chance, and the bar past it or the dot within it. */
function RowMarks({ held, marks: { axis, thick, ink } }: { held: Judged; marks: Marks }) {
  const { from, to, cutStart, cutEnd } = axis.span(...drawnChance(held));
  const own = axis.at(held.gap);
  /**
   * `joint`: its end that a bar meets, and how round it is there; square where it goes `under` it. Over
   * the bar it leaves its least length free: a part right on the edge may be called unusual.
   */
  const ground = (joint?: { at: "left" | "right"; round: number }, under = false) => {
    const round = (at: "left" | "right", cut: boolean) =>
      cut ? 0 : joint?.at === at ? (under ? 0 : joint.round) : ROUND;
    const [left, right] = [round("left", cutStart), round("right", cutEnd)];
    const whole = pct(to - from);
    const isLeft = joint?.at === "left";
    const free = `${pct(isLeft ? to - own : own - from)} - ${LEAST}px`;
    return (
      <span
        className={cn("absolute", chanceBox)}
        style={{
          left: !isLeft
            ? pct(from)
            : under
              ? `calc(${pct(from)} - 1px)`
              : `max(${pct(from)}, ${pct(own)} + ${LEAST}px)`,
          width: !joint ? whole : under ? `calc(${whole} + 1px)` : `min(${whole}, ${free})`,
          borderRadius: `${left}px ${right}px ${right}px ${left}px`,
          ...middle(GROUND),
        }}
      />
    );
  };
  if (!isOutside(held)) {
    return (
      <>
        {ground()}
        <span
          className={cn(
            "absolute top-1/2 size-2 -translate-1/2 rounded-full bg-fg-muted",
            forcedBox.text,
          )}
          style={{ left: pct(own) }}
        />
      </>
    );
  }

  const more = held.stand === "more";
  const height = thick.get(held.key)!;
  const over = height >= GROUND;
  const color = ink(held);
  // Of the thicker one of the two a corner stands free where they meet: as round as the others, or as
  // the step between them is high.
  const round = Math.min(ROUND, Math.abs(height - GROUND) / 2);
  const joint = { at: more ? "right" : "left", round } as const;
  const [tip, inner] = [`${ROUND}px`, `${over ? round : 0}px`];
  // Held at its tip, which is the value; one that hardly passes the ground is still seen.
  const box = {
    ...(more ? { right: pct(1 - own) } : { left: pct(own) }),
    width: `calc(max(${LEAST}px, ${pct(Math.abs(own - (more ? to : from)))}) + ${over ? 0 : 1}px)`,
    borderRadius: more ? `${inner} ${tip} ${tip} ${inner}` : `${tip} ${inner} ${inner} ${tip}`,
    ...middle(height),
  };
  return (
    <>
      {/* The lower one of the two goes a px under the other, so no hairline opens between them. */}
      {over && ground(joint, true)}
      {held.part.incomplete ? (
        // Dashed: not final. One too thin for an outline is a dashed line, as thick as it would be.
        <span
          className={cn(
            "absolute border-dashed",
            height >= OUTLINED && cn("border-[1.5px]", more ? "border-l-0" : "border-r-0"),
          )}
          style={{
            ...box,
            ...(height < OUTLINED && { height: 0, borderTopWidth: height, borderRadius: 0 }),
            borderColor: color,
          }}
        />
      ) : (
        <span
          className={cn("absolute", forcedBox.text)}
          style={{ ...box, backgroundColor: color }}
        />
      )}
      {!over && ground(joint)}
    </>
  );
}

/** What the marks mean that their place doesn't say. */
function Key({
  outside,
  dots,
  marks: { ink, thick },
  figures: { words },
}: {
  outside: readonly Outside[];
  /** Whether rows stand whose mark is a dot on the ground. */
  dots: boolean;
  marks: Marks;
  figures: OutlierFigures;
}) {
  const [first] = outside;
  const other = keyPair(outside, ({ stand }) => stand);
  // As thick to each other as they are in the rows.
  const scaled = ({ key }: Held) =>
    Math.max(2, 2 * Math.round((6 * thick.get(key)!) / thick.get(first!.key)!));
  return (
    <div
      aria-hidden
      className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-fg-muted *:inline-flex *:items-center *:gap-2"
    >
      <span className="@min-[44rem]/outliers:hidden">
        <span className={cn("mx-1 h-3.5 w-px bg-line", forcedRule)} />
        {words.others}
      </span>
      <span>
        <span className={cn("grid h-3 w-6 place-items-center rounded-[3px]", chanceBox)}>
          {dots && <span className={cn("size-2 rounded-full bg-fg-muted", forcedBox.text)} />}
        </span>
        {/* Without a head over them, as nothing else stands, it names the rows it is under. */}
        {dots && outside.length === 0 ? words.within : words.chance}
      </span>
      {first && other && (
        <span>
          <span className="flex items-center gap-1">
            {[first, other].map((held) => (
              <span
                key={held.key}
                className={cn("w-4", scaled(held) > 4 && "rounded-[3px]", forcedBox.text)}
                style={{ height: scaled(held), backgroundColor: ink(held) }}
              />
            ))}
          </span>
          {words.thickness(words.worth)}
        </span>
      )}
    </div>
  );
}
