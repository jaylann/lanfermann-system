import { HelpCircleIcon } from "@hugeicons/core-free-icons";
import type { ComponentProps, ReactNode } from "react";

import type { IconSvgElement } from "@/components/icon/icon";
import { drawn } from "@/internal/drawn";
import { LiveList } from "@/internal/live-list";
import { RailMark } from "@/internal/rail-mark";
import { cn } from "@/lib/cn";
import { Localized } from "@/locale/localized";

export type TimelineProps = ComponentProps<"ol"> & {
  /**
   * Where the time of an entry stands. `recent`, the default, puts it at the end of the entry's
   * line: what happened lately, read for what it is. `dated` puts the days before the rail, in a
   * column of their own that is read down the list (on a phone each stands over its entry), and
   * the entries closer together: a year of what was done, read for when it was, and for what came
   * of it (`result`).
   *
   * The column is as wide as „24. Sept.“. For a longer way of writing a day set
   * `[--timeline-dates:6rem]` on the list; one that is still too long wraps. A dated list takes
   * the width of its place.
   */
  variant?: "recent" | "dated";
};

/**
 * What happened lately: quotes sent and accepted, people invited, a payment that failed. A flat
 * list on a hairline rail, newest first, each entry a sentence and its time, drawn the way a
 * `Trace` is (`rail.css`). Entries group under their day with a `TimelineGroup`.
 *
 * Each entry is led by what it is: the avatar of the person who acted, the symbol of an event the
 * system did (a mail sent, an invoice made), the danger mark for a failure, and the plain mark for
 * anything else. Mix them freely in one list; the rail runs straight through all of them.
 *
 * It also says what came of what was done: a year of campaigns, price changes and outages with
 * what each of them brought. There the list is `variant="dated"`, an entry says it in its `result`
 * (a `TimelineResult` with a curve and a figure, a `TimelineVerdict` where there is none), and the
 * ones between two that brought something are folded into a `TimelineRun`. The story
 * `Patterns/What it brought` is the one to copy.
 *
 * An entry that joins a list already on screen opens its room and fades in; what is there when
 * the list first shows does not move (`timeline.css`). Server-safe: the list is markup, and the
 * one frame of script that tells load from later comes with it (`LiveList`).
 *
 * Beside `base.css` its styles are in `charts.css`.
 */
export function Timeline({ variant = "recent", className, ...props }: TimelineProps) {
  const dated = variant === "dated";
  return (
    <LiveList
      data-slot="timeline"
      data-variant={dated ? variant : undefined}
      className={cn(
        "flex flex-col",
        // The lead is an avatar's width for every entry, so the rail runs straight down a list
        // that mixes marks and avatars.
        "[--rail-clear:0.25rem] [--rail-line:1.75rem]",
        dated ? "timeline-dated" : "[--rail-lead:1.5rem]",
        className,
      )}
      {...props}
    />
  );
}

export type TimelineGroupProps = Omit<ComponentProps<"li">, "children"> & {
  /**
   * The day, as people say it: „Heute“, „Gestern“, „Montag, 17. November“. In a dated list the year,
   * where it goes past one.
   */
  label: ReactNode;
  /** The day as a machine reads it (`2026-11-17`), for the `<time>` around the label. */
  dateTime?: string;
  /** Its `TimelineItem`s, newest first. */
  children: ReactNode;
};

/** The entries of one day, under the day's name. */
export function TimelineGroup({
  label,
  dateTime,
  className,
  children,
  ...props
}: TimelineGroupProps) {
  return (
    <li data-slot="timeline-group" className={cn("not-first:mt-4", className)} {...props}>
      <div data-slot="timeline-day" className="flex flex-col gap-1.5">
        <p data-slot="timeline-group-label" className="text-sm font-medium text-fg-muted">
          {dateTime ? <time dateTime={dateTime}>{label}</time> : label}
        </p>
        <ol className="flex flex-col">{children}</ol>
      </div>
    </li>
  );
}

export type TimelineItemProps = Omit<ComponentProps<"li">, "children"> & {
  /**
   * What happened, as a sentence with the names in `<strong>`: „<strong>Anna Weber</strong> hat
   * das Angebot A-2026-0418 angenommen.“ Where the entry opens something, its name as a
   * `Link variant="title"`. Several things on one day stand one under the other, each name in a block
   * of its own (a `<div>` each, or an `<li>` each); on a touch screen each then opens by itself.
   *
   * Left out, nobody wrote anything down for it: it says „Nichts vermerkt“, with a question mark as
   * its symbol. That is for a rise or a fall that was found in the figures and not in the notes.
   */
  children?: ReactNode;
  /**
   * What came of it, right after its last word: a `TimelineResult` with its figure, a
   * `TimelineVerdict` where there is none, or words of your own. What is to stand below the name
   * goes here too, after that: a short list, a second paragraph.
   */
  result?: ReactNode;
  /**
   * Whether what came of it is still open. Its piece of the rail is then dotted. A part of its
   * `result` that is still being counted says so by itself; give it to an entry that shares its days
   * with one that is, since what came of it is just as open.
   */
  incomplete?: boolean;
  /** When, as people read it: „14:32“ within a day, a date after a week. */
  time?: ReactNode;
  /** The moment as a machine reads it (`2026-11-19T14:32`), for the `<time>`. */
  dateTime?: string;
  /** The person who did it: an `Avatar size="sm"`. Without one, the system's mark stands there. */
  avatar?: ReactNode;
  /** A symbol for the kind of event, in place of the disc: a mail, an invoice. */
  icon?: IconSvgElement;
  /**
   * What the symbol says, for assistive tech, where the sentence does not: „Newsletter“, „Störung“.
   */
  iconLabel?: string;
  /** A failure carries the danger symbol in place of the disc. Say it in the sentence as well. */
  tone?: "neutral" | "danger";
};

/** One event: what happened, and when. */
export function TimelineItem({
  avatar,
  icon,
  iconLabel,
  tone = "neutral",
  time,
  dateTime,
  result,
  incomplete = false,
  className,
  children,
  ...props
}: TimelineItemProps) {
  const noted = drawn(children);
  const symbol = icon ?? (noted ? undefined : HelpCircleIcon);
  const lead = avatar ? "avatar" : symbol || tone === "danger" ? "icon" : "mark";
  const said = noted ? (
    children
  ) : (
    <span className="text-fg-muted">
      <Localized ns="charts" name="nothingNoted" />
    </span>
  );
  return (
    <li
      data-slot="timeline-item"
      data-lead={lead}
      data-tone={tone}
      className={cn(
        "touch-entry rail-item has-data-incomplete:rail-item-open",
        lead === "avatar" && "[--rail-mark:1.5rem]",
        className,
      )}
      {...props}
    >
      <div
        data-slot="timeline-entry"
        data-incomplete={incomplete ? "" : undefined}
        className="group/entry grid grid-cols-[var(--rail-lead)_minmax(0,1fr)_auto] gap-x-3 pb-3"
      >
        <span
          data-slot="timeline-lead"
          className="flex h-(--rail-line) items-center justify-center"
        >
          {avatar || (
            <RailMark
              slot="timeline-mark"
              status={tone === "danger" ? "error" : "done"}
              icon={symbol}
              // Down a list of many, the symbols of those with a figure stand out with it.
              className={cn(
                noted &&
                  tone === "neutral" &&
                  "group-has-data-[slot=timeline-result]/entry:[&_svg]:text-fg",
              )}
            />
          )}
        </span>
        {/* The first line stands in the middle of the lead's height. No <p>: it may hold blocks. */}
        <div
          data-slot="timeline-text"
          className="py-[calc((var(--rail-line)-1lh)/2)] text-control text-pretty wrap-anywhere text-fg-body [&_strong]:font-medium [&_strong]:text-fg"
        >
          {drawn(iconLabel) && <span className="sr-only">{iconLabel}: </span>}
          {!drawn(result) ? (
            said
          ) : (
            <>
              <div
                data-slot="timeline-title"
                className="me-2 group-has-data-[slot=timeline-result]/entry:font-medium group-has-data-[slot=timeline-result]/entry:text-fg"
              >
                {said}
              </div>
              {/* A space, so that what is read aloud or copied is two words. */}{" "}
              {/* Smaller than the line, or it would push that apart by half a pixel. */}
              <div data-slot="timeline-outcome" className="text-sm leading-4 text-fg-muted">
                {result}
              </div>
            </>
          )}
        </div>
        {drawn(time) && (
          <time
            data-slot="timeline-time"
            dateTime={dateTime}
            className="py-[calc((var(--rail-line)-1lh)/2)] text-sm whitespace-nowrap text-fg-muted tabular-nums"
          >
            {time}
          </time>
        )}
      </div>
    </li>
  );
}
