"use client";

import {
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type SyntheticEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import { HoverCard, HoverCardContent } from "@/components/hover-card/hover-card";

import { itemOfPlace, useDatabaseView } from "./database-view-context";
import { showsValue } from "./database-view-value";
import { holdsEntries } from "./item-menu";
import { propertyById, unknownOf } from "./model";
import type { DatabaseItem, DatabaseProperty, DatabaseUnknown } from "./types";

/** What the sheet is about: one value, or all of a record's values in sight that say more. */
type About = {
  item: string;
  properties: string[];
  /** It is about several values of the record, so each part is under the names it belongs to. */
  named: boolean;
  /** The value the sheet stands under, the first of a record's. */
  value: HTMLElement;
  /** The card it stands beside instead, on a board, where it is about several values. */
  card: HTMLElement | null;
  /** The word of an unknown value is cut in its cell, so the sheet says it in full. */
  cut: boolean;
  /** The keyboard opened it: the focus stays where it is, so what the sheet says is read out. */
  keys: boolean;
};

/** How long a pointer or the focus rests before the sheet opens, and how long it stays after. */
const REST = 600;
const LEAVE = 300;

/** Whether an element belongs to the view an event was heard on: not to an inner view. */
const inView = (element: Element, view: Element) =>
  element.closest('[data-slot="database-view"]') === view;

/** The record of this view that an event is about: not a popup's part, nor an inner view's. */
function recordOf({ target, currentTarget }: SyntheticEvent<HTMLElement>): HTMLElement | null {
  return target instanceof HTMLElement &&
    target.matches("[data-selection-item]") &&
    inView(target, currentTarget)
    ? target
    : null;
}

/** The value of this view that an event is about, where it can say more. */
function valueOf({ target, currentTarget }: SyntheticEvent<HTMLElement>): HTMLElement | null {
  const value =
    target instanceof Element ? target.closest<HTMLElement>("[data-value-details]") : null;
  return value && inView(value, currentTarget) ? value : null;
}

/** The id of the record an element stands in, or is. */
const itemIdAt = (element: Element) =>
  itemOfPlace(element.closest<HTMLElement>("[data-selection-item]")?.dataset.selectionItem ?? "");

/** The details of a record's value, where its property has some for this record. */
export function detailsOf(property: DatabaseProperty, item: DatabaseItem): ReactNode {
  const node = "details" in property ? property.details?.(item) : undefined;
  return holdsEntries(node) ? node : null;
}

/** What a value says beside itself: what it is made of, or why nobody knows it. */
export type ValueHint = { details: ReactNode } | DatabaseUnknown;

/** The hint of a record's value: the details of one that is there, the reason of one unknown. */
export function hintOf(property: DatabaseProperty, item: DatabaseItem): ValueHint | null {
  if (!showsValue(property, item.values[property.id])) {
    return unknownOf(property, item) ?? null;
  }
  const details = detailsOf(property, item);
  return details === null ? null : { details };
}

/**
 * The values of a record that say more and stand in sight, in their order. One that the table has
 * scrolled away or keeps under its pinned title is not: a sheet there would point at nothing.
 */
function valuesInSight(record: Element): HTMLElement[] {
  return [...record.querySelectorAll<HTMLElement>("[data-value-details]")].filter((value) => {
    const { left, top, height } = value.getBoundingClientRect();
    return height > 0 && value.contains(document.elementFromPoint(left + 1, top + height / 2));
  });
}

/**
 * The properties a value stands for: its own, or on a card all whose unknown values its line
 * gathers behind their one word (`UnknownValues`).
 */
const propertiesOf = (value: HTMLElement): string[] =>
  value.dataset.valueDetails
    ? [value.dataset.valueDetails]
    : [...value.querySelectorAll<HTMLElement>("[data-property]")].map(
        (name) => name.dataset.property ?? "",
      );

/** Whether what changes the value, or one of a line's, stands open. */
const isOpen = (value: HTMLElement) =>
  value.matches('[aria-expanded="true"]') || value.querySelector('[aria-expanded="true"]') !== null;

/**
 * The hints of a view's values: one sheet for all of them, opened by a pointer that rests on a
 * value and by the keyboard's focus that rests on a record, or on a value that is a key. `props`
 * go on the view's own element and hear for all of it: a table can hold hundreds of such values,
 * so a value only says that it has a hint (`data-value-details`, its property's id, or nothing
 * where it is a card's line for several) and carries no listener. The rest goes to `ValueDetailsSheet`.
 */
export function useValueDetails(board: boolean) {
  const [about, setAbout] = useState<About | null>(null);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The value under the pointer. */
  const under = useRef<HTMLElement | null>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const close = () => {
    clearTimeout(timer.current);
    setOpen(false);
  };
  const show = (values: HTMLElement[], keys: boolean, record: HTMLElement | null = null) => {
    const [value] = values;
    // While what changes the value stands open, its hint stays away.
    if (!value?.isConnected || isOpen(value)) return close();
    const word = value.querySelector('[data-slot="database-view-unknown"]');
    setAbout({
      item: itemIdAt(value),
      properties: values.flatMap(propertiesOf),
      named: values.length > 1,
      value,
      card: board && values.length > 1 ? record : null,
      cut: word !== null && word.scrollWidth > word.clientWidth,
      keys,
    });
    setOpen(true);
  };
  /** The pointer has come to a value, or left the last one. */
  const point = (value: HTMLElement | null) => {
    if (value === under.current) return;
    under.current = value;
    clearTimeout(timer.current);
    if (value && open) show([value], false);
    else if (value) timer.current = setTimeout(() => show([value], false), REST);
    else timer.current = setTimeout(close, LEAVE);
  };

  // The value the sheet stands under wears a wash while it does.
  useEffect(() => {
    if (!open || !about) return;
    about.value.setAttribute("data-showing", "");
    return () => about.value.removeAttribute("data-showing");
  }, [open, about]);

  return {
    about,
    open,
    close,
    props: {
      onPointerOver: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType !== "touch") point(valueOf(event));
      },
      onPointerLeave: () => point(null),
      onFocus: (event: FocusEvent<HTMLElement>) => {
        const record = recordOf(event);
        const value = record ? null : valueOf(event);
        if (!record && !value) return;
        close();
        const { target } = event;
        if (!target.matches(":focus-visible")) return;
        timer.current = setTimeout(() => {
          if (document.activeElement !== target) return;
          if (value) return show([value], false);
          const values = valuesInSight(target);
          if (values.length > 0) show(values, true, record);
        }, REST);
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (recordOf(event) ?? valueOf(event)) close();
      },
      onKeyDownCapture: (event: KeyboardEvent<HTMLElement>) => {
        // Enter opens the record, whose own details say the same, or what changes the value.
        if (event.key === "Enter" && (recordOf(event) ?? valueOf(event))) close();
        if (event.key !== "Escape" || event.nativeEvent.isComposing || !open) return;
        // Before the record hears it: the sheet goes first, then whatever Escape does there.
        event.preventDefault();
        event.stopPropagation();
        close();
      },
    },
  };
}

/** A part of the sheet: what it says, and the name of each value it says it of. */
type Part = { names: string[]; says: ReactNode; unknown?: DatabaseUnknown };

/** What the sheet says of a record's values, each reason once for all it is the reason of. */
function partsOf(
  item: DatabaseItem | undefined,
  properties: readonly DatabaseProperty[],
  about: readonly string[],
): Part[] {
  const parts: Part[] = [];
  for (const id of about) {
    const property = propertyById(properties, id);
    const hint = item && property ? hintOf(property, item) : null;
    if (!property || !hint) continue;
    if ("details" in hint) {
      parts.push({ names: [property.label], says: hint.details });
      continue;
    }
    const same = parts.find((part) => part.unknown?.reason === hint.reason);
    if (same) same.names.push(property.label);
    else parts.push({ names: [property.label], says: hint.reason, unknown: hint });
  }
  return parts;
}

/**
 * What stands in the sheet, each part under its values' names where the sheet is about several. One
 * value needs no name, but its word where the cell has cut it.
 */
function DetailsParts({ parts, about }: { parts: readonly Part[]; about: About }) {
  const { announce } = useDatabaseView("ValueDetails");
  const box = useRef<HTMLDivElement>(null);
  // The focus stays on the record, so what the keys opened is said, each part after its names.
  useEffect(() => {
    if (!about.keys || !box.current) return;
    const said = [...box.current.querySelectorAll<HTMLElement>("[data-of]")].map(
      (part) => `${part.dataset.of}: ${part.innerText.trim().replace(/\s*\n\s*/g, ", ")}`,
    );
    announce(said.join(". "));
  }, [about, announce]);
  return (
    <div ref={box} className="flex flex-col gap-2.5">
      {parts.map(({ names, says, unknown }) => {
        const over = about.named ? names.join(", ") : about.cut ? unknown?.word : undefined;
        return (
          <div key={names[0]} className="flex flex-col gap-0.5">
            {over !== undefined && <span className="text-xs text-fg-muted">{over}</span>}
            <div data-of={names.join(", ")}>{says}</div>
          </div>
        );
      })}
    </div>
  );
}

function DetailsSheet({ about, close }: { about: About; close: () => void }) {
  const { items, properties } = useDatabaseView("ValueDetails");
  const parts = partsOf(
    items.find((entry) => entry.id === about.item),
    properties,
    about.properties,
  );
  const empty = parts.length === 0;
  // The records changed under it: the value has nothing more to say, or is gone.
  useEffect(() => {
    if (empty || !about.value.isConnected) close();
  });
  if (empty) return null;
  return (
    <HoverCardContent
      {...(about.card
        ? { anchor: about.card, side: "right", sideOffset: 8 }
        : // Its words start under the value's own.
          { anchor: about.value, sideOffset: 4, alignOffset: -8 })}
      // Nothing in it is to press, and it lies over the next records' values: a pointer that
      // runs down a column goes through it and meets them. Where the window is too low for all of
      // it, the end is cut and not the start.
      className="pointer-events-none max-h-(--available-height) w-auto max-w-80 min-w-0 overflow-hidden rounded-lg p-3 text-sm"
    >
      <DetailsParts parts={parts} about={about} />
    </HoverCardContent>
  );
}

/** The one sheet of a view: about a value under the pointer, or about a record for the keys. */
export function ValueDetailsSheet({
  about,
  open,
  close,
}: Omit<ReturnType<typeof useValueDetails>, "props">) {
  return (
    <HoverCard
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      {about && <DetailsSheet about={about} close={close} />}
    </HoverCard>
  );
}
