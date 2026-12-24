import type { ComponentProps, CSSProperties, ReactNode } from "react";

import { forcedBox, forcedStroke } from "@/internal/chart/forced-colors";
import { cn } from "@/lib/cn";
import { LocalizedNumber } from "@/locale/localized";

import {
  breakShape,
  cssOf,
  decimalsOf,
  type Length,
  type Mark,
  minus,
  NEARLY,
  plus,
  type RankLayout,
  rankLayout,
  type RankPlace,
  type RankReach,
  type RankSize,
  rankSizes,
  scaleNumber,
  type Standing,
  standingOf,
} from "./rank-layout";
import { RankFigure, RankLabel, RankReachWords } from "./rank-words";

export type RankProps = Omit<ComponentProps<"div">, "children"> & {
  /**
   * Where one stands, 1 the first. A mean place may lie between two (6.4). `"beyond"` where one is
   * only known to stand past the end of the list, `null` (or a 0) where nobody knows: the word for it
   * then stands alone, in muted italics, and nothing is drawn, with `value={false}` too.
   */
  place: RankPlace;
  /**
   * How many places there are, or how many are looked at (the ten on the first page). A `place`
   * past it is drawn behind a break in the list, since it is not the next one but further on.
   */
  of: number;
  /**
   * How far up one could get: a place, or the `[best, last]` of a stretch that is realistic. What
   * does not lie above `place` is left out, so nothing is promised that is reached already.
   */
  reach?: RankReach | null;
  /**
   * `md` (the default) in a card whose title leads, with the word by the number („Platz 6,4“); `lg`
   * where the place is what the card is about, with a figure as large as a page's title and the
   * places numbered; `sm` in a table row or a line of a list, its drawing always 125px across.
   */
  size?: RankSize;
  /** Who or what stands there, over the drawing. Not at `sm`: the row has a column for it. */
  name?: ReactNode;
  /** One quiet line under the name: what this place brings, or what it rests on. Not at `sm`. */
  detail?: ReactNode;
  /**
   * What is said of the reach in place of „Platz 3 erreichbar“, where another word is true: „Bis
   * Platz 10 aufgenommen“. It names the place, since `md` writes no numbers under the list. At `sm`
   * only assistive tech hears it.
   */
  reachLabel?: ReactNode;
  /** One quiet line under that: what the better place would bring. Not at `sm`. */
  reachDetail?: ReactNode;
  /**
   * What is written as the place, in a word or two, where it is not the number: „geteilter 3.“,
   * „nicht gelistet“. Assistive tech hears it too, unless `label` says more. `false` where the page
   * writes it already (a `Stat`'s figure, „Platz 9 von 14“ beside it in a line, which it then hides
   * from assistive tech) or where its title has to stay the loudest. A place nobody knows is written
   * even so („Platz unbekannt“), since there is no drawing to say it: the page needs no word for it.
   */
  value?: ReactNode;
  /** How the place is written, as `Intl.NumberFormat` options; one decimal at most unless given. */
  format?: Intl.NumberFormatOptions;
  /**
   * `accent` is Indigo, for the one thing a view is about; `neutral` is the text colour, for a page
   * where Indigo already means something else.
   */
  tone?: "accent" | "neutral";
  /** What assistive tech hears in place of „Platz 6,4 von 10“. */
  label?: string;
};

/**
 * One's own place among the others, and how far up one could get: a result in a search, a club in
 * its league, an offer for a job, a name on a waiting list. The places lie side by side as a list is
 * read, the first at the start: a disc is where one stands, an open ring a place within reach, and
 * the arrow between them the way there.
 *
 * It takes one place out of a list the page does not show. Where the reader should see the others
 * too, use a `Table` or a `BarList`; for how a place changed over time a `TimeSeriesChart` with
 * `reversed`; for an amount against its goal a `Bullet`, since a better place is a smaller number and
 * a bar would make the last one the longest.
 *
 * In a table give every row the same `of`, and name the column for both („Platz, erreichbar“): a row
 * has no words of its own to say that the arrow is what could be, not what was. Where places have
 * more digits than the list (132,4 of ten), `[--rank-number:6ch]` on the table keeps the drawings in
 * one column.
 *
 * What is within reach is the page's judgement, so its words should say what it rests on
 * (`reachDetail`). Read, not operated: it is flat and stands still. Assistive tech hears „Platz 6,4
 * von 10“ and the words, never the marks. Plain markup and server-safe. `md` fills its place from
 * about 230px on, `lg` from 280px; in one that shrinks to its content (a popover) it needs a width.
 */
export function Rank({
  place,
  of,
  reach,
  size = "md",
  name,
  detail,
  reachLabel,
  reachDetail,
  value,
  format,
  tone = "accent",
  label,
  className,
  ...props
}: RankProps) {
  const decimals = decimalsOf(format);
  const standing = standingOf(place, of, reach, decimals);
  const isSmall = size === "sm";
  // Where nobody knows the place there is nothing to draw, and the word says it.
  const layout = rankLayout(standing, size);
  /** Whether the word stands in the drawing's stead, as the page writes the places itself. */
  const isInstead = !layout && value === false;
  const isNumber = typeof standing.place === "number";
  const written = (value !== false || isInstead) && (
    <span
      data-slot="rank-value"
      className={cn(
        layout && "whitespace-nowrap",
        // Digits of one width only where they stand under each other.
        isSmall && "tabular-nums",
        isNumber
          ? [
              "text-fg",
              !isSmall && "font-medium",
              size === "lg" && "text-2xl leading-10",
              size === "md" && "text-lg leading-6",
            ]
          : [
              "text-sm font-normal",
              // In a drawing's stead it makes its row no higher than the drawing did.
              isSmall ? isInstead && "leading-none" : "leading-6",
              // At `lg` our own words are no quieter than those about the reach.
              layout && size === "lg" ? "text-fg-body" : "text-fg-muted",
              !layout && "italic",
            ],
      )}
    >
      {isInstead ? (
        // Nothing beside it says that this is about a place.
        <RankLabel {...figureOf(standing)} />
      ) : (
        (value ?? <RankFigure {...figureOf(standing)} format={format} size={size} />)
      )}
    </span>
  );
  const reached = standing.reach && (reachLabel ?? <RankReachWords {...standing.reach} />);
  const spoken = label ?? (value || <RankLabel {...figureOf(standing)} format={format} />);
  const drawing = layout && <Drawing layout={layout} size={size} tone={tone} isKnown={isNumber} />;

  if (isSmall) {
    // So that what stands beside it makes a column: a number is as wide as the longest place of the
    // list with its decimals, or „> 10“, the word in a drawing's stead as wide as the drawing.
    const longest = String(standing.of).length + 1 + Math.max(1, decimals);
    const roomOfWord = isInstead
      ? rankSizes.sm.least
      : layout
        ? `var(--rank-number, ${longest}ch)`
        : undefined;
    return (
      <span
        data-slot="rank"
        data-size={size}
        className={cn(
          "relative inline-flex items-center gap-3",
          // On the line of the row's other words, by its number where it writes one. A `TableCell`
          // puts what stands in it in the middle, a px off that line.
          written ? "align-baseline!" : "align-middle",
          className,
        )}
        {...props}
      >
        <span className="sr-only">
          {spoken}
          {reached && <>, {reached}</>}
        </span>
        {written && (
          <span aria-hidden style={{ minWidth: roomOfWord }} className="text-control">
            {written}
          </span>
        )}
        {drawing}
      </span>
    );
  }

  return (
    <div
      data-slot="rank"
      data-size={size}
      className={cn("flex w-full min-w-0 flex-col", className)}
      {...props}
    >
      {name && (
        <div data-slot="rank-name" className="text-control font-medium text-balance text-fg">
          {name}
        </div>
      )}
      {detail && (
        <div data-slot="rank-detail" className="text-sm text-fg-muted">
          {detail}
        </div>
      )}
      <div className={cn("@container", (name || detail) && layout && "mt-2")}>
        <div className="relative [--rank-dir:1] rtl:[--rank-dir:-1]" style={layout?.properties}>
          <span className="sr-only">{spoken}</span>
          {written &&
            (layout ? (
              <div aria-hidden className={cn("relative", size === "lg" ? "h-10" : "h-6")}>
                <span
                  className="absolute start-0 bottom-0 w-max"
                  style={beginningAt(`${layout.own.css} - 50%`)}
                >
                  {written}
                </span>
              </div>
            ) : (
              <div aria-hidden>{written}</div>
            ))}
          {drawing}
          {layout && layout.numbers.length > 0 && (
            <div
              aria-hidden
              data-slot="rank-numbers"
              className="relative mt-1.5 h-4 leading-4 text-fg-muted tabular-nums"
            >
              {layout.numbers.map((one) => (
                <span
                  key={one.place}
                  className="absolute flex w-0 justify-center"
                  style={{
                    ...roomOf(one.room),
                    insetInlineStart: cssOf(one.at),
                    // In px as the places are, or larger text would run into the next one.
                    fontSize: across(scaleNumber.text, one.room),
                  }}
                >
                  <LocalizedNumber value={one.place} />
                </span>
              ))}
            </div>
          )}
          {layout?.words && (
            <div
              data-slot="rank-reach"
              className={cn(
                "w-max max-w-full text-sm leading-5",
                size === "lg" ? "mt-2 text-fg-body" : "mt-1.5 text-fg-muted",
              )}
              style={beginningAt(layout.words.css)}
            >
              <div>{reached}</div>
              {reachDetail && <div className="text-fg-muted">{reachDetail}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** What a client leaf needs of a standing, and no more travels to the browser. */
const figureOf = ({ reach: _, ...figure }: Standing) => figure;

/** Words that begin at `begin`, moved from there only as far as the drawing's two ends ask for. */
const beginningAt = (begin: string): CSSProperties => ({
  translate: `calc(var(--rank-dir) * max(0px, min(${begin}, 100cqw - 100%)))`,
});

/** The places as marks, and the way up between them. */
function Drawing({
  layout: { own, way, breaks, marks },
  size,
  tone,
  isKnown,
}: {
  layout: RankLayout;
  size: RankSize;
  tone: "accent" | "neutral";
  /** Whether the place itself is known, and not only that it lies past the end. */
  isKnown: boolean;
}) {
  const c = rankSizes[size];
  const isSmall = size === "sm";
  return (
    <span
      aria-hidden
      data-slot="rank-drawing"
      className={cn(
        // The marks are fills, which a printer leaves out unless told not to.
        "relative block shrink-0 [print-color-adjust:exact]",
        !isSmall && "mt-1",
        tone === "accent" ? "text-accent" : "text-fg",
      )}
      style={{ height: c.disc, width: isSmall ? c.least : undefined }}
    >
      {way && <Way {...way} size={size} hasHead />}
      {way?.tail && <Way {...way.tail} size={size} />}
      {breaks.map(({ at, isOnWay }) => (
        <Break key={String(isOnWay)} at={at} size={size} isLit={isOnWay} />
      ))}
      {marks.map((mark) =>
        mark.kind === "ring" ? (
          <Ring key={mark.place} mark={mark} line={c.line} />
        ) : (
          <Dot key={mark.place} mark={mark} />
        ),
      )}
      <span
        data-slot="rank-own"
        className={cn(
          "absolute top-0 rounded-full",
          isKnown ? cn("bg-current", forcedBox.text) : cn("bg-fg-muted", forcedBox.quiet),
        )}
        style={{ insetInlineStart: cssOf(plus(own, -c.disc / 2)), width: c.disc, height: c.disc }}
      />
    </span>
  );
}

/**
 * One px where something has room and none where it has not, for what is drawn at a width nobody
 * knows: times its size, a mark that would touch another one is gone at exactly that width
 * (`hasRoom`).
 */
const roomOf = (room: Length | undefined) =>
  room && { "--rank-room": `clamp(0px, (${room.css} + ${NEARLY}px) * 999, 1px)` };

/** `n` px, or none without `room`. */
const across = (n: number, room: Length | undefined) =>
  room ? `calc(var(--rank-room) * ${n})` : n;

/** Where a mark stands and how large it is there. */
const boxOf = ({ at, size, room }: Mark): CSSProperties => ({
  ...roomOf(room),
  insetInlineStart: cssOf(plus(at, -size / 2)),
  // Without a transform: a browser rounds where one begins, and half a pixel shows here.
  top: `calc(50% - ${size / 2}px)`,
  width: across(size, room),
  height: across(size, room),
});

/** One of the others. */
function Dot({ mark }: { mark: Mark }) {
  return (
    <span
      data-slot="rank-stop"
      className={cn("absolute rounded-full bg-series-muted", forcedBox.quiet)}
      style={boxOf(mark)}
    />
  );
}

/** A place within reach. Drawn, since the border of a box is rounded down to whole pixels. */
function Ring({ mark, line }: { mark: Mark; line: number }) {
  const middle = mark.size / 2;
  return (
    <svg
      data-slot="rank-ring"
      className={cn("absolute overflow-visible", forcedStroke.text)}
      style={boxOf(mark)}
      viewBox={`0 0 ${mark.size} ${mark.size}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={line}
    >
      <circle cx={middle} cy={middle} r={middle - line / 2} />
    </svg>
  );
}

/**
 * The way up: an arrow from our disc to the nearest place within reach, clear of both. Without its
 * head it is the piece behind a break.
 */
function Way({
  from,
  to,
  room,
  size,
  hasHead,
}: {
  from: Length;
  to: Length;
  room?: Length;
  size: RankSize;
  hasHead?: boolean;
}) {
  const { disc, line, head } = rankSizes[size];
  const tip = line / 2;
  // On whole device pixels, also where the disc is 9px high and the line 1.5px.
  const middle = Math.floor(disc - line) / 2 + tip;
  return (
    <svg
      data-slot={hasHead ? "rank-way" : "rank-tail"}
      className={cn("absolute top-0 overflow-visible rtl:-scale-x-100", forcedStroke.text)}
      style={{
        ...roomOf(room),
        insetInlineStart: cssOf(from),
        // The line ends half its thickness early, for its round end.
        width: cssOf(plus(minus(to, from), -tip)),
        height: across(disc, room),
        strokeWidth: across(line, room),
      }}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1={tip} y1={middle} x2="100%" y2={middle} />
      {hasHead && (
        <path
          d={`M${tip + head} ${middle - head}L${tip} ${middle}L${tip + head} ${middle + head}`}
        />
      )}
    </svg>
  );
}

/** The sign of a broken axis: what follows is not the next place but one further on. */
function Break({ at, size, isLit }: { at: Length; size: RankSize; isLit: boolean }) {
  const { line, broken } = rankSizes[size];
  const { feet, lean, width } = breakShape(size);
  return (
    <span
      data-slot="rank-break"
      className={cn(
        "absolute inset-y-0 flex w-0 items-center justify-center",
        !isLit && "text-fg-muted",
      )}
      style={{ insetInlineStart: cssOf(at) }}
    >
      <svg
        className={cn("shrink-0 overflow-visible", forcedStroke[isLit ? "text" : "quiet"])}
        width={width}
        height={broken.high}
        fill="none"
        stroke="currentColor"
        strokeWidth={line}
        strokeLinecap="round"
      >
        {feet.map((x) => (
          <path key={x} d={`M${x} ${broken.high - line / 2}L${x + lean} ${line / 2}`} />
        ))}
      </svg>
    </span>
  );
}
