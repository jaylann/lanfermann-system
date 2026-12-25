import type { ComponentProps, CSSProperties } from "react";

import { chartFormat, farApart, shareOptions } from "@/internal/chart/format";
import { lane, laneAt } from "@/internal/chart/lane";
import { share, valueAxis } from "@/internal/chart/scale";
import { fillStyle, troughFill } from "@/internal/trough";
import { cn } from "@/lib/cn";
import { Localized, LocalizedNumber } from "@/locale/localized";

export type BulletItem = {
  /** What is measured against its goal: „Umsatz im November“. */
  name: string;
  /** Where it stands. */
  value: number;
  /** The goal: a tick across the bar. */
  target?: number;
  /**
   * Where „schwach“ ends and „gut“ begins, as two amounts: the quiet bands behind the bar,
   * darker where it is poor. Left out, the track is one even band.
   */
  bands?: [poor: number, good: number];
  /** The end of the scale; a round number past the value, the goal and the bands when left out. */
  max?: number;
  /** How this row's amounts are written, if they differ from the list's (hours beside euros). */
  format?: Intl.NumberFormatOptions;
  /** Stays the same while the numbers change; the name when left out. */
  key?: string;
};

export type BulletProps = Omit<ComponentProps<"ul">, "children"> & {
  data: readonly BulletItem[];
  /** How amounts are written, as `Intl.NumberFormat` options. */
  format?: Intl.NumberFormatOptions;
  /**
   * The locale the amounts are written with. Left out, it is the one of the nearest
   * `LocaleProvider` (`de-DE` without one).
   */
  locale?: string;
  /** The word between a value and its goal: „38.400 € von 50.000 €“. */
  of?: string;
  /** What a share of the goal is called, after it: „77 % vom Ziel“. */
  ofTarget?: string;
  /** `neutral` measures in the text colour; `accent` is Indigo, for the one goal a view is about. */
  tone?: "neutral" | "accent";
  /** Whether the bars grow out of their baseline one after the other where it first shows. */
  drawIn?: boolean;
};

/*
 * Forced colours paint every background in the canvas colour, so the washes of the track and its
 * bands are gone. The track keeps its extent as an edge, and a band, which cannot be a shade
 * there, is a box that ends where the band does (`--band-end`) with a thin line at that end.
 * The quiet colour for both, as on the line of `Steps`; the goal's tick is in the text colour.
 */
const track =
  "forced-colors:outline forced-colors:-outline-offset-1 forced-colors:outline-[GrayText]";
const band =
  "forced-colors:right-(--band-end) forced-colors:border-r forced-colors:border-[GrayText] forced-colors:[clip-path:none]!";

/**
 * Goals and where they stand: a month's revenue against its target, hours against a budget. A
 * row per goal, compact: a thin bar for the value, a tick across it for the goal, and quiet
 * bands behind it for poor, fair and good, darker where it is poor. The figures beside the name
 * say it in words, so neither the bands nor a colour has to. In forced colours, which drop every
 * wash, the track keeps an edge, the goal is a tick in the text colour and each band ends in a
 * thin line.
 *
 * Each row keeps its own scale (goals of different size stand together); name the list with an
 * `aria-label`. Plain markup and server-safe.
 */
export function Bullet({
  data,
  format,
  locale,
  of,
  ofTarget,
  tone = "neutral",
  drawIn = true,
  className,
  ...props
}: BulletProps) {
  return (
    <ul
      data-slot="bullet"
      className={cn("@container flex min-w-0 flex-col gap-5", className)}
      {...props}
    >
      {data.map((item, index) => {
        const options = item.format ?? format;
        // With a locale of its own the figures are written here; without one a client leaf
        // writes them in the provider's, which this server-safe file cannot read.
        const numbers = locale === undefined ? null : chartFormat(locale, options);
        const written = (value: number) =>
          numbers ? numbers.value(value) : <LocalizedNumber value={value} options={options} />;
        // A tenth past the largest amount, so a goal at the end of the scale still shows whole.
        // An amount that is no number (`NaN`) takes no part in the scale and stands at its start.
        const amounts = [item.value, item.target ?? 0, ...(item.bands ?? [])].filter(
          Number.isFinite,
        );
        const end =
          item.max ??
          valueAxis([0, Math.max(0, ...amounts) * 1.1], {
            count: 4,
          }).domain[1];
        const domain: [number, number] = [0, end > 0 ? end : 1];
        const at = (amount: number) =>
          Number.isFinite(amount) ? Math.min(1, Math.max(0, share(amount, domain))) : 0;
        // A value that is written as its goal is has reached it: „5,0 von 5,0 · 100 % vom Ziel“.
        // Whether two are written the same is the same in every language, but in a short form, which
        // `farApart` leaves to the numbers.
        const reading = numbers ?? chartFormat(undefined, options);
        const reached = !item.target
          ? null
          : farApart(reading, item.value, item.target) === 0
            ? 1
            : item.value / item.target;
        return (
          <li
            key={item.key ?? item.name}
            data-slot="bullet-item"
            // Narrow, the figures go under the name rather than cutting it short.
            className="grid grid-cols-1 items-baseline gap-x-4 gap-y-1 text-control @[26rem]:grid-cols-[minmax(0,1fr)_auto] @[26rem]:gap-y-2"
          >
            <span className="min-w-0 truncate text-fg-body">{item.name}</span>
            <span className="whitespace-nowrap tabular-nums @[26rem]:text-right">
              <span className="text-fg">{written(item.value)}</span>
              {item.target !== undefined && (
                <span className="text-fg-muted">
                  {" "}
                  {of ?? <Localized ns="charts" name="of" />} {written(item.target)}
                  {reached !== null && (
                    <>
                      {" · "}
                      {numbers ? (
                        numbers.share(reached)
                      ) : (
                        <LocalizedNumber value={reached} options={shareOptions} />
                      )}{" "}
                      {ofTarget ?? <Localized ns="charts" name="ofTarget" />}
                    </>
                  )}
                </span>
              )}
            </span>

            {/* The scale runs 4px inside the track's ends, so the value's round cap sits in the
                track's round end, centred on the same point (Justin, 2026-11-21). */}
            <span aria-hidden className="relative col-span-full block h-3">
              {/* The bands: one quiet track, the poor and fair stretches a step darker, each
                  ending round. Cut by `clip-path` to where they end on the inset scale. */}
              <span className={cn("absolute inset-0 overflow-hidden rounded-full bg-fg/5", track)}>
                {item.bands && (
                  <>
                    <span
                      className={cn("absolute inset-0 bg-fg/8", band)}
                      style={bandStyle(at(item.bands[1]))}
                    />
                    <span
                      className={cn("absolute inset-0 bg-fg/10", band)}
                      style={bandStyle(at(item.bands[0]))}
                    />
                  </>
                )}
              </span>
              {/* The value: a thinner bar in the middle of the track. */}
              <span className="absolute inset-x-1 top-1/2 block h-1 -translate-y-1/2 overflow-hidden rounded-full">
                <span
                  className={cn(
                    "absolute inset-0 block",
                    troughFill,
                    "transition-[translate] spring-glide motion-reduce:transition-none",
                    tone === "accent" ? "bg-accent" : "bg-fg",
                    drawIn && "chart-grow",
                  )}
                  style={
                    { ...fillStyle(at(item.value)), "--chart-grow-index": index } as CSSProperties
                  }
                />
              </span>
              {/* The goal: a tick across the track, taller than it. */}
              {item.target !== undefined && (
                <span className="absolute inset-x-1 inset-y-0">
                  <span className={lane} style={laneAt(at(item.target))}>
                    <span className="absolute -top-1 right-0 -bottom-1 w-0.5 translate-x-1/2 rounded-full bg-fg forced-colors:bg-[CanvasText]" />
                  </span>
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * How far from the track's right end a band that reaches `at` of the scale stops. The scale
 * runs 4px inside the track's ends.
 */
function bandInset(at: number) {
  return `calc(4px + ${Math.round((1 - at) * 10000) / 10000} * (100% - 8px))`;
}

/**
 * A band that ends at `at` of the scale: cut there, its end round like the track's (Justin,
 * 2026-11-21). `--band-end` is the same distance for forced colours (`band`).
 */
function bandStyle(at: number): CSSProperties {
  const inset = bandInset(at);
  return { clipPath: `inset(0 ${inset} 0 0 round 999px)`, "--band-end": inset } as CSSProperties;
}
