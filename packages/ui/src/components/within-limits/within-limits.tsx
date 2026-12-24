"use client";

import type { useRender } from "@base-ui/react/use-render";
import { type ComponentProps, type CSSProperties, Fragment, type ReactNode } from "react";

import { Icon } from "@/components/icon/icon";
import { useMasked } from "@/components/masked/mask-context";
import { type MaskUnit, maskUnit } from "@/components/masked/mask-unit";
import { MASK_LENGTH, MaskedValue } from "@/components/masked/masked-glyphs";
import { axisFormat } from "@/internal/chart/format";
import { known } from "@/internal/chart/scale";
import { forcedInk } from "@/internal/forced-colors";
import { renderAs } from "@/internal/render-as";
import { statusIcons } from "@/internal/status-icon";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { figureOf, type WithinLimitsFormat, writesOf } from "./amounts";
import {
  captionsOf,
  goodUnderName,
  INSET,
  limitsSentence,
  type NarrowPhrases,
  narrowPhrases,
  type Say,
  STEPS,
} from "./captions";
import { headWidths, leastNames, type SourceColumn } from "./heads";
import {
  type Columns,
  columnsOf,
  isLeftOf,
  type Limits,
  limitsOf,
  type Standing,
  standingOf,
  type Stood,
  type WithinLimitsArea,
} from "./limits";
import {
  Between,
  Disc,
  Mark,
  OpenDisc,
  pairOf,
  PastArrow,
  percent,
  Ring,
  verdictInk,
} from "./within-limits-marks";

export type { WithinLimitsArea, WithinLimitsFormat };

export type WithinLimitsItem = {
  /** What is measured: „Pünktlich zugestellt“. A long name wraps, it is never cut. */
  name: string;
  /** What counts. Null where nobody knows it, which is said and never drawn as nought. */
  value: number | null;
  /** The same from the source it is held against. Shown where the list names its `sources`. */
  other?: number | null;
  /**
   * Where the value is good, and how far past that it is still `fair`. An area each: `{ to: 8 }`
   * where less is better, `{ from: 0.94 }` where more is, both where it can be too low and too high.
   * An amount on a limit is within it. Left out, the figures stand there and nothing judges them.
   */
  limits?: { good: WithinLimitsArea; fair?: WithinLimitsArea };
  /** The most there can be, where the scale has such an end: 1 for a share, 5 for stars. */
  max?: number;
  /**
   * Whether `value` is not final (a month that still runs). Its mark comes apart, it says so in the
   * place of a verdict, and nothing judges it yet.
   */
  counting?: boolean;
  /** Why this row has no figure, where it isn't just unknown: „zu wenige Messungen“. */
  missing?: string;
  /** How this row's amounts are written, as the list's `format`; else that one. */
  format?: WithinLimitsFormat;
  /** A unit `Intl` has no word for. It stands once, after the name: „Ferritin, µg/l“. */
  unit?: string;
  /** Stays the same while the figures change; the name when left out. */
  key?: string;
  /** Where the row leads: the whole row is the link. */
  href?: string;
  /** A router's link in place of the `<a>` (`<Link href="…" />`). */
  render?: useRender.RenderProp;
};

/** The words a `WithinLimits` says on its own (`words`). */
export type WithinLimitsWords = {
  /** The verdicts, over their columns and under a figure that isn't good. */
  good: string;
  fair: string;
  poor: string;
  /** What `poor` is called once a row can be too low and too high: „zu kalt“, „zu warm“. */
  under: string;
  over: string;
  /** Before these two where a value is still fair, and where it lies past what is drawn. */
  slightly: string;
  far: string;
  /** Before an amount: „über 8 Std.“, „unter 94 %“, „gut bis 8 Std.“, „gut ab 94 %“, „19 bis 23 °C“. */
  above: string;
  below: string;
  upTo: string;
  from: string;
  to: string;
  /** For a side without a limit in a row that has one on the other. */
  noLimit: string;
  /** For a row without `limits`. */
  noLimits: string;
  /** In the place of a figure nobody has. */
  missing: string;
  /** Under a figure that is not final. */
  counting: string;
};

export type WithinLimitsProps = Omit<ComponentProps<"div">, "children"> & {
  data: readonly WithinLimitsItem[];
  /**
   * The names of the two sources, over their figures: the one a value is held against, then the one
   * that counts, `["Geplant", "Gemessen"]`. A long one breaks before the names of the rows do. Left
   * out, there is one figure per row and no head for it.
   */
  sources?: readonly [other: string, value: string];
  /**
   * How amounts are written: `Intl.NumberFormat` options, bands of them by size
   * (`ChartNumberFormat`), or a function that writes one amount as text. The function gets the
   * list's locale as the kit's own take it, so „7,5 s“ is `format={formatDuration}`.
   *
   * A figure that would read as if it stood on the other side of a limit („25,1 mm, mittel“ where
   * good ends at 25,1 mm) gets as many more decimals as it needs, up to three: „25,104 mm“. Past
   * those it is said as a bound, „über 25,1 mm“.
   *
   * A function gives up what only options can do. Its text is never shortened, so where an amount
   * has little room it should be short itself. It writes the limits too, so it should not round
   * them. A figure it writes like the limit it is past is a bound at once, „über 7,5 s“. Masked, no
   * unit stands beside the glyphs. A Server Component can't hand one over.
   */
  format?: WithinLimitsFormat;
  /**
   * `compact` is for a narrow place, a pane or a drawer: smaller letters and about two thirds of the
   * height. Each row says where good is under its name, beside the verdict, and its marks stand
   * below on their piece of the band; where poor begins is only heard. Beside a plot (from 40rem on)
   * it is the same table with closer rows.
   */
  variant?: "default" | "compact";
  /** The locale the amounts are written with; else that of the nearest `LocaleProvider`. */
  locale?: string;
  /**
   * Whether the figures and the limits are hidden: glyphs stand in their place and assistive tech
   * hears „Ausgeblendet“, while the marks and the verdicts stay. Left out, it follows the nearest
   * `MaskProvider`.
   */
  masked?: boolean;
  /** The list's own words, where its verdicts are called something else („im Rahmen“, „zu warm“). */
  words?: Partial<WithinLimitsWords>;
};

/** A row with where both of its values stand; null for one nobody knows or nothing judges. */
type Row = {
  item: WithinLimitsItem;
  limits: Limits | null;
  value: number | null;
  other: number | null;
  valueStands: Stood | null;
  otherStands: Stood | null;
};

function rowOf(item: WithinLimitsItem, hasOther: boolean): Row {
  const limits = limitsOf(item.limits);
  const value = known(item.value) ? item.value : null;
  const other = hasOther && known(item.other) ? item.other : null;
  const values = [value, other].filter(known);
  const stands = (amount: number | null): Stood | null =>
    amount === null || !limits
      ? null
      : { value: amount, ...standingOf(amount, limits, item.max, values) };
  return { item, limits, value, other, valueStands: stands(value), otherStands: stands(other) };
}

/** How the amounts of a row are written. */
type Written = {
  /** The words about its limits. Masked, every amount in them is `HIDDEN`. */
  say: Say;
  /** Its two figures; empty for one nobody knows, and masked. */
  figures: Record<"value" | "other", string>;
  /** What stands beside the glyphs of a masked figure. */
  unit?: MaskUnit;
};

/** Stands in a phrase where an amount is hidden: no text holds it, and all are as long. */
const HIDDEN = "\u0000";

function writtenOf(
  { value, other, valueStands, otherStands, limits }: Row,
  format: WithinLimitsFormat | undefined,
  words: WithinLimitsWords,
  language: string,
  isMasked: boolean,
): Written {
  if (isMasked) {
    const hide = () => HIDDEN;
    return {
      say: { ...words, full: hide, bare: hide, short: hide },
      figures: { value: "", other: "" },
      // What a function writes around a number is read off no amount but a real one.
      unit: typeof format === "function" ? undefined : maskUnit(language, axisFormat(format)),
    };
  }
  const figure = (amount: number | null, stood: Stood | null) =>
    amount === null ? "" : figureOf(amount, stood, limits, format, language, words);
  return {
    say: { ...words, ...writesOf(format, language) },
    figures: { value: figure(value, valueStands), other: figure(other, otherStands) },
  };
}

const isCountingAt = ({ item }: Row, of: "value" | "other") =>
  of === "value" && item.counting === true;

/** How a figure is judged; null for one that is not final, or that nothing judges. */
const judgedOf = (row: Row, of: "value" | "other"): Stood | null =>
  isCountingAt(row, of) ? null : row[`${of}Stands`];

/** What stands under a figure: its verdict where it is not good, or that it still counts. */
function noteOf(
  row: Row,
  of: "value" | "other",
  words: WithinLimitsWords,
  sided: boolean,
): string | null {
  if (isCountingAt(row, of)) return words.counting;
  const judged = judgedOf(row, of);
  return judged && judged.verdict !== "good" ? verdictWord(words, judged, sided) : null;
}

/** „mittel“, or where a list has ranges the end a value left: „etwas zu hoch“, „viel zu hoch“. */
function verdictWord(
  words: WithinLimitsWords,
  { verdict, side, beyond }: Standing,
  sided: boolean,
) {
  if (!sided || !side) return words[verdict];
  if (verdict === "fair") return `${words.slightly} ${words[side]}`;
  return beyond ? `${words.far} ${words[side]}` : words[side];
}

/**
 * Whether each of a handful of values is good enough, and whether two sources agree on it: what a
 * delivery service expected and what it reached, blood values from two labs, planned and measured
 * temperatures. Their units have nothing in common, so they are compared by the one thing they
 * share: good is one band through every row, and what stands beside it is not good.
 *
 * The disc is the value that counts, the ring the source it is held against, the disc inside the
 * ring the same figure from both. Only what has left good takes a colour, always with a symbol and
 * a word. Narrow, each row keeps its own piece of the band and says its limits in a sentence.
 *
 * A scale is true within good and within each stretch past it, not from one row to the next. For
 * one goal per row on a scale of its own use a `Bullet`, for how many of many are good a
 * `SegmentedBar`. Name the list with an `aria-label`.
 */
export function WithinLimits({
  data,
  sources,
  format,
  locale,
  masked: maskedProp,
  words: wordsProp,
  variant = "default",
  className,
  "aria-label": label,
  "aria-labelledby": labelledBy,
  ...props
}: WithinLimitsProps) {
  const { tag, messages } = useLocale();
  const masked = useMasked(maskedProp);
  const words: WithinLimitsWords = {
    ...messages.withinLimits,
    missing: messages.charts.countUnknown,
    ...wordsProp,
  };
  const language = locale ?? tag;
  const rows = data
    .map((item) => rowOf(item, sources !== undefined))
    .map((row) => ({
      ...row,
      ...writtenOf(row, row.item.format ?? format, words, language, masked),
    }));
  const columns = columnsOf(rows.map(({ limits }) => limits));
  const isCompact = variant === "compact";
  const space = SPACE[variant];

  /** What stands in the column of a source, which its head has to go with. */
  const columnOf = (head: string, of: "value" | "other"): SourceColumn => {
    const known = rows.filter((row) => row[of] !== null);
    return {
      head,
      figures: known.map(({ figures, unit }) =>
        masked
          ? `${unit?.before ?? ""}${"0".repeat(MASK_LENGTH)}${unit?.after ?? ""}`
          : figures[of],
      ),
      verdicts: known.flatMap((row) => noteOf(row, of, words, columns.sided) ?? []),
      missing: rows.flatMap((row) => (row[of] === null ? (row.item.missing ?? words.missing) : [])),
    };
  };
  const [otherRoom, valueRoom] = sources
    ? headWidths([columnOf(sources[0], "other"), columnOf(sources[1], "value")])
    : [];
  const names = leastNames(
    data.map(({ name, unit }) => (unit ? `${name}, ${unit}` : name)),
    isCompact
      ? rows.flatMap(({ limits, say }) => (limits ? goodUnderName(limits, say) : words.noLimits))
      : [],
  );

  return (
    <div data-slot="within-limits" className={cn("@container min-w-0", className)} {...props}>
      <ul
        aria-label={label}
        aria-labelledby={labelledBy}
        // In rem, as the words it has to hold are.
        style={{ "--plot": `${columns.least / 16}rem` } as CSSProperties}
        className={cn(
          "grid gap-x-3 @[40rem]:gap-x-5",
          // How wide a word in the place of a figure gets before it breaks.
          "[--missing:4.5rem] @[37rem]:[--missing:6.5rem] @[48rem]:[--missing:100cqi]",
          space.list,
          sources
            ? "grid-cols-[minmax(0,1fr)_auto_auto] @[40rem]:grid-cols-[fit-content(13rem)_minmax(var(--plot),1fr)_minmax(5rem,auto)_minmax(5rem,auto)]"
            : "grid-cols-[minmax(0,1fr)_auto] @[40rem]:grid-cols-[fit-content(13rem)_minmax(var(--plot),1fr)_minmax(5rem,auto)]",
        )}
      >
        <li
          aria-hidden
          data-slot="within-limits-head"
          style={{ "--names": names } as CSSProperties}
          className={cn(
            "col-span-full grid grid-cols-subgrid items-end pb-1.5",
            // What the names of the rows, the gaps and the plot leave for the two columns.
            "[--column:0rem] [--heads:calc(100cqi-var(--names)-1.5rem)] @[40rem]:[--column:5rem] @[40rem]:[--heads:calc(100cqi-var(--names)-var(--plot)-3.75rem)]",
            !sources && "hidden @[40rem]:grid",
          )}
        >
          <span className="hidden @[40rem]:col-start-2 @[40rem]:block">
            <Heads columns={columns} words={words} />
          </span>
          {sources && (
            <>
              <SourceHead
                mark={<Ring />}
                markWidth={14}
                name={sources[0]}
                style={otherRoom}
                className="col-start-2 @[40rem]:col-start-3"
              />
              <SourceHead
                mark={<Disc className="text-fg" />}
                markWidth={8}
                name={sources[1]}
                style={valueRoom}
              />
            </>
          )}
        </li>
        {rows.map((row, index) => {
          const { item, limits, say } = row;
          const isLinked = item.href !== undefined || item.render !== undefined;
          // Heard after the name. Hidden limits are not said: a verdict and a mark still are.
          const limitsHeard = !limits
            ? `, ${words.noLimits}`
            : masked
              ? ""
              : `, ${limitsSentence(limits, columns.sided, say)}`;
          const amount = { row, words, sided: columns.sided, isMasked: masked, space };
          return (
            <li
              key={item.key ?? item.name}
              data-slot="within-limits-item"
              className={cn(
                "group/row relative isolate col-span-full grid grid-cols-subgrid items-start last:pb-0 @[40rem]:gap-y-0 @[40rem]:py-0",
                space.row,
                index > 0 && "border-t border-hairline",
                // Narrow, a list without `sources` has nothing over its first row.
                index === 0 && !sources && "pt-0",
                // The next row's piece of the band would lie over the edge of this one's outline.
                isLinked && "focus-within:z-10",
              )}
            >
              {isLinked && (
                // Over the band and under everything that is read.
                <span
                  aria-hidden
                  className="absolute -inset-x-2 inset-y-0 -z-10 rounded-md transition-colors spring-snap group-hover/row:bg-hover"
                />
              )}
              <span
                data-slot="within-limits-name"
                className={cn("min-w-0 text-pretty wrap-anywhere text-fg-body", space.cell)}
              >
                {isLinked
                  ? renderAs("a", item.render, {
                      href: item.href,
                      // The whole row is pressed, its marks too; its name is what the link is called.
                      className:
                        "outline-none after:absolute after:-inset-x-2 after:inset-y-0 after:z-10 after:rounded-md focus-visible:after:outline-2 focus-visible:after:outline-accent",
                      children: item.name,
                    })
                  : item.name}
                {item.unit && (
                  <span className="text-fg-muted">
                    {", "}
                    <span className="whitespace-nowrap">{item.unit}</span>
                  </span>
                )}
                <span className="sr-only">{`${limitsHeard}. `}</span>
                {isCompact && (
                  // Beside the verdict, where the figures leave it free.
                  <span
                    aria-hidden
                    className="block text-xs leading-4 wrap-break-word text-fg-muted @[40rem]:hidden"
                  >
                    {limits ? <WhereGood limits={limits} say={say} /> : words.noLimits}
                  </span>
                )}
              </span>
              <span
                aria-hidden
                data-slot="within-limits-plot"
                className={cn(
                  "relative order-last col-span-full block @[40rem]:order-none @[40rem]:col-span-1 @[40rem]:self-stretch",
                  space.cell,
                  space.plot,
                  // It says so under its name then, and there is nothing to draw.
                  isCompact && !limits && "hidden @[40rem]:block",
                )}
              >
                {limits ? (
                  <>
                    <Band
                      columns={columns}
                      // The pieces of neighbouring rows are one band: it ends with the list, and
                      // at a row that has no limits.
                      isFirst={!rows[index - 1]?.limits}
                      isLast={!rows[index + 1]?.limits}
                      className={space.band}
                    />
                    <Marks row={row} limits={limits} columns={columns} className={space.marks} />
                    <Captions limits={limits} columns={columns} say={say} isMasked={masked} />
                    {!isCompact && (
                      <Phrases limits={limits} columns={columns} say={say} isMasked={masked} />
                    )}
                  </>
                ) : (
                  // Where the band would be, on the line of the figures.
                  <span
                    className={cn(
                      "block text-xs leading-[inherit] text-fg-muted",
                      columns.sided ? "text-center" : "@[40rem]:pl-1.5",
                    )}
                    style={{
                      marginLeft: percent(columns.goodFrom),
                      width: percent(columns.goodTo - columns.goodFrom),
                    }}
                  >
                    {words.noLimits}
                  </span>
                )}
              </span>
              {sources && (
                <span className={cn("text-right", space.cell)}>
                  <span className="sr-only">{`${sources[0]}: `}</span>
                  <Amount {...amount} of="other" />
                </span>
              )}
              <span className={cn("text-right", space.cell)}>
                {sources && <span className="sr-only">{`; ${sources[1]}: `}</span>}
                <Amount {...amount} of="value" />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** How close a list stands: every class its two variants differ in. */
const SPACE = {
  default: {
    list: "text-control leading-6",
    row: "gap-y-1.5 py-2.5",
    cell: "@[40rem]:py-2",
    plot: "pt-0.5 @[40rem]:pt-2",
    band: "bottom-4.5",
    marks: "h-5 @[40rem]:h-6",
    missing: "py-0.5 leading-5",
  },
  compact: {
    list: "text-sm leading-5",
    row: "gap-y-0.5 py-1.5",
    cell: "@[40rem]:py-1",
    plot: "",
    band: "bottom-0",
    marks: "h-3.5 @[40rem]:h-5",
    // As high as a figure and its verdict, on two lines.
    missing: "leading-4.5",
  },
};
type Space = (typeof SPACE)["default"];

/**
 * The name of a source over its figures. A long one gives way to the names of the rows, which are
 * what the list is about: it breaks, on as few lines as its room lets it.
 */
function SourceHead({
  mark,
  markWidth,
  name,
  style,
  className,
}: {
  mark: ReactNode;
  markWidth: number;
  name: string;
  /** How wide it may be (`headWidths`), in the letters of the list. */
  style: CSSProperties | undefined;
  className?: string;
}) {
  const before = markWidth + 6;
  return (
    <span className={cn("ml-auto w-fit", className)} style={style}>
      <span
        // Beside the verdicts its last line stands on theirs, which are 20px high.
        className="block text-right text-xs text-balance wrap-break-word text-fg-muted @[40rem]:pb-[calc((1.25rem-1lh)/2)]"
      >
        {name.split(" ").map((word, index) => (
          <Fragment key={index}>
            {index > 0 && " "}
            <span
              // Inside a word only where it is long, or the list too narrow for it.
              className={word.length > LONG_WORD ? "hyphens-auto" : "@max-[19rem]:hyphens-auto"}
              style={index === 0 ? { paddingLeft: before } : undefined}
            >
              {index === 0 && (
                // Out of the line, or the line could break after it.
                <span
                  className="absolute inline-flex h-lh items-center"
                  style={{ marginLeft: -before }}
                >
                  {mark}
                </span>
              )}
              {word}
            </span>
          </Fragment>
        ))}
      </span>
    </span>
  );
}

/** From more letters on a word of a head may be wider than the least a head has. */
const LONG_WORD = 12;

/** The verdicts over their columns, each at the line what stands under it begins at. */
function Heads({ columns, words }: { columns: Columns; words: WithinLimitsWords }) {
  const { sided, hasFair, poorTo, goodFrom, goodTo, fairTo } = columns;
  const good = (
    <span
      className={cn("absolute top-0 text-fg", sided && "text-center")}
      style={
        sided ? { left: percent(goodFrom), width: percent(goodTo - goodFrom) } : { left: INSET }
      }
    >
      {words.good}
    </span>
  );
  return (
    <span className="relative block h-5 text-xs leading-5 whitespace-nowrap text-fg-muted">
      {sided && (
        <At share={poorTo} isBefore>
          {words.under}
        </At>
      )}
      {sided && hasFair && (
        <At share={goodFrom} isBefore>
          {words.slightly}
        </At>
      )}
      {good}
      {hasFair && <At share={goodTo}>{sided ? words.slightly : words.fair}</At>}
      <At share={fairTo}>{sided ? words.over : words.poor}</At>
    </span>
  );
}

/** Words that begin 6px after a line of the plot, or end as far before it. */
const At = ({
  share,
  isBefore = false,
  className,
  children,
}: {
  share: number;
  isBefore?: boolean;
  className?: string;
  children: ReactNode;
}) => (
  <span
    className={cn("absolute top-0", className)}
    style={
      isBefore
        ? { right: `calc(${percent(1 - share)} + ${INSET}px)` }
        : { left: `calc(${percent(share)} + ${INSET}px)` }
    }
  >
    {children}
  </span>
);

/**
 * The row's piece of the band of good: a wash as thin as the bed of a `FunnelRiver`, opaque over the
 * surface it lies on, so the pieces are one ground. In forced colours, which drop it, it is an edge.
 */
function Band({
  columns: { goodFrom, goodTo },
  isFirst,
  isLast,
  className,
}: {
  columns: Columns;
  isFirst: boolean;
  isLast: boolean;
  className: string;
}) {
  return (
    <span
      data-slot="within-limits-band"
      className={cn(
        "absolute top-0 -z-20 rounded-sm bg-[color-mix(in_oklab,var(--lf-text)_7%,var(--surface-below))] @[40rem]:bottom-0 @[40rem]:rounded-none",
        "border-[GrayText] forced-colors:border @[40rem]:forced-colors:border-y-0",
        isFirst
          ? "@[40rem]:rounded-t-sm @[40rem]:forced-colors:border-t"
          : // Over the hairline between two rows.
            "@[40rem]:-top-px",
        isLast && "@[40rem]:rounded-b-sm @[40rem]:forced-colors:border-b",
        className,
      )}
      style={{ left: percent(goodFrom), width: percent(goodTo - goodFrom) }}
    />
  );
}

/** Both values of a row, the way between them, and an arrow where one lies past the drawing. */
function Marks({
  row: { item, valueStands, otherStands },
  limits,
  columns,
  className,
}: {
  row: Row;
  limits: Limits;
  columns: Columns;
  className: string;
}) {
  const { ring, disc, isJoined } = pairOf(otherStands, valueStands, limits, columns);
  const past = [valueStands, otherStands].flatMap((one) => (one?.beyond ? [one] : []));
  return (
    <span className={cn("relative block", className)}>
      {ring && disc && isJoined && (
        <Between ring={ring} disc={disc} open={item.counting === true} />
      )}
      {ring && otherStands && (
        <Mark
          at={ring}
          className={
            otherStands.verdict === "good" ? "text-fg-muted" : verdictInk[otherStands.verdict]
          }
        >
          <Ring />
        </Mark>
      )}
      {disc && valueStands && (
        <Mark at={disc} className={item.counting ? "text-fg" : verdictInk[valueStands.verdict]}>
          {item.counting ? <OpenDisc /> : <Disc />}
        </Mark>
      )}
      {past.some((one) => isLeftOf(one, columns)) && <PastArrow isLeft />}
      {past.some((one) => !isLeftOf(one, columns)) && <PastArrow isLeft={false} />}
    </span>
  );
}

type LimitWordsProps = { limits: Limits; columns: Columns; say: Say; isMasked: boolean };

/** Wide, the bound each column begins at, under the marks and never on the band. */
function Captions({ limits, columns, say, isMasked }: LimitWordsProps) {
  return (
    <span className="relative hidden h-4 text-xs leading-4 whitespace-nowrap text-fg-muted @[40rem]:block">
      {captionsOf(limits, columns, say).map(({ share, isBefore, hasTick, verdict, words }) => (
        <Fragment key={share}>
          {hasTick && <Tick share={share} className="-top-1.5 bottom-0" />}
          <At share={share} isBefore={isBefore}>
            {verdict && `${verdict} `}
            {words === null ? say.noLimit : isMasked ? <MaskedValue count={3} /> : words}
          </At>
        </Fragment>
      ))}
    </span>
  );
}

/** Where fair turns to poor: a tick at its words, under the marks and never across their line. */
const Tick = ({ share, className }: { share: number; className: string }) => (
  <span
    data-slot="within-limits-tick"
    className={cn("absolute border-l border-line forced-colors:border-[GrayText]", className)}
    style={{ left: percent(share) }}
  />
);

/** Under a name, where good is. Hidden, its amounts are glyphs: „gut“ alone would be a verdict. */
const WhereGood = ({ limits, say }: Pick<LimitWordsProps, "limits" | "say">) =>
  goodUnderName(limits, say)
    .split(HIDDEN)
    .map((words, index) => (
      <Fragment key={index}>
        {index > 0 && <MaskedValue count={3} />}
        {words}
      </Fragment>
    ));

/** A row's words for a step are shown from it on, up to the step the next ones are for. */
const FROM: Record<(typeof STEPS)[number], string> = {
  240: "block",
  260: "hidden @[16.25rem]:block",
  280: "hidden @[17.5rem]:block",
  300: "hidden @[18.75rem]:block",
  318: "hidden @[19.875rem]:block",
  330: "hidden @[20.625rem]:block",
  342: "hidden @[21.375rem]:block",
  354: "hidden @[22.125rem]:block",
  372: "hidden @[23.25rem]:block",
};
const UP_TO: Record<(typeof STEPS)[number], string> = {
  240: "",
  260: "@[16.25rem]:hidden",
  280: "@[17.5rem]:hidden",
  300: "@[18.75rem]:hidden",
  318: "@[19.875rem]:hidden",
  330: "@[20.625rem]:hidden",
  342: "@[21.375rem]:hidden",
  354: "@[22.125rem]:hidden",
  372: "@[23.25rem]:hidden",
};

/**
 * Narrow, each row says its own limits: a head would be far from the last of them. Which words have
 * room is known for each step of width, so the server draws all that differ and CSS shows one.
 */
function Phrases(props: LimitWordsProps) {
  const { limits, columns, say } = props;
  const said = STEPS.map((step) => ({ step, phrases: narrowPhrases(limits, columns, say, step) }));
  const wordings = said.filter(
    ({ phrases }, index) =>
      index === 0 || JSON.stringify(phrases) !== JSON.stringify(said[index - 1]!.phrases),
  );
  return wordings.map(({ step, phrases }, index) => {
    const next = wordings[index + 1];
    return (
      <Phrase
        key={step}
        {...props}
        phrases={phrases}
        className={cn(FROM[step], next && UP_TO[next.step])}
      />
    );
  });
}

function Phrase({
  phrases: { good, poor, beside, outer },
  columns: { sided, fairTo },
  say,
  isMasked,
  className,
}: LimitWordsProps & { phrases: NarrowPhrases; className: string }) {
  const where = isMasked ? say.good : good.words;
  const tick = "-top-2.5 h-2.5";
  return (
    <span
      className={cn(
        "relative mt-1 h-4 text-xs leading-4 whitespace-nowrap text-fg-muted @[40rem]:hidden",
        className,
      )}
    >
      {good.align === "middle" ? (
        <Under share={good.share}>{where}</Under>
      ) : (
        <Along share={good.share} isBefore={good.align === "end"}>
          {where}
        </Along>
      )}
      {beside && (
        <At
          share={beside.share}
          isBefore={beside.isBefore}
          // Beside „keine Grenze“ there is no room under 280px; „gut bis 6“ ends right at the line.
          className={sided ? "hidden @[17.5rem]:block" : "pl-1.5"}
        >
          {isMasked && !sided ? say.poor : beside.words}
        </At>
      )}
      {poor && (
        <>
          <Tick share={fairTo} className={tick} />
          <Along share={fairTo}>{isMasked ? say.poor : poor}</Along>
        </>
      )}
      {/* Hidden, the bounds at the ticks say nothing, and a tick alone is taken for something else. */}
      {!isMasked &&
        outer.map(({ share, verdict, words, from }) => (
          <span key={share} className={FROM[from]}>
            <Tick share={share} className={tick} />
            <Under share={share}>
              {verdict && <span className="hidden @[18.75rem]:inline">{`${verdict} `}</span>}
              {words}
            </Under>
          </span>
        ))}
    </span>
  );
}

/** Words that begin or end at a line; at the end of the plot they give way and stay inside it. */
const Along = ({
  share,
  isBefore = false,
  children,
}: {
  share: number;
  isBefore?: boolean;
  children: ReactNode;
}) => (
  <span className={cn("absolute inset-x-0 flex", isBefore && "flex-row-reverse")}>
    <span className="shrink" style={{ flexBasis: percent(isBefore ? 1 - share : share) }} />
    <span className="shrink-0">{children}</span>
  </span>
);

/** Words centred under a place. */
const Under = ({ share, children }: { share: number; children: ReactNode }) => (
  <span className="absolute -translate-x-1/2" style={{ left: percent(share) }}>
    {children}
  </span>
);

/** Only heard. With its margin of -1px it would reach past the end of a line, and the list scroll. */
const heard = "sr-only m-0";

/** A figure, and under it what there is to say about it: its verdict where it is not good. */
function Amount({
  row,
  of,
  words,
  sided,
  isMasked,
  space,
}: {
  row: Row & Written;
  of: "value" | "other";
  words: WithinLimitsWords;
  sided: boolean;
  isMasked: boolean;
  space: Space;
}) {
  const { messages } = useLocale();
  const { item, figures, unit } = row;
  if (row[of] === null) {
    return (
      <span
        className={cn(
          "ml-auto block w-fit max-w-(--missing) min-w-min text-sm text-fg-muted italic",
          space.missing,
        )}
      >
        {item.missing ?? words.missing}
      </span>
    );
  }
  const isCounting = isCountingAt(row, of);
  const judged = judgedOf(row, of);
  const note = noteOf(row, of, words, sided);
  return (
    <span className="flex flex-col items-end">
      <span
        className={cn(
          "whitespace-nowrap tabular-nums",
          of === "value" ? "text-fg" : "text-fg-body",
        )}
      >
        {isMasked ? (
          <>
            <span className={heard}>{messages.masked.hidden}</span>
            <MaskedValue unit={unit} />
          </>
        ) : (
          figures[of]
        )}
      </span>
      {(isCounting || judged) && <span className={heard}>, </span>}
      {isCounting && (
        <Said className="text-fg-muted">
          <OpenDisc />
          {note}
        </Said>
      )}
      {judged?.verdict === "good" && <span className={heard}>{words.good}</span>}
      {judged && judged.verdict !== "good" && (
        <Said className={verdictInk[judged.verdict]}>
          <Icon
            icon={statusIcons[judged.verdict === "fair" ? "warning" : "danger"]}
            size={12}
            className={forcedInk}
          />
          {note}
        </Said>
      )}
    </span>
  );
}

/** What stands under a figure: a small mark and a word. */
const Said = ({ className, children }: { className: string; children: ReactNode }) => (
  <span
    className={cn("inline-flex items-center gap-1 text-xs leading-4 whitespace-nowrap", className)}
  >
    {children}
  </span>
);
