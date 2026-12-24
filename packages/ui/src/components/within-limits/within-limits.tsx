"use client";

import type { useRender } from "@base-ui/react/use-render";
import { type ComponentProps, type CSSProperties, Fragment, type ReactNode } from "react";

import { Icon } from "@/components/icon/icon";
import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { compact } from "@/internal/chart/format";
import { known } from "@/internal/chart/scale";
import { forcedInk } from "@/internal/forced-colors";
import { renderAs } from "@/internal/render-as";
import { statusIcons } from "@/internal/status-icon";
import { cn } from "@/lib/cn";
import { numberFormatter } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { captionsOf, INSET, limitsSentence, narrowPhrases, type Say } from "./captions";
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

export type { WithinLimitsArea };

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
  /** How this row's amounts are written, as `Intl.NumberFormat` options; else the list's. */
  format?: Intl.NumberFormatOptions;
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
   * that counts, `["Geplant", "Gemessen"]`. Left out, there is one figure per row and no head for it.
   */
  sources?: readonly [other: string, value: string];
  /** How amounts are written, as `Intl.NumberFormat` options. */
  format?: Intl.NumberFormatOptions;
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
  const rows = data.map((item) => rowOf(item, sources !== undefined));
  const columns = columnsOf(rows.map(({ limits }) => limits));
  const language = locale ?? tag;
  const cell = "text-right @[40rem]:py-2";

  return (
    <div data-slot="within-limits" className={cn("@container min-w-0", className)} {...props}>
      <ul
        aria-label={label}
        aria-labelledby={labelledBy}
        // In rem, as the words it has to hold are.
        style={{ "--plot": `${columns.least / 16}rem` } as CSSProperties}
        className={cn(
          "grid gap-x-3 text-control leading-6 @[40rem]:gap-x-5",
          sources
            ? "grid-cols-[minmax(0,1fr)_auto_auto] @[40rem]:grid-cols-[fit-content(13rem)_minmax(var(--plot),1fr)_minmax(5rem,auto)_minmax(5rem,auto)]"
            : "grid-cols-[minmax(0,1fr)_auto] @[40rem]:grid-cols-[fit-content(13rem)_minmax(var(--plot),1fr)_minmax(5rem,auto)]",
        )}
      >
        <li
          aria-hidden
          data-slot="within-limits-head"
          className={cn(
            "col-span-full grid grid-cols-subgrid items-center pb-1.5",
            !sources && "hidden @[40rem]:grid",
          )}
        >
          <span className="hidden @[40rem]:col-start-2 @[40rem]:block">
            <Heads columns={columns} words={words} />
          </span>
          {sources && (
            <>
              <SourceHead className="col-start-2 @[40rem]:col-start-3">
                <Ring />
                {sources[0]}
              </SourceHead>
              <SourceHead>
                <Disc className="text-fg" />
                {sources[1]}
              </SourceHead>
            </>
          )}
        </li>
        {rows.map((row, index) => {
          const { item, limits } = row;
          const options = item.format ?? format;
          const say = sayOf(words, language, options);
          const isLinked = item.href !== undefined || item.render !== undefined;
          // Heard after the name. Hidden limits are not said: a verdict and a mark still are.
          const limitsHeard = !limits
            ? `, ${words.noLimits}`
            : masked
              ? ""
              : `, ${limitsSentence(limits, columns.sided, say)}`;
          const amount = { row, words, sided: columns.sided, options, language, isMasked: masked };
          return (
            <li
              key={item.key ?? item.name}
              data-slot="within-limits-item"
              className={cn(
                "group/row relative isolate col-span-full grid grid-cols-subgrid items-start gap-y-1.5 py-2.5 last:pb-0 @[40rem]:gap-y-0 @[40rem]:py-0",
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
                className="min-w-0 text-pretty wrap-anywhere text-fg-body @[40rem]:py-2"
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
              </span>
              <span
                aria-hidden
                data-slot="within-limits-plot"
                className="relative order-last col-span-full block pt-0.5 @[40rem]:order-none @[40rem]:col-span-1 @[40rem]:self-stretch @[40rem]:py-2"
              >
                {limits ? (
                  <>
                    <Band
                      columns={columns}
                      // The pieces of neighbouring rows are one band: it ends with the list, and
                      // at a row that has no limits.
                      isFirst={!rows[index - 1]?.limits}
                      isLast={!rows[index + 1]?.limits}
                    />
                    <Marks row={row} limits={limits} columns={columns} />
                    <Captions limits={limits} columns={columns} say={say} isMasked={masked} />
                    <Phrases limits={limits} columns={columns} say={say} isMasked={masked} />
                  </>
                ) : (
                  // Where the band would be, on the line of the figures.
                  <span
                    className={cn(
                      "block text-xs leading-6 text-fg-muted",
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
                <span className={cell}>
                  <span className="sr-only">{`${sources[0]}: `}</span>
                  <Amount {...amount} of="other" />
                </span>
              )}
              <span className={cell}>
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

/** The most decimals a limit is written with: past them is only what adding floats leaves. */
const MOST = 12;

/** The words of the limits, and how this row writes them: as its figures, but never rounded. */
function sayOf(
  words: WithinLimitsWords,
  language: string,
  options: Intl.NumberFormatOptions | undefined,
): Say {
  const least = numberFormatter(language, options).resolvedOptions().minimumFractionDigits ?? 0;
  const exact: Intl.NumberFormatOptions = {
    ...options,
    minimumFractionDigits: least,
    maximumFractionDigits: Math.max(MOST, least),
    // What else would round it.
    minimumSignificantDigits: undefined,
    maximumSignificantDigits: undefined,
    roundingIncrement: undefined,
  };
  const format = numberFormatter(language, exact);
  const bare = (amount: number, how: Intl.NumberFormat) =>
    how
      .formatToParts(amount)
      .filter(({ type }) => type !== "unit" && type !== "currency" && type !== "percentSign")
      .map(({ value }) => value)
      .join("")
      .trim();
  return {
    ...words,
    full: (amount) => format.format(amount),
    bare: (amount) => bare(amount, format),
    short: (amount) => bare(amount, numberFormatter(language, compact(options ?? {}, MOST, 0))),
  };
}

const SourceHead = ({ className, children }: { className?: string; children: ReactNode }) => (
  <span
    className={cn(
      "flex items-center justify-end gap-1.5 text-xs whitespace-nowrap text-fg-muted",
      className,
    )}
  >
    {children}
  </span>
);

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
}: {
  columns: Columns;
  isFirst: boolean;
  isLast: boolean;
}) {
  return (
    <span
      data-slot="within-limits-band"
      className={cn(
        "absolute top-0 bottom-4.5 -z-20 rounded-sm bg-[color-mix(in_oklab,var(--lf-text)_7%,var(--surface-below))] @[40rem]:bottom-0 @[40rem]:rounded-none",
        "border-[GrayText] forced-colors:border @[40rem]:forced-colors:border-y-0",
        isFirst
          ? "@[40rem]:rounded-t-sm @[40rem]:forced-colors:border-t"
          : // Over the hairline between two rows.
            "@[40rem]:-top-px",
        isLast && "@[40rem]:rounded-b-sm @[40rem]:forced-colors:border-b",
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
}: {
  row: Row;
  limits: Limits;
  columns: Columns;
}) {
  const { ring, disc, isJoined } = pairOf(otherStands, valueStands, limits, columns);
  const past = [valueStands, otherStands].flatMap((one) => (one?.beyond ? [one] : []));
  return (
    <span className="relative block h-5 @[40rem]:h-6">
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
    className={cn("absolute border-l border-line forced-colors:border-[GrayText]", className)}
    style={{ left: percent(share) }}
  />
);

/** Narrow, each row says its own limits: a head would be far from the last of them. */
function Phrases({ limits, columns, say, isMasked }: LimitWordsProps) {
  const { sided, fairTo } = columns;
  const { good, poor, beside, outer } = narrowPhrases(limits, columns, say);
  const where = isMasked ? say.good : good.words;
  const tick = "-top-2.5 h-2.5";
  return (
    <span className="relative mt-1 block h-4 text-xs leading-4 whitespace-nowrap text-fg-muted @[40rem]:hidden">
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
        outer.map(({ share, verdict, words }) => (
          <Fragment key={share}>
            <Tick share={share} className={tick} />
            <Under share={share}>
              {verdict && <span className="hidden @[18.75rem]:inline">{`${verdict} `}</span>}
              {words}
            </Under>
          </Fragment>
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
  row: { item, value, other, valueStands, otherStands },
  of,
  words,
  sided,
  options,
  language,
  isMasked,
}: {
  row: Row;
  of: "value" | "other";
  words: WithinLimitsWords;
  sided: boolean;
  options: Intl.NumberFormatOptions | undefined;
  language: string;
  isMasked: boolean;
}) {
  const { messages } = useLocale();
  const amount = of === "value" ? value : other;
  if (amount === null) {
    return (
      <span className="ml-auto block w-fit max-w-18 min-w-min py-0.5 text-sm leading-5 text-fg-muted italic @[37rem]:max-w-26 @[48rem]:max-w-none">
        {item.missing ?? words.missing}
      </span>
    );
  }
  const standing = of === "value" ? valueStands : otherStands;
  const isCounting = of === "value" && item.counting === true;
  const judged = isCounting ? null : standing;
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
            <MaskedValue unit={maskUnit(language, options)} />
          </>
        ) : (
          numberFormatter(language, options).format(amount)
        )}
      </span>
      {(isCounting || judged) && <span className={heard}>, </span>}
      {isCounting && (
        <Said className="text-fg-muted">
          <OpenDisc />
          {words.counting}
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
          {verdictWord(words, judged, sided)}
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
