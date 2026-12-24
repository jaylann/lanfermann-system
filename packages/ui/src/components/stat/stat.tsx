import type { useRender } from "@base-ui/react/use-render";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import type { ComponentProps, ReactNode } from "react";

import { FirstLine } from "@/components/first-line/first-line";
import { Icon } from "@/components/icon/icon";
import { Masked } from "@/components/masked/masked";
import { Skeleton } from "@/components/skeleton/skeleton";
import { drawn } from "@/internal/drawn";
import { renderAs } from "@/internal/render-as";
import { ruleTop } from "@/internal/rule";
import { cn } from "@/lib/cn";
import { Localized } from "@/locale/localized";

export type StatGroupProps = ComponentProps<"div"> & {
  /**
   * `ruled` (the default) stands the figures in one row with hairlines between them. On an app's
   * page put the row in a `Card`: the figures share the one card (Justin, 2026-11-19). On the
   * ground a 2px rule opens it. `cards` puts each figure on a card of its own.
   *
   * `compact` is for a narrow place, a pane or a drawer, where a row would stack its figures one
   * under the other: smaller figures, each on the well, two to a row. Set `--stat-columns` for
   * another number (`className="[--stat-columns:3]"`). There a label or a value too long for its
   * tile wraps; a figure that needs the whole row takes `className="col-span-2"`.
   */
  variant?: "ruled" | "cards" | "compact";
};

/**
 * A row of figures: what a dashboard shows first. They take the width there is and wrap; on a
 * phone they stand two by two. Put `Stat`s inside.
 */
export function StatGroup({ variant = "ruled", className, children, ...props }: StatGroupProps) {
  return (
    <div
      data-slot="stat-group"
      data-variant={variant}
      className={cn(
        "group/stats",
        variant === "ruled" && ruleTop,
        // In a card the card's edge opens the row, as it does a table's.
        variant === "ruled" && "in-data-[slot=card]:border-t-0 in-data-[slot=card]:before:hidden",
        className,
      )}
      {...props}
    >
      {/* The grid clips: the hairline before the first figure of each line, and above the
          figures of the first line, falls outside it. So the dividers stand only between. */}
      <div
        className={cn(
          "grid",
          variant === "compact"
            ? "grid-cols-[repeat(var(--stat-columns,2),minmax(0,1fr))] gap-2"
            : "grid-cols-[repeat(auto-fit,minmax(min(100%,10.5rem),1fr))] max-sm:grid-cols-2",
          variant === "ruled" && "overflow-clip",
          variant === "cards" && "gap-3",
        )}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * One figure: what it is (`StatLabel`), the figure (`StatValue`), and how it changed
 * (`StatChange`). A `Meter` placed after the value shows usage against a limit, a `Sparkline`
 * the way the figure came.
 *
 * A figure is read, not operated: flat, casting no shadow. Several stand in a `StatGroup`.
 * Server-safe; the value may be a `RollingNumber`, which rolls when the figure changes on screen.
 */
export function Stat({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="stat"
      className={cn(
        "flex min-w-0 flex-col gap-1 [&>[data-slot=meter]]:mt-2 [&>[data-slot=sparkline]]:mt-2",
        // In a ruled row: a hairline before and above, of which the grid shows only the inner.
        "group-data-[variant=ruled]/stats:-mt-px group-data-[variant=ruled]/stats:-ml-px group-data-[variant=ruled]/stats:border-t group-data-[variant=ruled]/stats:border-l group-data-[variant=ruled]/stats:border-hairline group-data-[variant=ruled]/stats:px-5 group-data-[variant=ruled]/stats:py-4 max-sm:group-data-[variant=ruled]/stats:px-4",
        "group-data-[variant=cards]/stats:rounded-xl group-data-[variant=cards]/stats:bg-surface group-data-[variant=cards]/stats:px-5 group-data-[variant=cards]/stats:py-4 group-data-[variant=cards]/stats:depth-card",
        // Compact: each figure on the well, the recessed strip of a card's footer. Read, so flat.
        "group-data-[variant=compact]/stats:rounded-lg group-data-[variant=compact]/stats:bg-well group-data-[variant=compact]/stats:px-3 group-data-[variant=compact]/stats:py-2.5",
        className,
      )}
      {...props}
    />
  );
}

/**
 * In a compact group's narrow tiles, words wrap rather than run out of the tile or be cut. A word
 * longer than its tile is hyphenated where the page names its language (`lang`), and broken
 * anywhere only where it does not.
 */
const compactWrap =
  "group-data-[variant=compact]/stats:whitespace-normal group-data-[variant=compact]/stats:break-words group-data-[variant=compact]/stats:hyphens-auto";

export type StatLabelProps = ComponentProps<"p"> & {
  /**
   * Before the words: the mark of where the figure comes from (a service's symbol, a series'
   * colour), about 14px, or an `IconTile size="xs"`, 22px. A tile stands out of the line a little
   * above and below and leaves the figure where it is. It is decoration to assistive tech
   * unless it carries a name of its own.
   */
  mark?: ReactNode;
};

/**
 * What the figure is, in a few words: „Umsatz im November“. It stays on one line, cut short where
 * the column is narrower; in a compact group, whose tiles are narrow, it wraps instead.
 */
export function StatLabel({ mark, className, children, ...props }: StatLabelProps) {
  const marked = drawn(mark);
  return (
    <p
      data-slot="stat-label"
      className={cn(
        "text-sm text-fg-muted",
        // With a mark only the words are cut short: a tile's edge and shadow reach past the line.
        marked ? "flex min-w-0 items-start gap-1.5 whitespace-nowrap" : "truncate",
        compactWrap,
        className,
      )}
      {...props}
    >
      {marked ? (
        <>
          {/* On the first line of a label that wraps. */}
          <FirstLine data-slot="stat-label-mark">{mark}</FirstLine>
          <span className={cn("min-w-0 truncate", compactWrap)}>{children}</span>
        </>
      ) : (
        children
      )}
    </p>
  );
}

export type StatValueProps = ComponentProps<"p"> & {
  /**
   * What the figure is a part of, with its word: „von 7“. It stands after the figure, smaller
   * and muted, so „2 von 7“ reads as one fact with the 2 as what counts.
   */
  total?: ReactNode;
  /**
   * While the figure is on its way: a placeholder about four digits wide in the figure's own
   * line, so the row is as tall while it waits as when the figure has come. It breathes as a
   * `Skeleton` does (with its group, inside a `SkeletonGroup`), shows only after a fifth of a
   * second, and assistive tech hears „Wird geladen“, unless a `SkeletonGroup` around it already
   * says what is being waited for. The children are not drawn meanwhile.
   */
  loading?: boolean;
  /**
   * Whether the figure is hidden, for a figure written as text: glyphs stand in its place, and
   * it is not on the page (`Masked`). Give it, `true` or `false`, and it wins over a
   * `MaskProvider`. A `RollingNumber` inside needs none of this: it takes `masked` itself, or
   * follows the provider, and turns its own digits into the glyphs.
   */
  masked?: boolean;
  /** What stays after the glyphs of a masked figure: its unit („ €“, with its space). */
  maskedUnit?: ReactNode;
};

/**
 * The figure, large and in tabular digits. Plain text, or a `RollingNumber`. It never breaks: a
 * figure split over two lines reads as two. Only in a compact group's narrow tiles does a long
 * one (words such as „keine Messwerte“) wrap, rather than run out of its tile; keep a number
 * with its unit there by a no-break space (`184&nbsp;ms`), as `Intl` writes it. Until it is
 * known, `loading`.
 */
export function StatValue({
  total,
  loading = false,
  masked,
  maskedUnit,
  className,
  children,
  ...props
}: StatValueProps) {
  return (
    <p
      data-slot="stat-value"
      data-loading={loading ? "" : undefined}
      className={cn(
        "text-xl font-medium whitespace-nowrap text-fg tabular-nums",
        "group-data-[variant=compact]/stats:text-lg",
        // A little too wide for its half of a small phone, a rolling figure draws together rather than
        // run over the rule beside it.
        "**:data-[slot=rolling-number]:min-w-0",
        compactWrap,
        className,
      )}
      {...props}
    >
      {loading ? (
        <>
          {/* One line of the figure's own type high (`1lh`), so nothing moves when it comes.
              It waits a fifth of a second, as a `SkeletonGroup` does, then breathes, unless it
              stands in a group: there it takes the group's light (a breathing group's selector
              for its shapes outranks `animate-none`). */}
          <span
            data-slot="stat-value-placeholder"
            aria-hidden
            className="inline-block w-[4ch] align-top transition-opacity delay-200 spring-snap starting:opacity-0"
          >
            <Skeleton className="animate-breathe in-data-[slot=skeleton-group]:animate-none" />
          </span>
          {/* Not inside a `SkeletonGroup`: the group says once what is being waited for, not
              each of its figures again. */}
          <span
            data-slot="stat-value-loading"
            className="sr-only in-data-[slot=skeleton-group]:hidden"
          >
            <Localized ns="stat" name="loading" />
          </span>
        </>
      ) : masked === undefined ? (
        children
      ) : (
        <Masked masked={masked} unit={maskedUnit}>
          {children}
        </Masked>
      )}
      {total !== undefined && (
        <span data-slot="stat-value-total" className="ms-1.5 text-base font-normal text-fg-muted">
          {total}
        </span>
      )}
    </p>
  );
}

/** Which way the figure moved. */
export type StatTrend = "up" | "down" | "flat";

const turn: Record<StatTrend, string> = { up: "rotate-0", flat: "rotate-45", down: "rotate-90" };

const toneClass = {
  positive: "text-success",
  negative: "text-danger",
  neutral: "text-fg-muted",
} as const;

export type StatChangeProps = useRender.ComponentProps<"p"> & {
  trend: StatTrend;
  /**
   * Whether the change is good news, which only the caller knows: more revenue is, more
   * cancellations are not. `neutral` (the default) says neither.
   */
  tone?: keyof typeof toneClass;
  /** After the amount, quieter: „gegenüber dem Vormonat“. */
  context?: ReactNode;
  /** What assistive tech hears before the amount, where the arrow says it to the eye. */
  trendLabels?: Partial<Record<StatTrend, string>>;
};

/**
 * How the figure changed: an arrow, the amount in the colour of its tone, and what it is
 * compared with („+12 %“ „gegenüber dem Vormonat“). The arrow and the colour never carry it
 * alone: assistive tech hears „Gestiegen“ or „Gesunken“ first, and the amount has its sign.
 *
 * When the trend turns, the arrow turns with it. Where the figure changes while it is on screen,
 * give the amount as a `RollingNumber` (`{ style: "percent", signDisplay: "exceptZero" }`), as
 * the `StatValue` takes one: it rolls to the new amount and its sign turns over.
 *
 * The amount is written as the figure changes: „+12 %“ for a count, „+15“ for a score out of a
 * hundred, whose percent a reader would take for points. Say the unit of such a bare amount to
 * assistive tech: `+15<span className="sr-only"> Punkte</span>`.
 *
 * In a row aligned by its text (`items-baseline`) it stands on the amount's line.
 *
 * It is a paragraph. Inside a control, where a paragraph may not stand (the tab of a
 * `StatTab`, a button, a link), hand it the element to be: `render={<span />}`.
 */
export function StatChange({
  trend,
  tone = "neutral",
  context,
  trendLabels,
  render,
  className,
  children,
  ...props
}: StatChangeProps) {
  const parts = (
    <>
      {/* The first item gives the row its baseline, and an arrow alone would give its own foot:
          a space centred with it, kept and without a width, gives that of the amount. The box
          stays as high as the arrow, so the space makes no line taller. No zero-width character:
          written as an escape its class is lost in the build (class-sources.test.ts), and as
          itself it would be copied or read along. */}
      <span
        aria-hidden
        data-slot="stat-change-arrow"
        className="flex h-3.5 shrink-0 items-center before:w-0 before:whitespace-pre before:content-['_']"
      >
        <Icon
          icon={ArrowUpRight01Icon}
          size={14}
          stroke={1.75}
          className={cn(
            // It turns on `seat`; its colour eases on `settle` (a colour cannot bounce).
            "shrink-0 [transition:rotate_var(--transition-duration-spring-seat)_var(--ease-spring-seat),color_var(--transition-duration-spring-settle)_var(--ease-spring-settle)] motion-reduce:[transition:color_var(--transition-duration-spring-settle)_var(--ease-spring-settle)]",
            turn[trend],
            toneClass[tone],
          )}
        />
      </span>
      <span
        data-slot="stat-change-amount"
        className={cn(
          "shrink-0 font-medium tabular-nums transition-colors spring-settle",
          toneClass[tone],
        )}
      >
        <span className="sr-only">
          {trendLabels?.[trend] ?? <Localized ns="stat" name={trend} />}:{" "}
        </span>
        {children}
      </span>
      {context !== undefined && <span className="text-fg-muted">{context}</span>}
    </>
  );
  return renderAs("p", render, {
    ...props,
    "data-slot": "stat-change",
    "data-trend": trend,
    "data-tone": tone,
    // What it is compared with goes under the amount where the column is narrow, not cut off.
    className: cn("flex min-w-0 flex-wrap items-center gap-x-1 text-sm", className),
    children: parts,
  });
}
