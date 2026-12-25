"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import {
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  memo,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import type { MaskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { useTouchElsewhere } from "@/internal/chart/cell-reading";
import { forcedBetween, forcedBox, forcedRule } from "@/internal/chart/forced-colors";
import { Readout, type ReadoutRow } from "@/internal/chart/readout";
import { pct } from "@/internal/chart/row-axis";
import { usualPaint } from "@/internal/chart/usual";
import { clickWithKeys } from "@/internal/link-click";
import { renderAs } from "@/internal/render-as";
import { placeOf, threadInk, threadPath } from "@/internal/thread";
import { cn } from "@/lib/cn";

import { OutlierRows } from "./outlier-list";
import {
  foldOf,
  isJudged,
  isOutside,
  isQuiet,
  leads,
  MIN_ROWS,
  type Outside,
  type QuietSection,
} from "./outliers";
import {
  chanceBox,
  FoldKey,
  FoldPanel,
  HIDDEN,
  HiddenRate,
  keyPair,
  Name,
  OutlierFrame,
  PartBox,
  Rates,
  Said,
  Worth,
} from "./parts";
import { type OutlierPlotFrom, plotFromClasses } from "./plot-from";
import {
  GAP,
  isLoose,
  type LabelWords,
  markNear,
  type PlotDisc,
  type PlotDot,
  type PlotLayout,
  plotLayout,
  TIERS,
} from "./plot-layout";
import { fallOf, type NameThread, TIE } from "./plot-threads";
import { type OutlierFigures, type OutlierProps, useOutliers } from "./use-outliers";

export type OutlierPlotProps = OutlierProps & {
  /**
   * How high the plot is, in px. The names beside the discs need the room more than the marks do.
   * Where no part differs there is nothing to name, and it is two thirds as high.
   */
  height?: number;
  /**
   * From what width of its own on the plot is drawn (`OutlierPlotFrom`): narrower, the figure is an
   * `OutlierList`, with the rows that differ and the rest folded away as under the plot. Left out, the
   * plot is there at every width, and a narrow one has its list under it, which says the same names
   * again. `"@md"` (28rem) leaves a phone the list alone, `"@2xs"` (18rem) keeps the plot in a narrow
   * column, beside a list or an open pane; from `"@2xl"` (42rem) on the names in the
   * plot have room for their figures, so mostly there is no list under it. It is right in the server's
   * page, and only what is seen is read out or reached by Tab.
   */
  plotFrom?: OutlierPlotFrom;
};

/** How far from a mark a pointer still means it, in px: a finger covers what it presses. */
const REACH = { mouse: 8, touch: 22 };
/** How long a mark stays lit while the pointer crosses the ground to the next one (ms). */
const GRACE = 140;
/** Stands in a sentence for an amount that is drawn as glyphs. */
const PLACE = "\u0000";

/** What is read: a part, and by what. A row under the plot only lights the part's mark. */
type Lit = { key: string; by: "mouse" | "touch" | "keys" | "row"; entry: number };

/**
 * Parts of a whole held against all the others together, all of them in one plot: countries, courses,
 * machines. Across stands how far a part's rate is from the others', and the higher it stands the more
 * it was counted on. What chance allows is one ground that narrows on the way up, as more is known;
 * most parts are quiet dots on it. Whoever stands outside really differs: a disc as large as that is
 * worth, in the colour of its side, with its name.
 *
 * Use it where a few stand out from many and the question is who. Where people look up each figure
 * take an `OutlierList`: it has the same `data` and words. For a value before and after per row take a
 * `Dumbbell`, for one amount per row a `BarList`, for a goal per row a `Bullet`: none of them knows
 * what is only chance.
 *
 * It is meant for about ten parts and more. A handful has no crowd to stand out from, and says little of
 * how chance narrows with the size: the plot is right for them too, but an `OutlierList` says it in as
 * many rows.
 *
 * The caller says how far chance reaches (`chance`). Among many parts that has to be far, 99 of 100, or
 * some stand out by luck alone: see `OutlierPart`. Pointing at a mark reads its figures. The names are
 * the parts' links and the keyboard's stops. In a wide plot one that has no room beside its disc stands
 * over or under it, on a thread. A list under the plot has them all wherever the names say less than
 * that: on a phone, where one of them has no room at all, and where the part that is worth the most has
 * none for its rates. It may also stand in the plot's place, on a phone (`plotFrom`). Those that don't
 * differ are folded away under a key.
 */
export function OutlierPlot({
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
  height = 440,
  plotFrom,
  empty,
  words: wordsProp,
  className,
  ...props
}: OutlierPlotProps) {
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
  const { rows, words } = figures;

  const judged = useMemo(() => rows.filter(isJudged), [rows]);
  const layout = useMemo(
    () =>
      judged.length === 0
        ? null
        : plotLayout(judged, {
            height: judged.some(isOutside) ? height : Math.round((height * 2) / 3),
            wordsOf: (held, first) => labelWords(held, first, figures),
            middle: figures.words.others,
            measure: figures.words.rate,
            tick: figures.scaleless ? undefined : figures.distance,
            sides: [figures.words.lower, figures.words.higher],
          }),
    [judged, height, figures],
  );
  const minRows = layout ? 0 : MIN_ROWS;
  const { shown, folded, hidden } = foldOf(rows, minRows);
  const ink = ({ stand }: Outside) => usualPaint(stand, better, colors).ink;

  // Made here and not where they stand, so that pointing at a mark draws none of the rows again.
  const key = layout && <Key layout={layout} ink={ink} figures={figures} />;
  const rest = (
    <Collapsible.Root open={open} onOpenChange={setOpen}>
      {shown.filter(isQuiet).map((section, index) => (
        <Rest
          key={section.kind}
          section={section}
          figures={figures}
          className={cn(!layout && index === 0 && "pt-0")}
        />
      ))}
      {hidden > 0 && (
        <>
          {/* It clips what unfolds: the rows reach as far past the figure as their wash. */}
          <FoldPanel className="-mx-2">
            <div className="px-2">
              {folded.map((section) => (
                <Rest key={section.kind} section={{ ...section, head: true }} figures={figures} />
              ))}
            </div>
          </FoldPanel>
          <FoldKey open={open} hidden={hidden} none={shown.length === 0} figures={figures}>
            {rows.length > judged.length && words.unjudgedCount(rows.length - judged.length)}
          </FoldKey>
        </>
      )}
    </Collapsible.Root>
  );

  return (
    <OutlierFrame
      data-slot="outlier-plot"
      label={label}
      figures={figures}
      empty={empty}
      className={className}
      {...props}
    >
      {plotFrom && (
        <div className={plotFromClasses[plotFrom].list}>
          <OutlierRows
            {...{ label, figures, colors, better, drawIn, minRows, open }}
            onOpenChange={setOpen}
          />
        </div>
      )}
      <Lighting layout={layout} className={plotFrom && plotFromClasses[plotFrom].plot}>
        {(lighting) => (
          <>
            {layout && (
              <Plot
                label={label}
                layout={layout}
                figures={figures}
                ink={ink}
                drawIn={drawIn}
                lighting={lighting}
              />
            )}
            {key}
            {layout && layout.discs.length > 0 && (
              <DiscList
                label={label}
                layout={layout}
                ink={ink}
                figures={figures}
                lit={lighting.lit}
              />
            )}
            {rest}
          </>
        )}
      </Lighting>
    </OutlierFrame>
  );
}

/**
 * What a label says, plain, so that its room can be told from its letters. Hidden amounts are glyphs of
 * one length: they stand once, on the first one. So hiding them takes no name its room.
 */
function labelWords(held: Outside, first: boolean, figures: OutlierFigures): LabelWords {
  const { words, masked, scaleless, side, mask, worth, worthUnit, rates, named } = figures;
  const amount =
    held.worth === null
      ? words.unknown
      : !masked
        ? worth(held.worth)
        : first
          ? `${mask.before}${HIDDEN}${mask.after}`
          : "";
  return {
    amount,
    unit: held.worth === null ? "" : worthUnit(held.worth),
    name: named(held.part),
    rate: (scaleless && side(held)) || rates(held),
  };
}

type Lighting = {
  lit: Lit | null;
  area: {
    ref: Ref<HTMLDivElement>;
    onPointerMove: (event: PointerEvent) => void;
    onPointerDown: (event: PointerEvent) => void;
    onPointerLeave: (event: PointerEvent) => void;
    onClickCapture: (event: MouseEvent) => void;
    onClick: (event: MouseEvent) => void;
  };
};

const AREA = "outlier-plot-area";

/**
 * Which part is read, from every side: by a pointer near its mark or on its name, by the keyboard on
 * its name, and by its row under the plot, which only lights the mark. A finger reads and never leads
 * away from a mark: its name, or its row, does that.
 */
function Lighting({
  layout,
  className,
  children,
}: {
  layout: PlotLayout | null;
  className?: string;
  children: (lighting: Lighting) => ReactNode;
}) {
  const area = useRef<HTMLDivElement>(null);
  const finger = useRef(false);
  const letGo = useRef<number | null>(null);
  const [lit, setLit] = useState<Lit | null>(null);
  const stay = () => {
    if (letGo.current !== null) window.clearTimeout(letGo.current);
    letGo.current = null;
  };
  useEffect(() => stay, []);

  const light = (key: string | null, by: Lit["by"]) => {
    if (key === null) {
      // Counted from when the pointer left the mark, however long it then moves over nothing.
      letGo.current ??= window.setTimeout(
        () => {
          letGo.current = null;
          setLit(null);
        },
        by === "mouse" ? GRACE : 0,
      );
      return;
    }
    stay();
    setLit((old) => {
      if (old?.key === key && old.by === by) return old;
      // One that was read a moment ago hands its readout on; else it is a new one, on its own place.
      const goesOn = old !== null && old.by !== "row" && by !== "row";
      return { key, by, entry: goesOn ? old.entry : (old?.entry ?? 0) + 1 };
    });
  };

  useTouchElsewhere(area, lit?.by === "touch", () => setLit(null));

  const partOn = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<HTMLElement>("[data-part]") : null;
  const isInArea = (node: Element) => area.current?.contains(node) ?? false;

  const meant = (event: MouseEvent, reach: number): string | null => {
    const named = partOn(event.target)?.dataset.part;
    if (named !== undefined) return named;
    const plot = area.current?.querySelector<HTMLElement>('[data-slot="outlier-plot-marks"]');
    if (!plot || !layout) return null;
    const box = plot.getBoundingClientRect();
    // How much larger than laid out it is seen: by the page's letters, and by a `zoom` around it.
    const scale = box.height / layout.height || 1;
    const at = { x: (event.clientX - box.left) / scale, y: (event.clientY - box.top) / scale };
    // A disc before the dots: it is what the plot is about.
    const near = (marks: PlotLayout["dots"]) => markNear(marks, at, box.width / scale, reach);
    return (near(layout.discs) ?? near(layout.dots))?.key ?? null;
  };

  const lighting: Lighting = {
    lit,
    area: {
      ref: area,
      onPointerMove: (event) => {
        if (event.pointerType === "mouse") light(meant(event, REACH.mouse), "mouse");
      },
      onPointerDown: (event) => {
        finger.current = event.pointerType !== "mouse";
        if (finger.current) light(meant(event, REACH.touch), "touch");
      },
      onPointerLeave: (event) => {
        if (event.pointerType === "mouse") light(null, "mouse");
      },
      onClickCapture: (event) => {
        const on = event.target instanceof Element && event.target.closest("[data-mark]");
        if (!finger.current || !on) return;
        event.preventDefault();
        event.stopPropagation();
      },
      // Near a mark is on it: the press goes to its link, with the keys that are held.
      onClick: (event) => {
        if (finger.current || (event.target as Element).closest("a")) return;
        const key = meant(event, REACH.mouse);
        const mark = [...(area.current?.querySelectorAll<HTMLElement>("a[data-mark]") ?? [])].find(
          ({ dataset }) => dataset.mark === key,
        );
        if (mark) clickWithKeys(mark, event);
      },
    },
  };

  return (
    <div
      className={className}
      onPointerOver={(event) => {
        const row = partOn(event.target);
        if (event.pointerType !== "mouse" || (row && isInArea(row))) return;
        if (row) light(row.dataset.part!, "row");
        else if (lit?.by === "row") light(null, "row");
      }}
      onPointerLeave={() => lit?.by === "row" && light(null, "row")}
      onFocus={(event: FocusEvent) => {
        const on = partOn(event.target);
        if (on?.matches(":focus-visible")) light(on.dataset.part!, isInArea(on) ? "keys" : "row");
      }}
      onBlur={() => (lit?.by === "keys" || lit?.by === "row") && light(null, "keys")}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key !== "Escape" || lit === null || lit.by === "row") return;
        event.preventDefault();
        setLit(null);
      }}
    >
      {children(lighting)}
    </div>
  );
}

const share = (value: number) => value.toFixed(4).replace(/\.?0+$/, "");

/** A tier's own value of a property, by its name: `--y-a`, `--y-b`, … (`outlier-tier`). */
const tiered = (name: string, value: (tier: number) => string | number | undefined) =>
  Object.fromEntries(
    TIERS.flatMap((tier, at) => {
      const own = value(at);
      return own === undefined ? [] : [[`--${name}-${tier.name}`, own]];
    }),
  );

/** A length of the layout as it is written: 16 to the rem, so it grows with the page's letters. */
const rem = (px: number) => `${px / 16}rem`;

/** When a mark comes in: as the ground, uncovered from the top (`outlier-pour`), reaches it. */
const arrival = (y: number, { height }: PlotLayout, after = 0) => ({
  "--arrive": `${Math.round((y / height) * 420 + after)}ms`,
});

/** Whether something has room, in each tier. */
const shownIn = (has: (tier: number) => boolean) =>
  tiered("shown", (tier) => (has(tier) ? "visible" : "hidden"));

/** The box between the two margins, where a share is a place. */
const PLOT = "absolute inset-y-0 right-(--right) left-(--left)";
/** How wide that box is, for what is placed from elsewhere. */
const PLOT_WIDTH = "(100cqw - var(--left) - var(--right))";
/**
 * The most lines a name takes in the plot. What is clamped is cut at its box as well, which is as
 * wide as its letters are said to be, and some reach past that: so the box is a little wider.
 */
const CLAMPED = "-mx-0.5 line-clamp-3 px-0.5 wrap-anywhere";
/**
 * One that is cut starts at the left on either side of the plot: a browser hangs the three dots behind
 * the last line, and out of the box where that line ends at its edge.
 */
const isCut = ({ tiers }: PlotLayout, key: string, tier: number) =>
  tiers[tier]!.labels.get(key)?.cut ?? false;

type Drawn = {
  layout: PlotLayout;
  figures: OutlierFigures;
  ink: (held: Outside) => string;
};

/** The plot with its names, its two ends in words and the scale under it. */
function Plot({
  label,
  layout,
  figures,
  ink,
  drawIn,
  lighting: { lit, area },
}: Drawn & { label: string; drawIn: boolean; lighting: Lighting }) {
  const { rows, words, count, countless, scaleless, hidden, units, distance } = figures;
  const { axis, height, ground, dots, discs, ticks, tiers } = layout;
  const sizes = rows.filter(isJudged).map(({ part }) => part.of);
  const nought = pct(axis.at(0));
  /**
   * What stands at an end of the plot's height: „viele Plätze, bis 1.180“. Hidden, glyphs stand in the
   * sentence. The count is left out where the sizes are so close that none of them stands at the end.
   */
  const end = (word: "many" | "few") => {
    if (isLoose(sizes)) return words[word](undefined, units);
    const size = word === "many" ? Math.max(...sizes) : Math.min(...sizes);
    if (!countless) return words[word](count(size), units);
    const [before, after] = words[word](PLACE, units).split(PLACE);
    return (
      <>
        {before}
        <span className="sr-only">{hidden}</span>
        <MaskedValue />
        {after}
      </>
    );
  };
  const read = lit && lit.by !== "row" ? lit : null;
  const found = read && [...discs, ...dots].find(({ key }) => key === read.key);

  return (
    <div
      className="outlier-tier"
      style={{
        ...tiered("left", (at) => rem(tiers[at]!.left)),
        ...tiered("right", (at) => rem(tiers[at]!.right)),
      }}
    >
      <p className="border-b border-hairline pb-1.5 text-xs text-fg-muted">{end("many")}</p>
      <div
        data-slot={AREA}
        className={cn(
          "relative touch-manipulation select-none",
          found && leads(found.held.part) && "cursor-pointer",
        )}
        style={{ height: rem(height) }}
        {...area}
      >
        <div data-slot="outlier-plot-marks" aria-hidden className={PLOT}>
          <svg
            className={cn("absolute inset-0 size-full", drawIn && "outlier-pour")}
            preserveAspectRatio="none"
            viewBox={`0 0 1000 ${height}`}
          >
            <polygon
              vectorEffect="non-scaling-stroke"
              className={cn("fill-chance", forcedBetween.quiet)}
              points={ground.map(([x, y]) => `${Math.round(x * 100_000) / 100},${y}`).join(" ")}
            />
          </svg>
          <span
            className={cn("absolute inset-y-0 w-px -translate-x-1/2 bg-line", forcedRule)}
            style={{ left: nought }}
          />
          {dots.map((dot) => (
            <Mark
              key={dot.key}
              mark={dot}
              lit={lit?.key === dot.key}
              layout={layout}
              drawIn={drawIn}
            />
          ))}
          {/* The largest first, so that a smaller one on it stays whole. */}
          {discs.map((disc) => (
            <Mark
              key={disc.key}
              mark={disc}
              lit={lit?.key === disc.key}
              keyed={lit?.key === disc.key && lit.by === "keys"}
              ink={ink(disc.held)}
              layout={layout}
              drawIn={drawIn}
            />
          ))}
          <ShortNames layout={layout} figures={figures} drawIn={drawIn} />
        </div>
        {discs.length > 0 && (
          <div className={cn(PLOT, "pointer-events-none")}>
            {TIERS.map(
              ({ name, large }, tier) =>
                large && (
                  <Names
                    key={name}
                    tier={tier}
                    label={label}
                    layout={layout}
                    figures={figures}
                    drawIn={drawIn}
                  />
                ),
            )}
          </div>
        )}
        {read && found && (
          <PlotReadout
            key={read.entry}
            mark={found}
            tiers={tiers}
            first={found.key === discs[0]?.key}
            figures={figures}
          />
        )}
      </div>
      <div className="border-t border-hairline text-xs leading-4 text-fg-muted">
        <div aria-hidden className="relative h-6">
          <div className={PLOT}>
            {ticks.map(({ value, x, aside }) => (
              <span
                key={value}
                className={cn(
                  THERE,
                  "absolute top-0 -translate-x-1/2 whitespace-nowrap",
                  value === 0 ? "text-fg-body" : "tabular-nums",
                )}
                style={{
                  left: aside === 0 ? pct(x) : `calc(${pct(x)} + ${rem(aside)})`,
                  // Not only unseen: one past the figure's edge would widen the page.
                  ...thereIn((tier) => tiers[tier]!.ticks.has(value)),
                }}
              >
                {/* A side is no place on the scale that a mark could stand at. */}
                <span
                  className={cn(
                    "mx-auto mb-1 block h-1 w-px",
                    (value === 0 || !scaleless) && cn("bg-line", forcedRule),
                  )}
                />
                {value === 0
                  ? words.others
                  : !scaleless
                    ? distance(value)
                    : value > 0
                      ? words.higher
                      : words.lower}
              </span>
            ))}
          </div>
          <span
            className={cn(THERE, "absolute top-2 right-0")}
            style={thereIn((tier) => tiers[tier]!.measure)}
          >
            {words.rate}
          </span>
        </div>
        <div className="flex flex-wrap justify-between gap-x-3 pt-0.5">
          <p>{end("few")}</p>
          <span
            aria-hidden
            className={cn(THERE, "ml-auto")}
            style={thereIn((tier) => !tiers[tier]!.measure)}
          >
            {words.rate}
          </span>
        </div>
      </div>
    </div>
  );
}

/** The dashes on the edge of a disc so wide (`dashed-ring`), each a good 4px with its gap. */
const dashesOf = (size: number) => Math.round(0.7 * size);

/**
 * A part in the plot: a dot on the ground of chance, or a disc outside of it. A link for the pointer
 * alone, since its name and its row are the links the keyboard and assistive tech get. Only the two
 * that change are drawn again while a pointer goes from one to the next.
 */
const Mark = memo(function Mark({
  mark,
  lit,
  keyed = false,
  ink,
  layout,
  drawIn,
}: {
  mark: PlotDot | PlotDisc;
  lit: boolean;
  /** The keyboard is on its name. */
  keyed?: boolean;
  /** A disc's colour; without one it is a dot. */
  ink?: string;
  layout: PlotLayout;
  drawIn: boolean;
}) {
  const { key, x, y, size, held } = mark;
  const { part } = held;
  const open = ink !== undefined && part.incomplete;
  const { meets = false, crosses = false } = "meets" in mark ? mark : {};
  const props = {
    "data-mark": key,
    "data-lit": lit || undefined,
    "aria-hidden": true,
    className: cn(
      "absolute -translate-1/2 rounded-full transition-[scale,background-color] spring-seat data-lit:spring-snap motion-reduce:transition-none",
      ink === undefined
        ? cn("bg-fg-muted data-lit:scale-[1.7] data-lit:bg-fg", forcedBox.quiet)
        : "data-lit:scale-110",
      // Dashed and open: not final.
      open ? "dashed-ring bg-(--surface-below)" : ink && forcedBox.text,
      meets && "ring-[1.5px] ring-(--surface-below)",
      keyed && "outline-2 outline-offset-2 outline-accent",
      drawIn && "outlier-grow",
    ),
    style: {
      left: pct(x),
      top: rem(y),
      width: rem(size),
      height: rem(size),
      ...(open ? { color: ink, "--dashes": dashesOf(size) } : ink && { backgroundColor: ink }),
      ...(drawIn && arrival(y, layout)),
    } as CSSProperties,
    // The others' line where the disc covers it.
    children: crosses && !open && (
      <span className="absolute inset-0 overflow-hidden rounded-full">
        <span
          className="absolute inset-y-0 w-px -translate-x-1/2 bg-(--surface-below)"
          style={{ left: `calc(50% + ${PLOT_WIDTH} * ${share(layout.axis.at(0) - x)})` }}
        />
      </span>
    ),
  };
  return leads(part) ? (
    renderAs("a", part.render, { ...props, href: part.href }, { tabIndex: -1 })
  ) : (
    <span {...props} />
  );
});

/**
 * Where a label stands: beside its disc or, on a thread, over or under it, at the whole px the thread is
 * drawn at. As wide as there is room up to the figure's edge.
 */
function labelStyle({ key, x, y, size, held }: PlotDisc, layout: PlotLayout, thread?: NameThread) {
  const { tiers } = layout;
  const more = held.stand === "more";
  const [from, beyond] = more ? [x, 1 - x] : [1 - x, x];
  const begins = rem(thread ? thread.lean - TIE : size / 2 + GAP);
  return {
    ...tiered("y", (tier) => {
      const label = tiers[tier]!.labels.get(key);
      return label && rem(label.y);
    }),
    ...shownIn((tier) => tiers[tier]!.labels.has(key)),
    [more ? "left" : "right"]: `calc(${thread ? placeOf(from) : pct(from)} + ${begins})`,
    maxWidth: `calc(${pct(beyond)} + var(${more ? "--right" : "--left"}) - ${begins})`,
    ...arrival(y, layout, 80),
  } as CSSProperties;
}

/** The thread of a label that stands off its disc, from the edge of the one to that of the other. */
function LabelThread({ thread, more }: { thread: NameThread; more: boolean }) {
  return (
    <svg
      aria-hidden
      // 16 units are 1rem. Down it is drawn from the words' edge, where it ends.
      viewBox="0 0 16 16"
      fill="none"
      className={cn(
        "pointer-events-none absolute size-4 overflow-visible",
        thread.up ? "top-full" : "top-0",
        more ? "left-0" : "right-0 -scale-x-100",
      )}
    >
      <path
        d={threadPath(TIE - thread.lean + 0.5, TIE + 0.5, fallOf(thread, -thread.length))}
        className={threadInk}
      />
    </svg>
  );
}

const LABEL = "outlier-tier absolute top-(--y) w-max -translate-y-1/2 [visibility:var(--shown)]";

/** What is there in some tiers only, by its own `--display`. */
const THERE = "outlier-tier [display:var(--display)]";
const thereIn = (is: (tier: number) => boolean) =>
  tiered("display", (tier) => (is(tier) ? "block" : "none"));

/** The names on a phone and in a narrow column: small, and what they are worth is in the list. */
const ShortNames = memo(function ShortNames({
  layout,
  figures,
  drawIn,
}: Omit<Drawn, "ink"> & { drawIn: boolean }) {
  return (
    <div className={THERE} style={thereIn((tier) => !TIERS[tier]!.large)}>
      {layout.discs.map((disc, index) => (
        <span
          key={disc.key}
          data-part={disc.key}
          className={cn(
            LABEL,
            "text-xs leading-4 text-fg-body",
            disc.held.stand === "less" && "text-right",
            drawIn && "chart-mark-fade",
          )}
          style={labelStyle(disc, layout)}
        >
          {index === 0 && (
            <span className="block text-sm leading-5 whitespace-nowrap text-fg tabular-nums">
              <Worth held={disc.held} figures={figures} />
            </span>
          )}
          <span
            className={cn(
              CLAMPED,
              TIERS.some(({ large }, at) => !large && isCut(layout, disc.key, at)) && "text-left",
            )}
          >
            <Name held={disc.held} figures={figures} />
          </span>
        </span>
      ))}
    </div>
  );
});

/**
 * Whether the names in the plot say all of it: every part outside has one, and the first one, which is
 * worth the most, has its rates as well. Written like the others it has none, and they would be read
 * only by pointing at it.
 */
const namesAll = ({ discs, tiers }: PlotLayout, tier: number) =>
  TIERS[tier]!.large &&
  discs.every(({ key }, at) => {
    const label = tiers[tier]!.labels.get(key);
    return label && (at > 0 || label.first);
  });

/**
 * The names in one of the tiers that have room for what a part is worth beside its name; the first one,
 * which is worth the most, says it large and over its rates, where there is room for that. They are the
 * list of who differs, in that order, unless one of them has no room or the first one none for its
 * rates: then the list under the plot is. That may differ from one tier to the next, so each has names
 * of its own.
 */
const Names = memo(function Names({
  tier,
  label,
  layout,
  figures,
  drawIn,
}: Omit<Drawn, "ink"> & { tier: number; label: string; drawIn: boolean }) {
  const { words } = figures;
  const all = namesAll(layout, tier);
  const items = layout.discs.map((disc) => {
    const { held } = disc;
    const label = layout.tiers[tier]!.labels.get(disc.key);
    if (!label) return null;
    const { thread, first } = label;
    const less = held.stand === "less";
    const name = (
      <PartBox
        part={held.part}
        hidden={!all}
        className={cn(
          "pointer-events-auto -mx-1 flex rounded-sm px-1 text-sm leading-5",
          first ? "flex-col" : "gap-x-2",
          less && (first ? "items-end text-right" : "text-right"),
        )}
      >
        {/* Read by its name first; drawn with the amount before it, or beside the disc. */}
        <span
          className={cn(
            CLAMPED,
            "min-w-0 text-fg-body",
            (first || !less) && "order-2",
            isCut(layout, disc.key, tier) && "text-left",
          )}
        >
          <Name held={held} figures={figures} />
        </span>
        <Said>{words.worth}</Said>
        <span
          className={cn(
            "whitespace-nowrap text-fg tabular-nums",
            first && "text-lg leading-7",
            first || !less ? "order-1" : "order-2",
            figures.masked && held.worth !== null && !first && "sr-only",
          )}
        >
          <Worth held={held} figures={figures} unit={first} />
        </span>
        <Said>{words.rate}</Said>
        <span
          className={
            first
              ? "order-3 text-xs leading-5 whitespace-nowrap text-fg-muted tabular-nums"
              : "sr-only"
          }
        >
          {figures.scaleless ? <HiddenRate held={held} figures={figures} /> : figures.rates(held)}
        </span>
      </PartBox>
    );
    return (
      <li
        key={disc.key}
        className={cn(
          LABEL,
          thread && (thread.up ? "-translate-y-full" : "translate-y-0"),
          drawIn && "chart-mark-fade",
        )}
        style={labelStyle(disc, layout, thread)}
      >
        {thread && <LabelThread thread={thread} more={!less} />}
        {name}
      </li>
    );
  });
  return (
    <ul
      data-slot="outlier-plot-names"
      aria-label={all ? label : undefined}
      aria-hidden={!all || undefined}
      className={THERE}
      style={thereIn((at) => at === tier)}
    >
      {items}
    </ul>
  );
});

/** The figures of the part that is read, over its mark, or under it at the top of the plot. */
function PlotReadout({
  mark: { key, x, y, size, held },
  tiers,
  first,
  figures,
}: {
  mark: PlotDot | PlotDisc;
  tiers: PlotLayout["tiers"];
  first: boolean;
  figures: OutlierFigures;
}) {
  const { words, rate, named, worth, count, units, masked, countless, scaleless, mask, hidden } =
    figures;
  /** With a `unit` for its glyphs it is an amount, which may be hidden. */
  const row = (key: string, label: string, value: string, unit?: MaskUnit): ReadoutRow => ({
    key,
    label,
    color: "transparent",
    mark: "none",
    ...(masked && unit ? { value: hidden, masked: unit } : { value }),
  });
  const side = figures.side(held);
  const rows = [
    scaleless && side !== undefined
      ? { ...row("rate", words.rate, side), quiet: true }
      : row("rate", words.rate, rate(held.rate), scaleless ? figures.rateMask : undefined),
    !scaleless && row("others", words.others, rate(held.others)),
    units !== undefined &&
      row("of", units, count(held.part.of), countless ? { before: "", after: "" } : undefined),
    held.worth !== null && row("worth", words.worth, worth(held.worth), mask),
  ].filter((line) => line !== false);
  // Clear of the disc and of its name: beside it that may be three lines high, on a thread it reaches
  // further. The one that is read may be the keyboard's, which has to stay in sight.
  const beside = Math.max(size / 2, first ? 36 : 0) + 10;
  const down = tiered("y", (tier) => {
    const label = tiers[tier]!.labels.get(key);
    const thread = label?.thread;
    const reach = thread ? Math.abs(label.y - y) + label.high + 10 : beside;
    const over = y - (thread?.up ? reach : beside);
    const under = y + (thread?.up ? beside : reach);
    return over + beside < 170 ? rem(under) : `calc(${rem(over)} - 100%)`;
  });
  const place = `var(--left) + ${PLOT_WIDTH} * ${share(x)}`;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 z-10 transition-[translate,opacity] spring-settle outlier-tier motion-reduce:transition-opacity starting:opacity-0"
      style={{
        ...down,
        translate: `clamp(0px, calc(${place} - 50%), calc(100cqw - 100%)) var(--y)`,
      }}
    >
      <Readout title={named(held.part)} rows={rows} wraps />
    </div>
  );
}

/** What the discs' size and the ground mean, and how many stand on it. */
function Key({ layout: { discs, dots }, ink, figures: { words } }: Drawn) {
  const [first] = discs;
  // One of either side where there are both, as large to each other as they are in the plot.
  const other = first && keyPair(discs, ({ held }) => held.stand);
  const sized = (size: number) => rem(Math.max(4, Math.round((14 * size) / first!.size)));
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-fg-muted *:inline-flex *:items-center *:gap-2">
      {first && (
        <span aria-hidden>
          <span className="inline-flex items-center gap-0.5">
            {[first, other].map(
              (disc) =>
                disc && (
                  <span
                    key={disc.key}
                    className={cn("rounded-full", forcedBox.text)}
                    style={{
                      width: sized(disc.size),
                      height: sized(disc.size),
                      backgroundColor: ink(disc.held),
                    }}
                  />
                ),
            )}
          </span>
          {words.size(words.worth)}
        </span>
      )}
      <span>
        <span
          aria-hidden
          className={cn("grid h-3.5 w-6 place-items-center rounded-[3px]", chanceBox)}
        >
          {dots.length > 0 && (
            <span className={cn("size-1.5 rounded-full bg-fg-muted", forcedBox.quiet)} />
          )}
        </span>
        {dots.length > 0 ? words.withinCount(dots.length) : words.chance}
      </span>
    </div>
  );
}

/** Two columns where there is room. The rows reach a little past the figure, as their wash does. */
const TWO = "-mx-2 @min-[38rem]/outliers:columns-2 @min-[38rem]/outliers:gap-x-8";
/** A name in a row: words stay whole, but for one that is as long as a phone's row. */
const LONG = "wrap-break-word hyphens-auto [hyphenate-limit-chars:20]";

/** Who differs, under the plot: where the names in it say less than all of it. */
function DiscList({
  label,
  layout,
  ink,
  figures,
  lit,
}: Drawn & { label: string; lit: Lit | null }) {
  const { words } = figures;
  return (
    <ul
      data-slot="outlier-plot-list"
      aria-label={label}
      className={cn("mt-4", TWO, THERE)}
      style={thereIn((tier) => !namesAll(layout, tier))}
    >
      {layout.discs.map(({ key, held }) => (
        <li key={key} className="break-inside-avoid border-t border-hairline">
          <PartBox
            part={held.part}
            className={cn(
              "grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-2 rounded-md px-2 py-2.5 text-control leading-5",
              lit?.key === key && lit.by !== "row" && "bg-hover",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "justify-self-start rounded-full",
                held.part.incomplete ? "dashed-ring size-3" : cn("ml-0.5 size-2", forcedBox.text),
              )}
              style={{ [held.part.incomplete ? "color" : "backgroundColor"]: ink(held) }}
            />
            <span className={cn("min-w-0 text-fg-body", LONG)}>{held.part.name}</span>
            <Said>{words.worth}</Said>
            <span className="text-right whitespace-nowrap text-fg tabular-nums">
              <Worth held={held} figures={figures} />
            </span>
            <Said>{words.rate}</Said>
            <span className="col-start-2 text-sm tabular-nums">
              <Rates held={held} figures={figures} quiet />
              {held.part.incomplete && <span className="text-fg-muted">, {words.incomplete}</span>}
            </span>
          </PartBox>
        </li>
      ))}
    </ul>
  );
}

/** The parts the plot does not name: those within chance, and those nobody can judge. */
function Rest({
  section: { kind, rows, head },
  figures,
  className,
}: {
  section: QuietSection;
  figures: OutlierFigures;
  className?: string;
}) {
  const id = useId();
  const { words, units, rate } = figures;
  const name = words[kind];
  return (
    <div className={cn("pt-5", className)}>
      {head && (
        <p id={id} className="pb-2 text-xs text-fg-muted">
          {name}
        </p>
      )}
      <ul
        aria-label={head ? undefined : name}
        aria-labelledby={head ? id : undefined}
        className={TWO}
      >
        {rows.map((held) => (
          <li key={held.key} className="break-inside-avoid border-t border-hairline">
            <PartBox
              part={held.part}
              className="flex items-baseline justify-between gap-x-4 rounded-md px-2 py-2 text-sm leading-5"
            >
              {/* As wide as its longest word: the rates give way first. */}
              <span className={cn("max-w-[70%] text-fg-body", LONG)}>
                <Name held={held} figures={figures} />
              </span>
              <Said>{words.rate}</Said>
              <span className="text-right text-fg-muted tabular-nums">
                {held.stand === "few" && held.rate !== null ? (
                  <>
                    {figures.scaleless ? (
                      <HiddenRate held={held} figures={figures} />
                    ) : (
                      rate(held.rate)
                    )}
                    {held.others !== null && (
                      <>
                        , <span className="italic">{words.tooFew(units)}</span>
                      </>
                    )}
                  </>
                ) : (
                  <Rates held={held} figures={figures} quiet />
                )}
              </span>
            </PartBox>
          </li>
        ))}
      </ul>
    </div>
  );
}
