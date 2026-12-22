"use client";

import { Add01Icon, LinkSquare02Icon } from "@hugeicons/core-free-icons";
import { type ReactNode, useRef, useState } from "react";

import { Avatar, AvatarImage } from "@/components/avatar/avatar";
import { Button } from "@/components/button/button";
import { buttonVariants } from "@/components/button/button-variants";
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
import { pickerRow, PickerTime } from "@/internal/picker-sheet";
import { useToday } from "@/internal/today";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { holdsTime, needsTime, type TakesDate, timesTaken } from "./calendar/calendar-rules";
import { addDays, momentOf, valueOf } from "./calendar/calendar-time";
import { useDatabaseView } from "./database-view-context";
import {
  DatabaseViewValue,
  DatabaseViewValuePending,
  durationUnit,
  formatDateValue,
  formatValueNumber,
  hostOf,
  showsValue,
} from "./database-view-value";
import { readDuration } from "./duration";
import {
  holdsSeveral,
  isEmpty,
  optionById,
  personById,
  starsOf,
  unknownOf,
  valuesOf,
} from "./model";
import { OptionChip } from "./option-chip";
import { nonModal } from "./parts";
import { RatingEditor } from "./rating-editor";
import type { DatabaseItem, DatabaseProperty, DatabaseValue } from "./types";
import { hintOf } from "./value-details";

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
      return formatDateValue(String(value), locale);
    case "number":
      return typeof value === "number" ? formatValueNumber(property, value, locale) : String(value);
    case "rating":
      return typeof value === "number" ? formatNumber(value, { locale }) : String(value);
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
 * in English, with or without the grouping. `null` for what is no number. A `share` may be typed
 * with its sign: „0,08 %“ is 0.0008, and a number without the sign is the share itself.
 */
export function readNumber(text: string, locale: string, share = false): number | null {
  const decimal = (1.5).toLocaleString(locale).charAt(1);
  const group = decimal === "," ? "." : ",";
  const cleaned = text
    .trim()
    .replace(/[\s\p{Zs}€$%]/gu, "")
    .split(group)
    .join("")
    .replace(decimal, ".");
  if (cleaned === "" || !/^-?\d*\.?\d+$/.test(cleaned)) return null;
  // As an exponent, which reads the decimals as they stand: 0.07 / 100 has a float's long tail.
  return Number(share && text.includes("%") ? `${cleaned}e-2` : cleaned);
}

/**
 * A typed length of time as the number its property keeps, in the property's own unit (`unit`
 * is the seconds one of them holds). Whole milliseconds, and seconds to the millisecond, so
 * what was read from „2,4 s“ is not a float's long tail.
 */
function durationValue(text: string, unit: number): number | null {
  const seconds = readDuration(text, unit);
  return seconds === null ? null : Math.round((seconds / unit) * 1000) / 1000;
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

/** What the key of a value carries, whatever it opens. */
type ValueKeyProps = {
  className: string;
  /** The property's id: where a card looks for the key of a value that has moved on it. */
  "data-property": string;
  /** The property's id, where the value has a hint (`useValueDetails`). */
  "data-value-details"?: string;
  "aria-describedby"?: string;
};

/** On the key's wash the outline of an empty star is too faint for what one is about to press. */
const ratingKey =
  "hover:[--rating-empty:var(--lf-text-muted)] focus-visible:[--rating-empty:var(--lf-text-muted)] data-popup-open:[--rating-empty:var(--lf-text-muted)]";

/** The dotted line of a value that can say more. */
const hintLine =
  "[&_.truncate]:underline [&_.truncate]:decoration-fg-muted [&_.truncate]:decoration-dotted [&_.truncate]:decoration-1 [&_.truncate]:underline-offset-[3px]";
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
  /**
   * The value takes the whole width of its place, and a number stands apart from its change:
   * for a table's column, where the changes then line up at its end.
   */
  spread?: boolean;
  /** Several options stay on one line, as in a table's row, and what has no room is counted. */
  line?: boolean;
  /**
   * The property's name alone, for an unknown value whose word stands once for several (a card's
   * `UnknownValues`): the name is then the key. The id of the element with the word and its reason.
   */
  wordId?: string;
  className?: string;
};

/**
 * One value of a record that can be changed where it stands: a press on it opens what changes
 * it (the options, the people, a calendar, the stars, a field), and a tick toggles. Empty in a row it
 * shows a quiet „+“ under the pointer; in the details it reads what a press does
 * („Termin hinzufügen“). A value nobody knows (`unknown`) stands there as its word, which a press
 * changes as it does a value. Each change is one `update` of this record. A `readOnly` property's
 * value is only read.
 */
export function PropertyEditor({
  item,
  property,
  place,
  spread: spreads = false,
  line: oneLine = false,
  wordId,
  className,
}: PropertyEditorProps) {
  const { commit, look } = useDatabaseView("PropertyEditor");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const value = item.values[property.id];
  const save = (next: DatabaseValue) =>
    commit({ type: "update", ids: [item.id], patch: { values: { [property.id]: next } } });
  const shows = showsValue(property, value);
  const unknown = unknownOf(property, item);
  // A word stands alone, with no change at its column's end: its place is as wide as it is.
  const spread = spreads && !unknown;
  // Beside the view the details write what a value says more; everywhere else the view's sheet
  // does, which finds the value by its property's id (`useValueDetails`).
  const hinted = place !== "details" && wordId === undefined && hintOf(property, item) !== null;
  const says = hinted ? property.id : undefined;
  // An unknown value's word brings its line itself (`UnknownWord`).
  const line = hinted && shows ? hintLine : undefined;
  // What a number's face needs beside the number: its earlier one, and how the view draws it.
  const figure =
    property.type === "number"
      ? {
          earlier: property.change ? item.values[property.change.from] : undefined,
          bandLook: look.bands,
          layout: spread
            ? ("spread" as const)
            : place === "details"
              ? ("wrap" as const)
              : ("inline" as const),
        }
      : undefined;

  const name = <span className="sr-only">{`${property.label}: `}</span>;

  const label = (
    <span data-slot="database-view-unknown-name" className="truncate text-fg-muted">
      {property.label}
    </span>
  );

  // Still on its way: its placeholder, where an empty value would offer to be filled in.
  if (!shows && item.pending?.includes(property.id)) {
    return (
      <span
        data-slot="database-view-property"
        data-pending=""
        className={cn("inline-flex max-w-full min-w-0 items-center", valueKey[place], className)}
      >
        {name}
        <DatabaseViewValuePending label={words.valuePending} />
      </span>
    );
  }

  // A value another system writes: read where it stands, never a key. Empty, it draws nothing,
  // or the word for why.
  if (property.readOnly) {
    if (!shows && !unknown) return null;
    if (wordId !== undefined) return label;
    return (
      <span
        data-slot="database-view-property"
        data-read-only=""
        data-value-details={says}
        className={cn(
          "inline-flex max-w-full min-w-0 items-center rounded-sm text-sm transition-[background-color] spring-snap data-showing:bg-hover",
          valueKey[place],
          line,
          spread && "w-full",
          className,
        )}
      >
        {name}
        <DatabaseViewValue
          property={property}
          value={value}
          unknown={unknown}
          density={place === "row" ? "compact" : "full"}
          look={look.chips}
          line={oneLine}
          {...figure}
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
  const face: ReactNode =
    wordId !== undefined ? (
      label
    ) : shows || unknown ? (
      <>
        {name}
        <DatabaseViewValue
          property={property}
          value={value}
          unknown={unknown}
          density={place === "row" ? "compact" : "full"}
          look={look.chips}
          line={oneLine}
          // No link inside the key: the details put one beside it.
          link={false}
          className="pointer-events-none"
          {...figure}
        />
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
  const keyClass = cn(
    valueKeyLook,
    valueKey[place],
    line,
    spread && "w-full",
    property.type === "rating" && ratingKey,
    // Names stand side by side, closer than a finger's target: their card is a `touch-row`. Each
    // is as wide as its place, plus the wash that reaches past it.
    wordId !== undefined && "touch-target max-w-[calc(100%+0.5rem)]",
    className,
  );
  const keyProps: ValueKeyProps = {
    className: keyClass,
    "data-property": property.id,
    "data-value-details": says,
    "aria-describedby": wordId,
  };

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
          {...keyProps}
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
    return (
      <DateEditor
        keyProps={keyProps}
        face={face}
        value={value}
        time={holdsTime(property)}
        timeRequired={needsTime(property)}
        save={save}
      />
    );
  }

  if (property.type === "rating") {
    return (
      <RatingEditor
        keyProps={keyProps}
        face={face}
        label={property.label}
        max={starsOf(property)}
        value={value}
        save={save}
      />
    );
  }

  const editor = (
    <TextEditor property={property} keyProps={keyProps} face={face} value={value} save={save} />
  );
  // In the details an address can be followed by a key of its own beside the one that changes
  // it. A row and a card keep only the address: a second key there crowds the value.
  if (property.type === "url" && shows && place === "details") {
    return (
      // The two keys stand closer than their targets reach: each keeps its own press.
      <span className="touch-row flex w-full min-w-0 items-center gap-1">
        {editor}
        <a
          href={String(value)}
          target="_blank"
          rel="noreferrer"
          aria-label={words.openLink}
          data-slot="database-view-open-link"
          className={cn(
            buttonVariants({ variant: "quiet", size: "sm", iconOnly: true }),
            "text-fg-muted",
          )}
        >
          <Icon icon={LinkSquare02Icon} size={16} />
        </a>
      </span>
    );
  }
  return editor;
}

export type DateSheetProps = {
  value: DatabaseValue | undefined;
  /** The property's values may carry a time: a time field stands under the calendar. */
  time: boolean;
  /** A time that is there is not given up for a day alone, and the value not taken away. */
  timeRequired?: boolean;
  /**
   * Whether a day or a moment may be chosen; every one unless given. What may not is not
   * offered, and a time typed outside those the day allows says which they are.
   */
  takes?: TakesDate;
  save: (next: DatabaseValue) => void;
  /** Closes what holds the sheet. */
  onDone: () => void;
};

/**
 * What changes a date, inside a popover: three days taken with one press, the calendar, and the
 * key that takes the date away. A day alone is the whole answer and closes it. With `time`, a
 * time field stands under the calendar and the sheet stays open until „Fertig“: a day picked
 * keeps the time the value had, a time typed is added to its day, and „Ganztägig“ takes the
 * time away again.
 *
 * Where a time is required or `takes` allows only some, a day that still lacks one it can be
 * saved with is held in the sheet, unsaved, until the time is there. The time the value has is
 * kept meanwhile, for the next day picked.
 */
export function DateSheet({
  value,
  time,
  timeRequired = false,
  takes,
  save,
  onDone,
}: DateSheetProps) {
  const { messages } = useLocale();
  const words = messages.databaseView;
  const today = useToday();
  const moment = momentOf(value);
  const kept = moment?.time ?? null;
  // A day that has no time yet it can be saved with, and the one typed that is refused. The ref
  // answers within one event: Enter reads the text first, then asks whether the sheet may close.
  const [held, setHeld] = useState<{ day: string; time: string | null } | null>(null);
  const holding = useRef(false);
  const day = held?.day ?? moment?.day ?? "";
  const clock = held ? held.time : kept;

  const asked = timeRequired && kept !== null;
  const strict = time && (asked || takes !== undefined);
  const accepts = (at: string) => !(asked && momentOf(at)?.time === null) && (takes?.(at) ?? true);
  const times = (of: string) => (takes ? timesTaken(of, takes) : {});
  const at = (next: string) => valueOf(next, time ? (clock ?? kept) : null);
  const offers = (next: string) => accepts(at(next)) || (strict && times(next) !== null);
  const hold = (next: string, typed: string | null = null) => {
    holding.current = true;
    setHeld({ day: next, time: typed });
  };
  const release = () => {
    holding.current = false;
    setHeld(null);
  };

  const pick = (next: string) => {
    if (!accepts(at(next))) {
      if (strict) hold(next);
      return;
    }
    release();
    save(at(next));
    if (!time) onDone();
  };
  const pickTime = (next: string) => {
    // Text that is no time is not taken: the field goes back to the time it had, or, where only
    // some times are, says why.
    if (next === "") {
      if (strict) hold(day);
    } else if (accepts(valueOf(day, next))) {
      release();
      save(valueOf(day, next));
    } else {
      hold(day, next);
    }
  };

  const quick = today
    ? (
        [
          [words.today, today],
          [words.tomorrow, addDays(today, 1)],
          [words.nextWeek, addDays(today, 7)],
        ] as const
      ).filter(([, one]) => offers(one))
    : [];
  const limits = time && day !== "" ? times(day) : null;
  // Why „Fertig“ waits: a time that is refused though the day's first and last allow it, or none.
  const { min, max } = limits ?? {};
  const waits =
    held === null
      ? undefined
      : held.time !== null
        ? words.calendar.timeRefused(held.time)
        : min && max
          ? messages.timeField.between(min, max)
          : min
            ? messages.timeField.from(min)
            : max
              ? messages.timeField.until(max)
              : words.calendar.timeMissing;
  const clears = day !== "" && !timeRequired;
  return (
    <>
      {quick.length > 0 && (
        <div className="flex flex-wrap gap-1 px-1 pt-1">
          {quick.map(([label, one]) => (
            <Button key={label} variant="quiet" size="sm" onClick={() => pick(one)}>
              {label}
            </Button>
          ))}
        </div>
      )}
      <Calendar
        value={day}
        onValueChange={(next) => {
          if (next) pick(next);
        }}
        allows={takes && offers}
      />
      {time && day !== "" && (
        <div className={cn(pickerRow, "items-start px-1")}>
          <PickerTime
            label={words.calendar.time}
            value={clock ?? ""}
            onValueChange={pickTime}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !holding.current) onDone();
            }}
            min={min}
            max={max}
            disabled={limits === null}
            explains={strict}
            problem={waits}
            // The example alone: „z. B. 09:30“ is cut in a field this wide, and a wider one
            // would push the sheet's edge away from its calendar.
            placeholder="09:30"
          >
            {(clock !== null || held !== null) && accepts(day) && (
              <Button
                variant="quiet"
                size="sm"
                onClick={() => {
                  release();
                  save(day);
                }}
              >
                {words.calendar.allDay}
              </Button>
            )}
          </PickerTime>
        </div>
      )}
      {(clears || (time && day !== "")) && (
        <div className="flex justify-between gap-2 border-t border-hairline px-1 pt-2">
          {clears && (
            <Button
              variant="quiet"
              size="sm"
              onClick={() => {
                save(null);
                onDone();
              }}
            >
              {words.clear}
            </Button>
          )}
          {time && (
            <Button
              variant="primary"
              size="sm"
              className="ms-auto"
              disabled={held !== null}
              // Tab stops here, so leaving the time does not leave (and close) the sheet.
              focusableWhenDisabled
              onClick={onDone}
            >
              {words.calendar.done}
            </Button>
          )}
        </div>
      )}
    </>
  );
}

function DateEditor({
  keyProps,
  face,
  value,
  time,
  timeRequired,
  save,
}: {
  keyProps: ValueKeyProps;
  face: ReactNode;
  value: DatabaseValue | undefined;
  time: boolean;
  timeRequired: boolean;
  save: (next: DatabaseValue) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger data-slot="database-view-property" {...keyProps}>
        {face}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto gap-2 p-2">
        <DateSheet
          value={value}
          time={time}
          timeRequired={timeRequired}
          save={save}
          onDone={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}

function TextEditor({
  property,
  keyProps,
  face,
  value,
  save,
}: {
  property: Extract<DatabaseProperty, { type: "text" | "url" | "number" }>;
  keyProps: ValueKeyProps;
  face: ReactNode;
  value: DatabaseValue | undefined;
  save: (next: DatabaseValue) => void;
}) {
  const { tag } = useLocale();
  const [open, setOpen] = useState(false);
  // A length of time is typed as it is written („1 h 5 min“), not as its count of seconds.
  const duration = property.type === "number" && property.format === "duration";
  const shown =
    property.type === "number"
      ? typeof value === "number"
        ? duration
          ? formatValueNumber(property, value, tag).replaceAll("\u00a0", " ")
          : value.toLocaleString(tag, { useGrouping: false, maximumFractionDigits: 10 })
        : ""
      : typeof value === "string"
        ? value
        : "";
  const [text, setText] = useState(shown);
  const take = () => {
    // A number may be shown rounded („12 min 34 s“, a share's tenth decimal): left as it stood, it
    // keeps every digit it had.
    if (property.type === "number" && text === shown) return;
    const next =
      property.type === "number"
        ? duration
          ? durationValue(text, durationUnit(property))
          : readNumber(text, tag, property.format === "percent")
        : text.trim() === ""
          ? null
          : text.trim();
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
      <PopoverTrigger data-slot="database-view-property" {...keyProps}>
        {face}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-2">
        <Input
          size="sm"
          aria-label={property.label}
          value={text}
          inputMode={
            property.type === "number" && !duration
              ? "decimal"
              : property.type === "url"
                ? "url"
                : "text"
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
