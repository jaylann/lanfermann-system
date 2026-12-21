"use client";

import type { ComponentProps, ReactNode } from "react";

import { Avatar, AvatarImage } from "@/components/avatar/avatar";
import { AvatarGroup } from "@/components/avatar-group/avatar-group";
import { TickGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";
import { formatDate, formatMoney, formatNumber, formatPercent } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { momentOf } from "./calendar/calendar-time";
import { clockTime } from "./calendar/calendar-words";
import { isEmpty, optionById, personById, valuesOf } from "./model";
import { OptionChip, type OptionChipLook } from "./option-chip";
import type { DatabasePerson, DatabaseProperty, DatabaseValue } from "./types";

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
};

/** An address as it is read: its host without „www.“, „huber-holz.de“. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** A number in its property's format: money in euros unless said otherwise, a share as percent. */
export function formatValueNumber(
  property: Extract<DatabaseProperty, { type: "number" }>,
  value: number,
  locale: string,
): string {
  switch (property.format) {
    case "money":
      return formatMoney(value, { locale, currency: property.currency ?? "EUR" });
    case "percent":
      return formatPercent(value, { locale });
    default:
      return formatNumber(value, { locale });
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
 * a date written out, a number in its format, an address by its host, a ticked box. Empty, it
 * draws nothing. For an app's own page about a record; a `DatabaseView` draws its rows, cards
 * and details with it.
 */
export function DatabaseViewValue({
  property,
  value,
  density = "full",
  look,
  link = true,
  className,
  ...props
}: DatabaseViewValueProps) {
  const { tag } = useLocale();
  if (!showsValue(property, value)) return null;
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

  switch (property.type) {
    case "status":
    case "select":
    case "multiSelect": {
      const options = valuesOf(value).flatMap((id) => {
        const option = optionById(property, id);
        return option ? [option] : [];
      });
      if (options.length === 0) return null;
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
    case "number":
      return typeof value === "number"
        ? shell(
            <span className="truncate text-sm text-fg-body tabular-nums">
              {formatValueNumber(property, value, tag)}
            </span>,
          )
        : null;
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
