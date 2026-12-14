"use client";

import { Add01Icon, LinkSquare02Icon } from "@hugeicons/core-free-icons";
import { type ReactNode, useState } from "react";

import { Avatar, AvatarImage } from "@/components/avatar/avatar";
import { Button } from "@/components/button/button";
import { Calendar } from "@/components/calendar/calendar";
import { Checkbox } from "@/components/checkbox/checkbox";
import { Icon } from "@/components/icon/icon";
import { Input } from "@/components/input/input";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@/components/menu/menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/popover/popover";
import { toIsoDate } from "@/internal/iso-date";
import { useToday } from "@/internal/today";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { useDatabaseView } from "./database-view-context";
import { DatabaseViewValue, formatValueNumber, hostOf, showsValue } from "./database-view-value";
import { holdsSeveral, isEmpty, optionById, personById, valuesOf } from "./model";
import { OptionChip } from "./option-chip";
import { nonModal } from "./parts";
import type { DatabaseItem, DatabaseProperty, DatabaseValue } from "./types";

/** Where a value is edited: in a row, on a card, or in the details of one record. */
export type PropertyPlace = "row" | "card" | "details";

const NONE = "__none__";

/** A value said in words, for a key's name and for what is announced. */
export function valueText(
  property: DatabaseProperty,
  value: DatabaseValue | undefined,
  locale: string,
  words: { yes: string; no: string; noValue: string },
): string {
  if (property.type === "checkbox") return value === true ? words.yes : words.no;
  if (isEmpty(value)) return words.noValue;
  switch (property.type) {
    case "status":
    case "select":
    case "multiSelect":
      return valuesOf(value)
        .map((id) => optionById(property, id)?.label ?? id)
        .join(", ");
    case "person":
      return valuesOf(value)
        .map((id) => personById(property, id)?.name ?? id)
        .join(", ");
    case "date":
      return formatDate(String(value), { locale });
    case "number":
      return typeof value === "number" ? formatValueNumber(property, value, locale) : String(value);
    case "url":
      return hostOf(String(value));
    case "text":
      return String(value);
    default: {
      const never: never = property;
      return never;
    }
  }
}

/**
 * Reads a number typed the way the page's language writes it: „1.234,50“ in German, „1,234.50“
 * in English, with or without the grouping. `null` for what is no number.
 */
export function readNumber(text: string, locale: string): number | null {
  const decimal = (1.5).toLocaleString(locale).charAt(1);
  const group = decimal === "," ? "." : ",";
  const cleaned = text
    .trim()
    .replace(/[\s\p{Zs}€$%]/gu, "")
    .split(group)
    .join("")
    .replace(decimal, ".");
  if (cleaned === "" || !/^-?\d*\.?\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}

/**
 * The key a value stands on: the value itself, quiet until pointed at. In a row and on a card it
 * keeps the value's own size; in the details it is a full row of the field's height.
 */
const valueKey = {
  row: "min-h-7 px-1",
  card: "-mx-1 min-h-6 px-1",
  details: "min-h-(--control-md) w-full px-2",
} as const;

const valueKeyLook = [
  "relative inline-flex max-w-full min-w-0 items-center rounded-sm text-left text-sm",
  "transition-[background-color] spring-snap hover:bg-hover data-popup-open:bg-hover",
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
].join(" ");

/** A face before a person's name in a menu. */
function Face({ name, src }: { name: string; src?: string }) {
  return (
    <Avatar size="sm" name={name} className="-my-0.5 size-5 text-[0.5625rem]">
      {src ? <AvatarImage src={src} alt="" /> : undefined}
    </Avatar>
  );
}

export type PropertyEditorProps = {
  item: DatabaseItem;
  property: DatabaseProperty;
  place: PropertyPlace;
  className?: string;
};

/**
 * One value of a record that can be changed where it stands: a press on it opens what changes
 * it (the options, the people, a calendar, a field), and a tick toggles. Empty in a row it
 * shows a quiet „+“ under the pointer; in the details it reads what a press does
 * („Termin hinzufügen“). Each change is one `update` of this record. A `readOnly` property's
 * value is only read.
 */
export function PropertyEditor({ item, property, place, className }: PropertyEditorProps) {
  const { commit, look } = useDatabaseView("PropertyEditor");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const value = item.values[property.id];
  const save = (next: DatabaseValue) =>
    commit({ type: "update", ids: [item.id], patch: { values: { [property.id]: next } } });
  const shows = showsValue(property, value);

  // A value another system writes: read where it stands, never a key. Empty, it draws nothing.
  if (property.readOnly) {
    if (!shows) return null;
    return (
      <span
        data-slot="database-view-property"
        data-read-only=""
        className={cn(
          "inline-flex max-w-full min-w-0 items-center text-sm",
          valueKey[place],
          className,
        )}
      >
        <span className="sr-only">{`${property.label}: `}</span>
        <DatabaseViewValue
          property={property}
          value={value}
          density={place === "row" ? "compact" : "full"}
          look={look.chips}
        />
      </span>
    );
  }

  if (property.type === "checkbox") {
    return (
      <label
        data-slot="database-view-property"
        className={cn(
          "inline-flex min-h-7 items-center gap-2 text-sm text-fg-body",
          place === "details" && "min-h-(--control-md) px-2",
          className,
        )}
      >
        <Checkbox checked={value === true} onCheckedChange={(checked) => save(checked)} />
        {place !== "row" && <span>{property.label}</span>}
        {place === "row" && <span className="sr-only">{property.label}</span>}
      </label>
    );
  }

  /**
   * What stands on the key: the value, named by its property for assistive tech („Termin: 5.
   * Dez. 2026“), or where it is empty, what a press does. Its words are its name, so what is
   * seen is what is heard.
   */
  const face: ReactNode = shows ? (
    <>
      <span className="sr-only">{`${property.label}: `}</span>
      {property.type === "url" ? (
        // The address as the link reads, but no link: inside the key it would be a second stop
        // for the keyboard, nested in the first. The details put the link beside the key.
        <span
          data-slot="database-view-value"
          data-type="url"
          className="truncate text-sm text-fg-body underline decoration-hairline decoration-1 underline-offset-[0.25em]"
        >
          {hostOf(String(value))}
        </span>
      ) : (
        <DatabaseViewValue
          property={property}
          value={value}
          density={place === "row" ? "compact" : "full"}
          look={look.chips}
          className="pointer-events-none"
        />
      )}
    </>
  ) : place === "details" ? (
    <span className="text-fg-muted">{words.add(property.label)}</span>
  ) : (
    <>
      <span className="sr-only">{words.add(property.label)}</span>
      <Icon
        icon={Add01Icon}
        size={14}
        className="text-fg-muted opacity-0 transition-opacity spring-snap group-focus-within/row:opacity-100 group-hover/row:opacity-100"
      />
    </>
  );
  const keyClass = cn(valueKeyLook, valueKey[place], className);

  if ("options" in property || property.type === "person") {
    const several = holdsSeveral(property);
    const held = valuesOf(value);
    const choices =
      "options" in property
        ? property.options.map((option) => ({
            id: option.id,
            label: <OptionChip option={option} look={look.chips} />,
          }))
        : property.people.map((person) => ({
            id: person.id,
            label: (
              <span className="flex items-center gap-2">
                <Face name={person.name} src={person.src} />
                {person.name}
              </span>
            ),
          }));
    return (
      <Menu {...nonModal}>
        <MenuTrigger
          data-slot="database-view-property"
          className={keyClass}
          // A press on a value opens its options; it does not choose the record.
          onDoubleClick={(event) => event.stopPropagation()}
        >
          {face}
        </MenuTrigger>
        <MenuContent className="max-h-80 overflow-y-auto">
          {several ? (
            choices.map((choice) => (
              <MenuCheckboxItem
                key={choice.id}
                checked={held.includes(choice.id)}
                onCheckedChange={(checked) =>
                  save(checked ? [...held, choice.id] : held.filter((id) => id !== choice.id))
                }
              >
                {choice.label}
              </MenuCheckboxItem>
            ))
          ) : (
            <MenuRadioGroup
              value={held[0] ?? NONE}
              onValueChange={(next: string) => save(next === NONE ? null : next)}
            >
              {choices.map((choice) => (
                <MenuRadioItem key={choice.id} value={choice.id} closeOnClick>
                  {choice.label}
                </MenuRadioItem>
              ))}
              <MenuRadioItem value={NONE} closeOnClick>
                <span className="text-fg-muted">{words.noValue}</span>
              </MenuRadioItem>
            </MenuRadioGroup>
          )}
        </MenuContent>
      </Menu>
    );
  }

  if (property.type === "date") {
    return <DateEditor keyClass={keyClass} face={face} value={value} save={save} />;
  }

  const editor = (
    <TextEditor property={property} keyClass={keyClass} face={face} value={value} save={save} />
  );
  // In the details an address can be followed by a key of its own beside the one that changes
  // it. A row and a card keep only the address: a second key there crowds the value.
  if (property.type === "url" && shows && place === "details") {
    return (
      <span className="flex w-full min-w-0 items-center gap-1">
        {editor}
        <a
          href={String(value)}
          target="_blank"
          rel="noreferrer"
          aria-label={words.openLink}
          data-slot="database-view-open-link"
          className="touch-target relative flex size-7 shrink-0 items-center justify-center rounded-sm text-fg-muted transition-[background-color] spring-snap hover:bg-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        >
          <Icon icon={LinkSquare02Icon} size={16} />
        </a>
      </span>
    );
  }
  return editor;
}

function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number) as [number, number, number];
  return toIsoDate(new Date(year, month - 1, day + days));
}

function DateEditor({
  keyClass,
  face,
  value,
  save,
}: {
  keyClass: string;
  face: ReactNode;
  value: DatabaseValue | undefined;
  save: (next: DatabaseValue) => void;
}) {
  const { messages } = useLocale();
  const words = messages.databaseView;
  const today = useToday();
  const [open, setOpen] = useState(false);
  const pick = (next: string | null) => {
    save(next);
    setOpen(false);
  };
  const current = typeof value === "string" ? value : "";
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger data-slot="database-view-property" className={keyClass}>
        {face}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto gap-2 p-2">
        {today && (
          <div className="flex flex-wrap gap-1 px-1 pt-1">
            {[
              [words.today, today],
              [words.tomorrow, addDays(today, 1)],
              [words.nextWeek, addDays(today, 7)],
            ].map(([label, day]) => (
              <Button key={label} variant="quiet" size="sm" onClick={() => pick(day!)}>
                {label}
              </Button>
            ))}
          </div>
        )}
        <Calendar value={current} onValueChange={(day) => pick(day || null)} />
        {current !== "" && (
          <div className="flex justify-end border-t border-hairline px-1 pt-2">
            <Button variant="quiet" size="sm" onClick={() => pick(null)}>
              {words.clear}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function TextEditor({
  property,
  keyClass,
  face,
  value,
  save,
}: {
  property: Extract<DatabaseProperty, { type: "text" | "url" | "number" }>;
  keyClass: string;
  face: ReactNode;
  value: DatabaseValue | undefined;
  save: (next: DatabaseValue) => void;
}) {
  const { tag } = useLocale();
  const [open, setOpen] = useState(false);
  const shown =
    property.type === "number"
      ? typeof value === "number"
        ? value.toLocaleString(tag, { useGrouping: false, maximumFractionDigits: 10 })
        : ""
      : typeof value === "string"
        ? value
        : "";
  const [text, setText] = useState(shown);
  const take = () => {
    const next =
      property.type === "number" ? readNumber(text, tag) : text.trim() === "" ? null : text.trim();
    if (property.type === "number" && next === null && text.trim() !== "") return;
    if (next !== (isEmpty(value) ? null : value)) save(next);
  };
  return (
    <Popover
      open={open}
      onOpenChange={(next, details) => {
        if (next) setText(shown);
        else if (details.reason !== "escape-key") take();
        setOpen(next);
      }}
    >
      <PopoverTrigger data-slot="database-view-property" className={keyClass}>
        {face}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-2">
        <Input
          size="sm"
          aria-label={property.label}
          value={text}
          inputMode={
            property.type === "number" ? "decimal" : property.type === "url" ? "url" : "text"
          }
          type={property.type === "url" ? "url" : "text"}
          autoFocus
          onChange={(event) => setText(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              take();
              setOpen(false);
            }
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
