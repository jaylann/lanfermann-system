"use client";

import { AiMagicIcon, AlertCircleIcon, ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import {
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

import { Badge } from "@/components/badge/badge";
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/popover/popover";
import { RelativeTime, type RelativeTimeProps } from "@/components/relative-time/relative-time";
import { Shimmer } from "@/components/shimmer/shimmer";
import { Skeleton } from "@/components/skeleton/skeleton";
import type { SeriesColor } from "@/internal/chart/series-color";
import { forcedInk } from "@/internal/forced-colors";
import { cn } from "@/lib/cn";
import { Localized, LocalizedSentence } from "@/locale/localized";

import { unitDelays, unitsOf, type WrittenUnit } from "./written-units";

/**
 * What stands before a callout's words. One of: a symbol, a picture (an avatar, a logo, a
 * post's thumbnail), the arrow a `StatChange` draws, or anything else of that size.
 */
export type WrittenMark =
  | { icon: IconSvgElement }
  | { image: string; alt?: string; shape?: "round" | "square" }
  | { trend: "up" | "flat" | "down" }
  | { node: ReactNode };

/**
 * A callout's colour: neutral, the accent, a status, or a series colour of the charts (a
 * number, or `"muted"`), so a callout can match the line it speaks of. The part gives a colour
 * no meaning: whether green is "does well" is the page's to say, and to say in `label`.
 */
export type WrittenColor =
  "neutral" | "accent" | "info" | "success" | "warning" | "danger" | SeriesColor;

/** What is set off in the text: any combination of a mark, words and a colour. */
export type WrittenCallout = {
  /** The words. With a mark they may be left out. */
  text?: string;
  /** What stands before the words. */
  mark?: WrittenMark;
  /** Neutral unless given. */
  color?: WrittenColor;
  /** A figure: its digits are as wide as each other, as on a `Stat`. */
  numeric?: boolean;
  /** What the colour or the mark says, for those who do not see it: „Gut“, „Schwach“. */
  label?: string;
  /**
   * What opens over the callout on hover, on focus and on a tap: a short explanation
   * („Üblich ist …“), or anything a small sheet may hold (a post's preview, a few keys).
   */
  detail?: ReactNode;
  /** The detail stands open from the start: a hint on a first visit. */
  detailDefaultOpen?: boolean;
  /** Where the callout leads: the post, the channel. It is a link then. */
  href?: string;
  /** With `href`: where the link opens (`"_blank"` for a new tab). */
  target?: string;
  /** What a press does (filter the page to this channel, open the post). It is a button then. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
};

/** One part of a paragraph: running text, or a callout. */
export type WrittenPart = string | WrittenCallout;

const colorName = (color: WrittenColor | undefined): string =>
  color === undefined
    ? "neutral"
    : typeof color === "number" || color === "muted"
      ? `series-${color}`
      : color;

function Mark({ mark }: { mark: WrittenMark }) {
  if ("icon" in mark) {
    return (
      <span data-slot="written-callout-mark" data-mark="icon" aria-hidden>
        <Icon icon={mark.icon} stroke={1.4} className={forcedInk} />
      </span>
    );
  }
  if ("image" in mark) {
    return (
      <span data-slot="written-callout-mark" data-mark="image" data-shape={mark.shape ?? "round"}>
        <img src={mark.image} alt={mark.alt ?? ""} />
      </span>
    );
  }
  if ("trend" in mark) {
    return (
      <span data-slot="written-callout-mark" data-mark="trend" data-trend={mark.trend} aria-hidden>
        <Icon icon={ArrowUpRight01Icon} stroke={2} className={forcedInk} />
      </span>
    );
  }
  return (
    <span data-slot="written-callout-mark" data-mark="node">
      {mark.node}
    </span>
  );
}

function Callout({ part, style }: { part: WrittenCallout; style: CSSProperties }) {
  const said =
    part.label ??
    (part.mark !== undefined && "trend" in part.mark ? (
      <Localized ns="stat" name={part.mark.trend} />
    ) : undefined);
  const inside = (
    <>
      <span data-slot="written-callout-ground" aria-hidden />
      {part.mark === undefined ? null : <Mark mark={part.mark} />}
      {said === undefined ? null : <span className="sr-only">{said}: </span>}
      {part.text === undefined ? null : (
        <span
          data-slot="written-callout-text"
          className={part.numeric ? "tabular-nums" : undefined}
        >
          {part.text}
        </span>
      )}
    </>
  );
  const shared = {
    "data-slot": "written-callout",
    "data-unit": "callout",
    "data-color": colorName(part.color),
    style,
  } as const;
  // What it is follows from what it does: a link leads, a button acts or opens, a span is read.
  const face =
    part.href !== undefined ? (
      <a
        href={part.href}
        target={part.target}
        rel={part.target === "_blank" ? "noreferrer" : undefined}
        onClick={part.onClick}
        {...shared}
      >
        {inside}
      </a>
    ) : part.onClick !== undefined || part.detail !== undefined ? (
      <button type="button" onClick={part.onClick} className="touch-target" {...shared}>
        {inside}
      </button>
    ) : (
      <span {...shared}>{inside}</span>
    );
  if (part.detail === undefined) return face;
  return (
    <Popover defaultOpen={part.detailDefaultOpen}>
      <PopoverTrigger
        openOnHover
        delay={120}
        closeDelay={80}
        nativeButton={part.href === undefined}
        render={face}
      />
      <PopoverContent
        side="top"
        sideOffset={6}
        // The sheet is named by what it explains.
        aria-label={part.text ?? part.label}
        className="w-auto max-w-72 gap-1 p-3 text-sm"
      >
        {part.detail}
      </PopoverContent>
    </Popover>
  );
}

const sizes = {
  body: "gap-3 text-base text-fg-body",
  lead: "gap-4 text-lg leading-[1.55] tracking-[-0.006em] text-fg",
} as const;

export type WrittenTextProps = Omit<ComponentProps<"div">, "children"> & {
  /** The text: paragraphs of parts, each part running text or a callout. */
  paragraphs: readonly (readonly WrittenPart[])[];
  /**
   * Written in when it appears (the default): its words and callouts fade in one after
   * another, where they will stand. `false` for a text the reader has seen before.
   */
  writeIn?: boolean;
  /**
   * `lead` (the default) is a step larger and in the strong text colour: the summary of a
   * page. `body` is running text.
   */
  size?: "body" | "lead";
};

/**
 * A text someone wrote from the numbers, with what matters set off in it as callouts: a form,
 * a time, a figure, a channel, a person. Write it as a few short paragraphs, and set off only
 * what the reader should take away: three or four callouts to a paragraph at most.
 *
 * It is written in when it appears. The whole text is in the page from the start (for a
 * server, for assistive tech, without a script); only its opacity is held back, so no word
 * moves. Under reduced motion it stands at once. To write a new text in again, give it a new
 * `key`.
 */
export function WrittenText({
  paragraphs,
  writeIn = true,
  size = "lead",
  className,
  ...props
}: WrittenTextProps) {
  const root = useRef<HTMLDivElement>(null);
  const lines = useMemo(
    () => paragraphs.map((parts, paragraph) => unitsOf(parts, paragraph)),
    [paragraphs],
  );
  const delays = useMemo(() => unitDelays(lines.flat()), [lines]);
  const count = delays.length;
  const end = delays.at(-1) ?? 0;

  useLayoutEffect(() => {
    const box = root.current;
    if (!box || !writeIn || count === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Everything stands at nothing before anyone sees it, then is let go.
    box.setAttribute("data-writing", "hold");
    void box.offsetHeight;
    box.setAttribute("data-writing", "run");
    // Once the last unit has landed, the text is plain again.
    const timer = window.setTimeout(() => box.removeAttribute("data-writing"), end + 1400);
    return () => {
      window.clearTimeout(timer);
      box.removeAttribute("data-writing");
    };
  }, [writeIn, count, end]);

  let place = 0;
  const draw = (unit: WrittenUnit, parts: readonly WrittenPart[]) => {
    const style = { "--at": delays[place++] ?? 0 } as CSSProperties;
    if (unit.kind === "word") {
      return (
        <span key={unit.key} data-unit="word" style={style}>
          {unit.text}
        </span>
      );
    }
    const part = parts[unit.part];
    if (part === undefined || typeof part === "string") return null;
    return <Callout key={unit.key} part={part} style={style} />;
  };

  return (
    <div
      ref={root}
      data-slot="written-text"
      className={cn("flex flex-col text-pretty", sizes[size], className)}
      {...props}
    >
      {lines.map((line, paragraph) => (
        // Paragraphs have no identity but their place.
        <p key={paragraph}>{line.map((unit) => draw(unit, paragraphs[paragraph] ?? []))}</p>
      ))}
    </div>
  );
}

export type WrittenSummaryProps = Omit<ComponentProps<"section">, "title"> & {
  /** What the text is about, as the card's name: „Was funktioniert“. */
  title: ReactNode;
  /**
   * The title's level in the page's outline: 3 (the default) under a level 2 heading, 2 beside
   * cards that head with one. It sets the tag; the title looks the same at every level.
   */
  level?: 2 | 3 | 4;
  /**
   * `written` (the default) shows the text. `writing`: a run is going on. `empty`: none yet,
   * and the children say why („Ab fünf Beiträgen“). `stale`: written before the latest
   * numbers; the text still stands. `failed`: the children say what went wrong.
   */
  state?: "written" | "writing" | "empty" | "stale" | "failed";
  /** At the end of the head: write it again. */
  actions?: ReactNode;
  /** Under the text: where it came from, a `WrittenProvenance`. */
  footer?: ReactNode;
  /** What a run in progress says: „Wird geschrieben“ unless given. */
  writingLabel?: ReactNode;
};

/**
 * The card around a written text: its name, a way to have it written again, the text, and
 * under it where the text came from. It also carries the states a written text has before and
 * after it is there: being written, none yet, out of date, failed.
 */
export function WrittenSummary({
  title,
  level = 3,
  state = "written",
  actions,
  footer,
  writingLabel,
  className,
  children,
  ...props
}: WrittenSummaryProps) {
  const name = useId();
  const Title = `h${level}` as const;
  return (
    <section
      data-slot="written-summary"
      data-state={state}
      aria-labelledby={name}
      aria-busy={state === "writing" ? true : undefined}
      className={cn("flex flex-col rounded-xl bg-surface depth-card", className)}
      {...props}
    >
      <header
        data-slot="written-summary-head"
        className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 pt-4"
      >
        <Title id={name} className="text-control font-semibold text-fg">
          {title}
        </Title>
        {actions}
      </header>
      <div data-slot="written-summary-body" className="px-6 pt-2 pb-6">
        {state === "writing" ? (
          <div className="flex flex-col gap-3">
            <p role="status" className="text-control">
              <Shimmer>{writingLabel ?? <Localized ns="writtenSummary" name="writing" />}</Shimmer>
            </p>
            <div aria-hidden className="flex flex-col text-lg leading-[1.55]">
              <Skeleton className="w-full" />
              <Skeleton className="w-11/12" />
              <Skeleton className="w-3/5" />
            </div>
          </div>
        ) : state === "empty" ? (
          <p className="text-fg-muted">{children}</p>
        ) : state === "failed" ? (
          <p role="alert" className="flex items-start gap-2 text-danger">
            <Icon icon={AlertCircleIcon} size={18} className={cn("mt-0.5 shrink-0", forcedInk)} />
            <span>{children}</span>
          </p>
        ) : (
          children
        )}
      </div>
      {footer === undefined ? null : (
        <footer
          data-slot="written-summary-foot"
          className="rounded-b-xl border-t border-hairline bg-well px-6 py-3"
        >
          {footer}
        </footer>
      )}
    </section>
  );
}

const between = (
  <span aria-hidden className="text-fg-muted/60">
    ·
  </span>
);

export type WrittenProvenanceProps = ComponentProps<"div"> & {
  /** Who wrote it: „Claude“, a person's name. */
  by: string;
  /** Written by a model: its mark stands before the name. */
  ai?: boolean;
  /** When it was written. */
  at?: RelativeTimeProps["value"];
  /** The moment to count from, where the page was rendered once (`RelativeTime`). */
  now?: RelativeTimeProps["now"];
  /** Written before the latest numbers: says so („Vor den neuesten Zahlen“ unless given). */
  stale?: boolean | string;
  /** At the end of the line: write it again. */
  action?: ReactNode;
};

/**
 * Where a written text came from: who wrote it, when, and as its children from what and what
 * it covers („aus 111 Beiträgen, 18. Nov. bis 17. Dez.“). It belongs under every text a model
 * wrote: the reader should know that it did, and from which numbers.
 */
export function WrittenProvenance({
  by,
  ai = false,
  at,
  now,
  stale = false,
  action,
  className,
  children,
  ...props
}: WrittenProvenanceProps) {
  return (
    <div
      data-slot="written-provenance"
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-fg-muted",
        className,
      )}
      {...props}
    >
      <p className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
        {ai ? (
          <span
            data-slot="written-provenance-mark"
            aria-hidden
            className="inline-flex shrink-0 items-center justify-center text-accent"
          >
            <Icon icon={AiMagicIcon} size={14} className={forcedInk} />
          </span>
        ) : null}
        <span>
          <LocalizedSentence ns="writtenSummary" name="writtenBy" args={[by]} />
        </span>
        {at === undefined ? null : (
          <>
            {between}
            <RelativeTime value={at} now={now} />
          </>
        )}
        {children === undefined || children === null ? null : (
          <>
            {between}
            <span>{children}</span>
          </>
        )}
      </p>
      {stale === false && action === undefined ? null : (
        <div className="flex items-center gap-3">
          {stale === false ? null : (
            <Badge tone="warning" dot>
              {typeof stale === "string" ? stale : <Localized ns="writtenSummary" name="stale" />}
            </Badge>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
