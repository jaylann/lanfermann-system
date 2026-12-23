"use client";

import type { ComponentProps, ReactNode } from "react";

import { Avatar, AvatarImage } from "@/components/avatar/avatar";
import { AvatarGroup } from "@/components/avatar-group/avatar-group";
import { Rating } from "@/components/rating/rating";
import { Skeleton } from "@/components/skeleton/skeleton";
import { StatChange } from "@/components/stat/stat";
import { TickGlyph } from "@/internal/glyphs";
import { type Band, bandOf, type BandTone } from "@/lib/bands";
import { cn } from "@/lib/cn";
import {
  formatDate,
  formatDuration,
  formatNumber,
  formatPercent,
  neverAsZero,
  numberFormatter,
} from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { momentOf } from "./calendar/calendar-time";
import { clockTime } from "./calendar/calendar-words";
import {
  changeOf,
  type DatabaseValueChange,
  isEmpty,
  optionById,
  personById,
  type PointDecimals,
  pointDecimals,
  valuesOf,
} from "./model";
import { OptionChip, type OptionChipLook, OptionLine, optionLineBox } from "./option-chip";
import type { DatabasePerson, DatabaseProperty, DatabaseUnknown, DatabaseValue } from "./types";

/**
 * The word in the place of a value nobody knows, in the italics of the words in an empty field.
 * Every such word has a reason, so a line under each would say nothing new and drown the figures
 * that carry one: the dotted line comes with the pointer or the focus on the record. Assistive tech
 * hears the reason after the word.
 */
export function UnknownWord({ unknown }: { unknown: DatabaseUnknown }) {
  return (
    <>
      <span
        data-slot="database-view-unknown"
        className={cn(
          "truncate text-sm text-fg-muted italic",
          "underline decoration-transparent decoration-dotted decoration-1 underline-offset-[3px] transition-[text-decoration-color] spring-snap",
          "[[data-selection-item]:is(:hover,:focus-within)_&]:decoration-fg-muted",
          // The system's colours leave no line transparent, so there it is drawn only when it comes.
          "forced-colors:no-underline forced-colors:[[data-selection-item]:is(:hover,:focus-within)_&]:underline",
        )}
      >
        {unknown.word}
      </span>
      <span className="sr-only">{`, ${unknown.reason}`}</span>
    </>
  );
}

export type DatabaseViewValueProps = Omit<ComponentProps<"span">, "children" | "property"> & {
  property: DatabaseProperty;
  value: DatabaseValue | undefined;
  /**
   * `full` (the default): people with their names, as on a card or in the details. `compact`:
   * people as a stack of faces, for a row where the names would crowd the title.
   */
  density?: "full" | "compact";
  /**
   * How option chips are drawn: `filled` (the default), the hue's wash with the word in its ink,
   * or `dot`, the word in the text colour beside a dot in the hue (`DatabaseViewLook`'s `chips`).
   */
  look?: OptionChipLook;
  /**
   * An address is a link (the default). `false` draws it the same, as text: for a value that
   * stands on a key of its own, where a link inside would be a second stop nested in the first.
   */
  link?: boolean;
  /**
   * For a number property with a `change`: the earlier number (the record's value under
   * `change.from`). With it the change stands after the number, without it the number alone.
   */
  earlier?: DatabaseValue;
  /**
   * What stands here while the value is empty: a word and its reason (the property's
   * `unknown(item)`). Without it an empty value draws nothing.
   */
  unknown?: DatabaseUnknown | null;
  /**
   * How a banded number says its band: `dot` (the default) or `text` (`DatabaseViewLook`'s
   * `bands`).
   */
  bandLook?: "dot" | "text";
  /**
   * `spread`: a number and its change stand at the two ends of the box, which is as wide as
   * its place: a table's column, where the changes then line up at the column's end. `inline`
   * (the default): the change right after the number, and left out whole where the place is
   * too narrow for both. `wrap`: the change goes under the number there instead, for a place
   * that may grow taller (a record's details).
   */
  layout?: "inline" | "spread" | "wrap";
  /**
   * Several options stay on one line, as in a table: a chip that has no room is left out, and a
   * count after the last one says how many are not shown („+2“).
   */
  line?: boolean;
};

/** An address as it is read: its host without „www.“, „huber-holz.de“. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** The seconds one of a duration property's own unit holds. */
export function durationUnit(property: Extract<DatabaseProperty, { type: "number" }>): number {
  return property.unit === "ms" ? 0.001 : 1;
}

/**
 * A number in its property's format: money in euros unless said otherwise, a share as percent, a
 * length of time in its units. With exactly the property's `decimals`, where it says so. One that
 * rounds to nothing is not written as 0: „< 0,1 %“.
 */
export function formatValueNumber(
  property: Extract<DatabaseProperty, { type: "number" }>,
  value: number,
  locale: string,
): string {
  const { decimals } = property;
  const exact =
    decimals === undefined
      ? {}
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
  switch (property.format) {
    case "money": {
      const money = { currency: property.currency ?? "EUR", ...exact };
      return neverAsZero(value, numberFormatter(locale, { style: "currency", ...money }));
    }
    case "percent": {
      // Whole from ten percent on; below, a tenth says what a whole number would round away
      // („2,7 %“, not „3 %“).
      const maximumFractionDigits = Math.abs(value) < 0.1 ? 1 : 0;
      return neverAsZero(
        value,
        numberFormatter(locale, { style: "percent", maximumFractionDigits, ...exact }),
      );
    }
    case "duration":
      return formatDuration(value * durationUnit(property), { locale });
    default:
      return neverAsZero(value, numberFormatter(locale, exact));
  }
}

/**
 * A date value as it is written: the day („4. Dez. 2026“), and after a comma its time of day
 * where it carries one („4. Dez. 2026, 09:30“). What is no date is written as the page's
 * formatter reads it.
 */
export function formatDateValue(value: string, locale: string): string {
  const moment = momentOf(value);
  if (!moment) return formatDate(value, { locale });
  const day = formatDate(moment.day, { locale });
  return moment.time === null ? day : `${day}, ${clockTime(moment.time, locale)}`;
}

/**
 * A change as it is written: a share with its sign („−39,9 %“, a decimal under a hundred
 * percent), percentage points („+1,2 Pkt.“; `points` puts the word after the amount), or the
 * difference alone („+15“). `decimals` says how many the last two are written with
 * (`pointDecimals`). One that rounds to nothing has no sign.
 */
export function formatValueChange(
  change: Pick<DatabaseValueChange, "amount" | "kind">,
  locale: string,
  points: (amount: string) => string,
  decimals: PointDecimals = { least: 0, most: 1 },
): string {
  if (change.kind !== "relative") {
    const amount = formatNumber(change.amount, {
      locale,
      signDisplay: "exceptZero",
      minimumFractionDigits: decimals.least,
      maximumFractionDigits: decimals.most,
    });
    return change.kind === "points" ? points(amount) : amount;
  }
  return formatPercent(change.amount, {
    locale,
    signDisplay: "exceptZero",
    maximumFractionDigits: Math.abs(change.amount) < 1 ? 1 : 0,
  });
}

/**
 * Whether a difference is written as a single one: „+1“, but not „+1,0“ and not „+1,2“. It goes by
 * the text, since only that is rounded as the reader sees it (1.0005 is „1,001“).
 */
function isSingle(amount: number, locale: string, { least, most }: PointDecimals): boolean {
  const written = formatNumber(Math.abs(amount), {
    locale,
    minimumFractionDigits: least,
    maximumFractionDigits: most,
  });
  return written === formatNumber(1, { locale });
}

/** A band's tone as the number's colour, and as its dot's. */
const bandText: Record<BandTone, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  neutral: "text-fg-body",
};
const bandDot: Record<BandTone, string> = {
  success: "bg-success-solid",
  warning: "bg-warning-solid",
  danger: "bg-danger-solid",
  neutral: "bg-fg-muted",
};

/**
 * The placeholder of a value that is still on its way, about a figure wide and one line of the
 * cell's text high, so the row is as tall while it waits as when the value has come. It shows
 * only after a fifth of a second, as a `StatValue`'s does, and breathes.
 */
export function DatabaseViewValuePending({ label }: { label: string }) {
  return (
    <span
      data-slot="database-view-value-pending"
      className="inline-flex w-12 max-w-full text-sm transition-opacity delay-200 spring-snap starting:opacity-0"
    >
      <Skeleton className="w-full animate-breathe in-data-[slot=skeleton-group]:animate-none" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Whether a value draws anything at all: an unticked box and an empty one draw nothing. */
export function showsValue(property: DatabaseProperty, value: DatabaseValue | undefined): boolean {
  if (property.type === "checkbox") return value === true;
  return !isEmpty(value);
}

function Person({ person, size = "sm" }: { person: DatabasePerson; size?: "sm" }) {
  return (
    // The name stands beside it (or is read out), so the face is not read as its initials.
    <Avatar size={size} name={person.name} aria-hidden>
      {person.src ? <AvatarImage src={person.src} alt="" /> : undefined}
    </Avatar>
  );
}

/**
 * One value of a record as it is read: an option as its chip, people as faces with their names,
 * a date written out, a number in its format, a rating as its stars, an address by its host, a
 * ticked box. Empty, it draws nothing, or the word it is given for a value nobody knows
 * (`unknown`). For an app's own page about a record; a `DatabaseView` draws its rows, cards and
 * details with it.
 */
export function DatabaseViewValue({
  property,
  value,
  density = "full",
  look,
  link = true,
  earlier,
  unknown,
  bandLook = "dot",
  layout = "inline",
  line = false,
  className,
  ...props
}: DatabaseViewValueProps) {
  const { tag, messages } = useLocale();
  const shell = (content: ReactNode, extra?: string) => (
    <span
      data-slot="database-view-value"
      data-type={property.type}
      className={cn("inline-flex max-w-full min-w-0 items-center", extra, className)}
      {...props}
    >
      {content}
    </span>
  );

  if (!showsValue(property, value)) {
    return unknown ? shell(<UnknownWord unknown={unknown} />) : null;
  }

  switch (property.type) {
    case "status":
    case "select":
    case "multiSelect": {
      const options = valuesOf(value).flatMap((id) => {
        const option = optionById(property, id);
        return option ? [option] : [];
      });
      if (options.length === 0) return null;
      if (line && options.length > 1) {
        return shell(<OptionLine options={options} look={look} />, optionLineBox(options.length));
      }
      return shell(
        options.map((option) => <OptionChip key={option.id} option={option} look={look} />),
        "flex-wrap gap-1",
      );
    }
    case "person": {
      const people = valuesOf(value).flatMap((id) => {
        const person = personById(property, id);
        return person ? [person] : [];
      });
      if (people.length === 0) return null;
      if (people.length === 1) {
        const [person] = people as [DatabasePerson];
        return shell(
          <>
            <Person person={person} />
            {density === "full" ? (
              <span className="truncate text-sm text-fg-body">{person.name}</span>
            ) : (
              <span className="sr-only">{person.name}</span>
            )}
          </>,
          "gap-1.5",
        );
      }
      return shell(
        <>
          <AvatarGroup
            size="sm"
            max={density === "full" ? 4 : 3}
            people={people.map((person) => ({ name: person.name, src: person.src }))}
            label={property.label}
          />
          {density === "full" && (
            // Where there is room, their first names after the faces: „Maria, Jonas“.
            <span aria-hidden className="truncate text-sm text-fg-body">
              {people.map((person) => person.name.split(" ")[0]).join(", ")}
            </span>
          )}
        </>,
        "gap-1.5",
      );
    }
    case "date":
      return shell(
        <span className="truncate text-sm text-fg-body tabular-nums">
          {formatDateValue(String(value), tag)}
        </span>,
      );
    case "number": {
      if (typeof value !== "number") return null;
      const band: Band | undefined = bandOf(value, property.bands);
      const tone = band?.tone ?? "neutral";
      const change = changeOf(property, {
        [property.id]: value,
        [property.change?.from ?? ""]: earlier ?? null,
      });
      const decimals = pointDecimals(property);
      const figure = (
        <span
          data-slot="database-view-number"
          data-band={band ? tone : undefined}
          className="inline-flex min-w-0 items-center gap-1.5"
        >
          {band && bandLook === "dot" && tone !== "neutral" && (
            <span
              aria-hidden
              data-slot="database-view-band"
              className={cn(
                "size-1.5 shrink-0 rounded-full forced-colors:bg-[CanvasText]",
                bandDot[tone],
              )}
            />
          )}
          <span
            className={cn(
              "truncate text-sm tabular-nums",
              bandLook === "text"
                ? cn(bandText[tone], band && tone !== "neutral" && "font-medium")
                : "text-fg-body",
            )}
          >
            {formatValueNumber(property, value, tag)}
          </span>
          {/* A colour says nothing to assistive tech: the band's word after the number. */}
          {band && tone !== "neutral" && (
            <span className="sr-only">{`, ${band.label ?? messages.bands[tone]}`}</span>
          )}
        </span>
      );
      if (!change) return shell(figure, layout === "spread" ? "w-full" : undefined);
      return shell(
        <>
          {figure}
          <StatChange
            render={<span />}
            trend={change.trend}
            tone={change.tone}
            className="shrink-0 flex-nowrap whitespace-nowrap"
          >
            {formatValueChange(change, tag, messages.databaseView.changePoints, decimals)}
            {/* „+15“ beside a score is read as points; said alone it could be anything. */}
            {change.kind === "difference" && (
              <span className="sr-only">
                {`\u00a0${messages.databaseView.points(isSingle(change.amount, tag, decimals))}`}
              </span>
            )}
          </StatChange>
        </>,
        // One line high, and what does not fit goes to a second line that is not shown: where
        // its place is too narrow for both, the change is left out whole, never cut.
        cn(
          "flex-wrap gap-x-2.5 text-sm",
          // Two lines keep the room above and below that one has in a field's height.
          layout === "wrap" ? "py-1.5" : "max-h-[1lh] overflow-hidden",
          layout === "spread" && "w-full justify-between",
        ),
      );
    }
    case "text":
      return shell(<span className="truncate text-sm text-fg-body">{String(value)}</span>);
    case "url": {
      const address =
        "truncate text-sm text-fg-body underline decoration-hairline decoration-1 underline-offset-[0.25em]";
      return shell(
        link ? (
          <a
            href={String(value)}
            target="_blank"
            rel="noreferrer"
            className={cn(
              address,
              "rounded-xs hover:text-fg hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            )}
          >
            {hostOf(String(value))}
          </a>
        ) : (
          <span className={address}>{hostOf(String(value))}</span>
        ),
      );
    }
    case "rating":
      if (typeof value !== "number") return null;
      return shell(<Rating value={value} max={property.max} />);
    case "checkbox":
      return shell(
        <>
          <span
            aria-hidden
            className="flex size-3.5 shrink-0 items-center justify-center rounded-[0.25rem] bg-accent text-on-accent"
          >
            <TickGlyph className="size-2.5" />
          </span>
          <span className="truncate text-sm text-fg-body">{property.label}</span>
        </>,
        "gap-1.5",
      );
    default: {
      const never: never = property;
      return never;
    }
  }
}
