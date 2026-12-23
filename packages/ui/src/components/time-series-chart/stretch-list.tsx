import type { MouseEvent } from "react";

import { Link } from "@/components/link/link";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/popover/popover";
import type { Beyond } from "@/internal/chart/group";
import type { ChartStretch } from "@/internal/chart/stretches";
import { plainPress } from "@/internal/link-click";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { signOf } from "./lane-figure";
import { stretchChip, StretchFace } from "./stretch-marks";

/** A chart that has a part in a stretch, by its name, and how much. */
export type StretchPart = { id: string; name: string; beyond: Beyond };

/** A stretch as the list writes it. */
export type ListedStretch = {
  index: number;
  own: ChartStretch;
  /** Its days, „4. bis 19. März“. */
  days: string;
  /**
   * The charts that have a part in it, the one that moved the most first; left out until the charts
   * have named their days.
   */
  parts?: readonly StretchPart[];
  /** No chart has both a value and what is usual in it. */
  unknown?: boolean;
  /** Its last days are still being counted. */
  counting?: boolean;
};

export type OnStretchClick = (stretch: ChartStretch, event: MouseEvent<HTMLAnchorElement>) => void;

/** The most charts a row names by itself; the others open from it. */
const NAMED = 3;

/** How much is beyond the usual, always with its sign. */
export function BeyondFigure({ beyond, className }: { beyond: Beyond; className?: string }) {
  const { messages } = useLocale();
  const { amount, text, tone, masked } = beyond;
  return (
    <span className={cn("whitespace-nowrap tabular-nums", tone, className)}>
      {masked ? (
        <>
          {signOf(amount)}
          <MaskedValue unit={masked} />
          <span className="sr-only">{messages.masked.hidden}</span>
        </>
      ) : (
        text
      )}
    </span>
  );
}

/** Which charts, and by how much. */
function Parts({
  stretch: { parts, unknown, counting },
  bare,
  className,
}: {
  stretch: ListedStretch;
  /** Without the name, in a group of one chart. */
  bare: boolean;
  className?: string;
}) {
  const { messages } = useLocale();
  const { countUnknown, asUsual } = messages.charts;
  if (!parts?.length)
    return (
      <span className={cn("text-fg-muted", className)}>
        {/* A line of its own height until the charts have told. */}
        {parts ? (unknown ? countUnknown : asUsual) : "\u200b"}
      </span>
    );
  // One that is left over is named rather than counted: „und 1 weiterer“ is as long as most names.
  const named = parts.length === NAMED + 1 ? parts : parts.slice(0, NAMED);
  const rest = parts.slice(named.length);
  return (
    <span className={cn("flex flex-wrap items-baseline gap-x-3", className)}>
      {counting && <span className="-mr-1.5 text-fg-muted">{messages.charts.soFar}</span>}
      {named.map(({ id, name, beyond }, order) => (
        <span key={id} className={order === 0 ? "font-medium text-fg" : "text-fg-muted"}>
          {!bare && `${name} `}
          {/* In a line of words its digits stand as theirs do; in a column they are aligned. */}
          <BeyondFigure beyond={beyond} className={cn(!bare && "proportional-nums")} />
        </span>
      ))}
      {rest.length > 0 && (
        <Popover>
          <PopoverTrigger className="touch-target relative cursor-pointer rounded-xs whitespace-nowrap text-fg-muted underline decoration-line underline-offset-[0.25em] transition-colors spring-snap hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            {messages.charts.andOthers(rest.length)}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto min-w-48 p-3">
            <ul className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1.5 text-sm">
              {rest.map(({ id, name, beyond }) => (
                <li key={id} className="col-span-full grid grid-cols-subgrid items-baseline">
                  <span className="text-fg">{name}</span>
                  <BeyondFigure beyond={beyond} className="justify-self-end" />
                </li>
              ))}
            </ul>
          </PopoverContent>
        </Popover>
      )}
    </span>
  );
}

/** What happened, whole and on as many lines as it takes; a link where it leads somewhere. */
function Words({ stretch, onClick }: { stretch: ChartStretch; onClick?: OnStretchClick }) {
  const { messages } = useLocale();
  const { label, href } = stretch;
  if (label === undefined)
    return <span className="text-fg-muted">{messages.charts.nothingNoted}</span>;
  if (href === undefined) return <span className="text-fg">{label}</span>;
  return (
    <Link
      href={href}
      variant="quiet"
      className="text-fg decoration-line hover:decoration-current"
      onClick={onClick && ((event) => plainPress(event) && onClick(stretch, event))}
    >
      {label}
    </Link>
  );
}

/**
 * The stretches in words, under the lanes: the chip that stands over the plots, its days, which
 * charts moved and by how much, and what happened. Pointing at a row, or at its key, reads the
 * stretch in every lane; pressing the key keeps it.
 */
export function StretchList({
  stretches,
  lit,
  pressed,
  bare,
  long,
  onPress,
  onStretchClick,
  className,
}: {
  stretches: readonly ListedStretch[];
  /** The one being read, and the one that stays, by their place in the caller's list. */
  lit: number | null;
  pressed: number | null;
  bare: boolean;
  /** The days have their year. */
  long: boolean;
  onPress: (index: number) => void;
  onStretchClick?: OnStretchClick;
  className?: string;
}) {
  const { messages } = useLocale();
  return (
    <ol
      data-slot="time-series-chart-stretches"
      aria-label={messages.charts.stretches}
      className={cn(
        "@container/stretches touch-row min-w-0 cursor-auto touch-auto text-sm select-text",
        className,
      )}
    >
      {stretches.map((stretch) => {
        const { index, own, days } = stretch;
        return (
          <li
            key={index}
            data-stretch={index}
            className={cn(
              "grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-0.5 border-t border-hairline py-2",
              long ? "[--days:14.5rem]" : "[--days:10rem]",
              bare
                ? "@3xl/stretches:grid-cols-[auto_var(--days)_8rem_minmax(0,1fr)]"
                : "@3xl/stretches:grid-cols-[auto_var(--days)_minmax(0,1fr)_minmax(0,1.2fr)]",
            )}
          >
            {/* On the middle of the first line, however many there are. */}
            <span className="flex h-5 -translate-y-px items-center self-start">
              <button
                type="button"
                aria-pressed={pressed === index}
                aria-label={days}
                data-lit={lit === index || undefined}
                onClick={() => onPress(index)}
                className={cn(
                  stretchChip(lit === index),
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                )}
              >
                <StretchFace stretch={own} />
              </button>
            </span>
            <span className="whitespace-nowrap text-fg-muted">{days}</span>
            <Parts
              stretch={stretch}
              bare={bare}
              className="col-start-2 @3xl/stretches:col-start-3 @3xl/stretches:row-start-1 @3xl/stretches:pr-4"
            />
            <span className="col-start-2 @3xl/stretches:col-start-4 @3xl/stretches:row-start-1">
              <Words stretch={own} onClick={onStretchClick} />
            </span>
          </li>
        );
      })}
    </ol>
  );
}
