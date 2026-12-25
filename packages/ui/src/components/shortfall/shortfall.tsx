"use client";

import {
  Children,
  type ComponentProps,
  createContext,
  type CSSProperties,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from "react";

import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { axisFormat, chartFormat, type ChartNumberFormat, farApart } from "@/internal/chart/format";
import {
  type PlotAside,
  plotAsideBox,
  PlotAsideProvider,
  type PlotScale,
} from "@/internal/chart/plot-aside";
import { useLive } from "@/internal/presence";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { FanFoot, fanWidth, LyingFan, StandingFan } from "./fan";
import { endWith, gapOf, type Step } from "./gap";
import { KeyRing } from "./keys";
import { LyingMeasure, MeasureFoot, measureWidth, StandingMeasure } from "./measure";
import { Readable, sayRest, type ShortfallPart, type ShortfallWords, type View } from "./view";

export type { ShortfallPart, ShortfallWords };

export type ShortfallStep = {
  /** What the step is, in the reader's words: „Gutscheine auf die Startseite setzen“. */
  name: string;
  /**
   * What it brings, in the unit of `from` and `to`. `null` where nobody knows: it is then said to be
   * unknown, never drawn as nought.
   */
  value: number | null;
  /**
   * What kind of amount that is, which is the word before it:
   * - `most` (the default): no more than that, „bis 148 €“.
   * - `about`: an estimate, that may be passed as well, „etwa 40 €“. A sum with one of these is an
   *   estimate too: what stays missing is then „etwa“ so much, no longer „mindestens“, and where they
   *   just reach the goal it is „etwa“ up to it, no longer „genau“.
   */
  kind?: "most" | "about";
  /** The language of `name`, where it is not the page's: „en“ for the title of an English song. */
  lang?: string;
  /** Stays the same while the steps change; the name when left out, which then has to be the only one. */
  key?: string;
};

export type ShortfallProps = Omit<ComponentProps<"div">, "children"> & {
  /** What is missing where, in a few words: the part's name for assistive tech. */
  label: string;
  /** Where it ends without any step: a forecast, or what there is so far. */
  from: number;
  /** The goal. */
  to: number;
  /**
   * For places in a ranking, as around a `TimeSeriesChart` that has it too: 1 is the best, so the goal
   * is a smaller number than `from` and stands higher up, and a step's `value` is how many places it
   * climbs. What is missing and what the steps bring is then counted in places („4,5 Plätze“).
   */
  reversed?: boolean;
  /**
   * The open steps in the order they stand, the largest first as a rule. The order never changes by
   * itself, so nothing moves away from under a finger.
   */
  steps: readonly ShortfallStep[];
  /** The keys of the picked steps, lit in the drawing and named beside it. */
  picked?: readonly string[];
  /** Those picked at first, where the part keeps them itself. */
  defaultPicked?: readonly string[];
  /** Told all picked keys, in the order of the steps, when one is picked or taken back. */
  onPickedChange?: (picked: string[]) => void;
  /**
   * How it is drawn; both stay (Justin, 2026-12-23).
   * - `fan` (the default): a bar with a chip per step, joined by a band as wide as the step is large.
   *   Where a step is picked as much as looked at. What finds no room stands behind „7 weitere“.
   * - `measure`: the steps as one block, and from it to the goal a line with its length written at it.
   *   Where the open rest is the message and the steps are one key.
   */
  variant?: "fan" | "measure";
  /** `horizontal` lies in the width of its box; `vertical` stands on a chart's scale, beside its plot. */
  orientation?: "horizontal" | "vertical";
  /**
   * Standing only: the chart it stands beside, a `TimeSeriesChart`. The part takes the scale and the
   * height of its plot and stands right after it, and the chart's axis reaches as far as the goal and
   * the steps. In a narrow box the column is slim and its words stand under the chart; on a phone the
   * plot takes the room of its axis' values as well, since the column names the levels that matter.
   */
  children?: ReactNode;
  /** Standing without a chart: what the box spans from its foot to its head. */
  domain?: readonly [number, number];
  /** Standing without a chart: the height of the box in px, 200 or more. */
  height?: number;
  /**
   * What is left out, since something beside it says it already:
   * - `goal`: the goal's name and amount. Only a standing part says it.
   * - `missing`: how much is missing before any step. Only a lying part says it.
   * - `rest`: the figure, what stays missing with every step.
   * - `end`: where it ends without a step. Only a standing part says it.
   */
  omit?: readonly ShortfallPart[];
  /**
   * How amounts are written: `Intl.NumberFormat` options, or bands of them by size
   * (`ChartNumberFormat`) for amounts that span orders of magnitude.
   */
  format?: ChartNumberFormat;
  locale?: string;
  /**
   * Whether the amounts are hidden: glyphs stand in their place and assistive tech hears
   * „Ausgeblendet“, while the drawing keeps its shape. Left out, it follows the nearest `MaskProvider`.
   */
  masked?: boolean;
  /** Data is being fetched again: the drawing stays, quieter, until it arrives. */
  pending?: boolean;
  /**
   * The part's own words, for one worded without a `LocaleProvider`, or for another kind of step
   * („Maßnahme“): that takes every sentence that names it, as the story „Other words“ has them. Each
   * one left out is the provider's.
   */
  words?: Partial<ShortfallWords>;
};

/**
 * The column as it is drawn now, and its words under a narrow plot. The chart asks for both once
 * (`Aside`, `Under`) and is not drawn again with every step the pointer passes.
 */
const DrawnContext = createContext<{
  column: (plot: PlotScale) => ReactNode;
  foot: (className: string) => ReactNode;
}>({ column: () => null, foot: () => null });

const Aside = ({ plot }: { plot: PlotScale }) => useContext(DrawnContext).column(plot);
const Under = ({ className }: { className: string }) => useContext(DrawnContext).foot(className);

/** What its parts share while it stands: what is read, and which keys there are. */
const Shares = ({ children }: { children: ReactNode }) => (
  <KeyRing>
    <Readable>{children}</Readable>
  </KeyRing>
);

/** The narrowest box the wide column stands in: alone (`LEAST_WIDE` in `fan.tsx`), and beside a chart. */
const wide = {
  fan: { column: "hidden @min-[18rem]:block", slim: "@min-[18rem]:hidden" },
  measure: { column: "hidden @min-[17rem]:block", slim: "@min-[17rem]:hidden" },
  chart: { column: "hidden @min-[44rem]:block", slim: "@min-[44rem]:hidden" },
} as const;

/**
 * What is missing to a goal, and how much of that the open steps would fill: a month's income, places
 * in a course, donations for a roof. The steps stand to scale in what is missing, so it is plain
 * whether they are enough; most often they are not, and the open rest is the message. Each step can be
 * picked to see its share, its name and where that leads; several can.
 *
 * It lies at the foot of a card, or stands beside a chart whose line ends short of its goal: put the
 * chart inside (`orientation="vertical"`). Word a step as what is to be done, short. For parts of a
 * whole that is all there use a `SegmentedBar`, for one amount against a limit a `Meter`, for several
 * goals a `Bullet`. The goal lies above `from`, of places in a ranking (`reversed`) under it; one that is
 * reached already says so.
 */
export function Shortfall({
  label,
  from,
  to,
  reversed = false,
  steps: given,
  picked: pickedProp,
  defaultPicked,
  onPickedChange,
  variant = "fan",
  orientation = "horizontal",
  children,
  domain,
  height = 240,
  omit,
  format,
  locale,
  masked: maskedProp,
  pending = false,
  words: wordsProp,
  className,
  ...props
}: ShortfallProps) {
  const { tag: provided, messages } = useLocale();
  const tag = locale ?? provided;
  const masked = useMasked(maskedProp);
  const [own, setOwn] = useState<readonly string[]>(defaultPicked ?? []);
  const chosen = pickedProp ?? own;
  const picked = useMemo(() => new Set(chosen), [chosen]);
  const steps = useMemo(
    () =>
      given.map(({ key, name, value, kind, lang }): Step => ({
        key: key ?? name,
        name,
        value: Number.isFinite(value) ? value : null,
        kind,
        lang,
      })),
    [given],
  );
  const words = { ...messages.shortfall, ...wordsProp };
  // The „und“ between names is a word: it is in the language the others are in.
  const spokenIn = wordsProp ? tag : provided;
  const names = useMemo(() => new Intl.ListFormat(spokenIn, { type: "conjunction" }), [spokenIn]);
  const numbers = chartFormat(tag, format);
  const { value: write } = numbers;
  const gap = gapOf(from, to, steps, reversed, (one, other) => farApart(numbers, one, other));
  const live = useLive();
  // From where it ends to the goal, or to the end of the steps where they go over it.
  const best = reversed ? Math.min : Math.max;
  const top = best(to, endWith(gap, gap.total));

  const hidden = masked
    ? { hidden: messages.masked.hidden, unit: maskUnit(tag, axisFormat(format)) }
    : undefined;
  const base: Omit<View, "said"> = {
    gap,
    steps,
    picked,
    toggle: (step) => {
      const next = steps
        .map(({ key }) => key)
        .filter((key) => (key === step ? !picked.has(key) : picked.has(key)));
      setOwn(next);
      onPickedChange?.(next);
    },
    words,
    says: (part) => !omit?.includes(part),
    // Hidden, all amounts are as wide: not even the layout says how large one is.
    write: hidden ? () => `${hidden.unit.before}000${hidden.unit.after}` : write,
    masked: hidden,
    names,
    live,
  };
  const view: View = { ...base, said: sayRest(base) };
  const width =
    orientation === "vertical" ? { fan: fanWidth, measure: measureWidth }[variant](view) : 0;
  const aside = useMemo(
    (): PlotAside => ({
      values: [from, to, top],
      width,
      render: (plot) => <Aside plot={plot} />,
      foot: (className) => <Under className={className} />,
    }),
    [from, to, top, width],
  );

  const quieter = cn("transition-opacity spring-settle", pending && "opacity-45");
  if (orientation === "horizontal") {
    return (
      <div
        data-slot="shortfall"
        data-variant={variant}
        role="group"
        aria-label={label}
        aria-busy={pending || undefined}
        className={cn("@container min-w-0 shortfall-pixels", quieter, className)}
        {...props}
      >
        <Shares>
          {variant === "fan" ? <LyingFan view={view} /> : <LyingMeasure view={view} />}
        </Shares>
      </div>
    );
  }

  const Column = variant === "fan" ? StandingFan : StandingMeasure;
  const Foot = variant === "fan" ? FanFoot : MeasureFoot;
  // A chart that is not there yet (`rows.length > 0 && …`) is none.
  const beside = Children.toArray(children).length > 0;
  const shows = wide[beside ? "chart" : variant];
  const column = (plot: PlotScale) => (
    <div
      role="group"
      aria-label={label}
      aria-busy={pending || undefined}
      data-slot="shortfall-column"
      className={quieter}
    >
      <div className={shows.column}>
        <Column view={view} plot={plot} narrow={false} />
      </div>
      <div className={shows.slim}>
        <Column view={view} plot={plot} narrow />
      </div>
    </div>
  );
  const foot = (className: string) => (
    <div className={cn(className, quieter, shows.slim)}>
      <Foot view={view} />
    </div>
  );
  if (!beside) {
    return (
      <div
        data-slot="shortfall"
        data-variant={variant}
        data-orientation="vertical"
        className={cn(
          // Half a line over head and foot, where the name of a level reaches past the scale.
          "@container w-(--shortfall-width) max-w-full min-w-0 py-2 shortfall-pixels",
          className,
        )}
        {...props}
        style={
          {
            "--shortfall-width": variant === "fan" ? "19rem" : "18rem",
            ...props.style,
          } as CSSProperties
        }
      >
        <Shares>
          {column({
            domain: domain ?? [reversed ? Math.max(from, to) : Math.min(from, to), top],
            height,
          })}
          {foot("mt-3")}
        </Shares>
      </div>
    );
  }
  return (
    <div
      data-slot="shortfall"
      data-variant={variant}
      data-orientation="vertical"
      className={cn(plotAsideBox, "min-w-0 shortfall-pixels", className)}
      {...props}
    >
      <Shares>
        <DrawnContext value={{ column, foot }}>
          <PlotAsideProvider value={aside}>{children}</PlotAsideProvider>
        </DrawnContext>
      </Shares>
    </div>
  );
}
