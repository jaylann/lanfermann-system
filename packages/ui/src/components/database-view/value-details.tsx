"use client";

import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type SyntheticEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import { HoverCard, HoverCardContent } from "@/components/hover-card/hover-card";
import { cn } from "@/lib/cn";

import { itemOfPlace, useDatabaseView } from "./database-view-context";
import { hasReason, showsValue } from "./database-view-value";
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
  /** The properties whose unknown value's word is cut where it stands: the sheet says it in full. */
  cut: string[];
  /**
   * What opened it: a pointer on the value, a finger on an unknown one's word, or the keyboard's
   * focus on the value or on the whole record. A record's keeps the focus where it is, so what the
   * sheet says is read out.
   */
  by: "pointer" | "finger" | "value" | "record";
};

/** How long a pointer or the focus rests before the sheet opens, and how long it stays after. */
const REST = 600;
const LEAVE = 300;
type Timer = ReturnType<typeof setTimeout>;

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
    const unknown = unknownOf(property, item);
    return unknown && hasReason(unknown) ? unknown : null;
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
 * `data-value-details` of what stands for several values at once (a card's line of unknown ones):
 * their properties' ids, one per line of text, since an id may hold a space.
 */
export const hintIds = (properties: readonly DatabaseProperty[]): string =>
  properties.map(({ id }) => id).join("\n");

/** The ids of the properties a value stands for. */
const idsOf = (value: HTMLElement): string[] => value.dataset.valueDetails?.split("\n") ?? [];

/** A finger's room, in px, as every small control has it (`touch.css`). */
const FINGER = 44;

/** Where a press is: on what, and at which point of the window. */
type Press = { target: EventTarget | null; clientX: number; clientY: number };

/**
 * The unknown value of a view whose word a finger is on: on the word itself or within a finger's
 * room of it, since „k. A.“ is far smaller than that. What else the finger is on, another value or a
 * key of its own, keeps its press; the key that holds the word itself does not. Nor is a finger on a
 * word that lies out of sight there, under a table's pinned title.
 */
function wordUnder(view: Element, { target, clientX, clientY }: Press): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const record = target.closest("[data-selection-item]");
  if (!record || !inView(record, view)) return null;
  const on = target.closest("[data-value-details], a, button, input, label");
  const words = record.querySelectorAll<HTMLElement>(
    '[data-value-details] [data-slot="database-view-unknown"]',
  );
  for (const word of words) {
    const value = word.closest<HTMLElement>("[data-value-details]")!;
    if (on && record.contains(on) && !on.contains(word)) continue;
    const { left, right, top, bottom } = word.getBoundingClientRect();
    // The point of the word that is nearest to the finger.
    const x = Math.min(Math.max(clientX, left + 1), right - 1);
    const y = Math.min(Math.max(clientY, top + 1), bottom - 1);
    const besideX = Math.max(0, (FINGER - (right - left)) / 2);
    const besideY = Math.max(0, (FINGER - (bottom - top)) / 2);
    const inside =
      clientX >= left - besideX &&
      clientX <= right + besideX &&
      clientY >= top - besideY &&
      clientY <= bottom + besideY;
    if (inside && value.contains(document.elementFromPoint(x, y))) return value;
  }
  return null;
}

/** Where an event of the browser's own was, if it was a press at all. */
function pressOf(event: Event): Press | null {
  const at = "changedTouches" in event ? (event as TouchEvent).changedTouches[0] : event;
  return at && "clientX" in at && "clientY" in at
    ? { target: event.target, clientX: Number(at.clientX), clientY: Number(at.clientY) }
    : null;
}

/** Whether any of the view's records is chosen. */
const isChoosing = (view: HTMLElement) =>
  view.querySelector('[data-selection-item][aria-selected="true"]') !== null;

/** Whether the word in an unknown value's place has no room to be read whole. */
function isCut(value: HTMLElement): boolean {
  const word = value.querySelector('[data-slot="database-view-unknown"]');
  return word !== null && word.scrollWidth > word.clientWidth;
}

/** Whether what changes the value, or one of a line's, stands open. */
const isOpen = (value: HTMLElement) =>
  value.matches('[aria-expanded="true"]') || value.querySelector('[aria-expanded="true"]') !== null;

/**
 * The hints of a view's values: one sheet for all of them, opened by a pointer that rests on a
 * value, by a finger on the word of an unknown one, and by the keyboard's focus that rests on a
 * record, or on a value that is a key. `opens` says whether the view's records open. `props`
 * go on the view's own element and hear for all of it: a table can hold hundreds of such values,
 * so a value only says that it has a hint (`data-value-details`, its property's id, or several as
 * `hintIds` writes them) and carries no listener. The rest goes to `ValueDetailsSheet`.
 *
 * The keyboard and the pointer wait each on its own. Rows that scroll come to lie under a mouse
 * nobody touches, and the browser reports a value under it: once the keyboard's focus has come to a
 * record, that counts for nothing until the mouse itself has moved.
 */
export function useValueDetails(board: boolean, opens: boolean) {
  const [about, setAbout] = useState<About | null>(null);
  const [open, setOpen] = useState(false);
  const waits = useRef<{ pointer?: Timer; keys?: Timer }>({});
  /** The value under the pointer, and where the pointer was last seen to move. */
  const under = useRef<HTMLElement | null>(null);
  const seenAt = useRef<{ x: number; y: number } | null>(null);
  /** The keyboard's focus is on a record or a value, and the pointer has not moved to one since. */
  const keysLead = useRef(false);
  /** The press that is under way is a finger's: a click by itself doesn't say so in every browser. */
  const byFinger = useRef(false);
  /** The value whose sheet stood open as that press began: the focus it moves may close it. */
  const openAtPress = useRef<HTMLElement | null>(null);

  const stopWaiting = () => {
    clearTimeout(waits.current.pointer);
    clearTimeout(waits.current.keys);
  };
  useEffect(() => stopWaiting, []);
  const close = () => {
    stopWaiting();
    setOpen(false);
  };
  const show = (values: HTMLElement[], by: About["by"], record: HTMLElement | null = null) => {
    const [value] = values;
    // While what changes the value stands open, its hint stays away.
    if (!value?.isConnected || isOpen(value)) return close();
    setAbout({
      item: itemIdAt(value),
      properties: values.flatMap(idsOf),
      named: values.length > 1,
      value,
      card: board && values.length > 1 ? record : null,
      cut: values.filter(isCut).flatMap(idsOf),
      by,
    });
    setOpen(true);
  };
  /** The pointer has come to a value, or left the last one. */
  const point = (value: HTMLElement | null) => {
    if (value === under.current) return;
    under.current = value;
    if (keysLead.current) return;
    clearTimeout(waits.current.pointer);
    const own = open && about?.by === "pointer";
    if (value && own) show([value], "pointer");
    else if (value) waits.current.pointer = setTimeout(() => show([value], "pointer"), REST);
    else if (own) waits.current.pointer = setTimeout(close, LEAVE);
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
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "touch") return;
        const from = seenAt.current;
        const at = { x: event.clientX, y: event.clientY };
        seenAt.current = at;
        if (!keysLead.current || (from?.x === at.x && from.y === at.y)) return;
        const value = valueOf(event);
        if (!value) return;
        keysLead.current = false;
        under.current = null;
        point(value);
      },
      onPointerLeave: () => {
        seenAt.current = null;
        point(null);
      },
      onFocus: (event: FocusEvent<HTMLElement>) => {
        const record = recordOf(event);
        const value = record ? null : valueOf(event);
        if (!record && !value) return;
        close();
        const { target } = event;
        if (!target.matches(":focus-visible")) return;
        keysLead.current = true;
        waits.current.keys = setTimeout(() => {
          if (document.activeElement !== target) return;
          if (value) return show([value], "value");
          const values = valuesInSight(target);
          if (values.length > 0) show(values, "record", record);
        }, REST);
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!(recordOf(event) ?? valueOf(event))) return;
        keysLead.current = false;
        close();
      },
      onPointerDownCapture: (event: PointerEvent<HTMLElement>) => {
        byFinger.current = event.pointerType === "touch";
        openAtPress.current = open ? (about?.value ?? null) : null;
      },
      // The finger went on to scroll: no click comes of it.
      onPointerCancelCapture: () => {
        byFinger.current = false;
      },
      onClickCapture: (event: MouseEvent<HTMLElement>) => {
        const finger = byFinger.current;
        byFinger.current = false;
        // A click a script or a screen reader makes (`detail` 0) is at no point of the page.
        if (!finger || event.detail === 0) return;
        const view = event.currentTarget;
        const value = wordUnder(view, event);
        if (!value) return;
        // Without a record to open, its key is the only way a finger has to fill the value in, and
        // once records are chosen there a tap goes on choosing.
        if (!opens && (value.matches("button") || isChoosing(view))) return;
        // Before the record or the key hears it: the press is the word's alone.
        event.preventDefault();
        event.stopPropagation();
        if (openAtPress.current === value) close();
        else show([value], "finger");
      },
      onKeyDownCapture: (event: KeyboardEvent<HTMLElement>) => {
        byFinger.current = false;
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
type Part = {
  names: string[];
  says: ReactNode;
  unknown?: DatabaseUnknown;
  /** The word has no room where it stands, so it is said here. */
  cut?: boolean;
};

/** What the sheet says of a record's values, each reason once for all it is the reason of. */
function partsOf(
  item: DatabaseItem | undefined,
  properties: readonly DatabaseProperty[],
  { properties: about, cut }: About,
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
    const isCut = cut.includes(id);
    const same = parts.find((part) => part.unknown?.reason === hint.reason);
    if (same) {
      same.names.push(property.label);
      same.cut ||= isCut;
    } else parts.push({ names: [property.label], says: hint.reason, unknown: hint, cut: isCut });
  }
  return parts;
}

/**
 * What stands in the sheet, each part under its values' names where the sheet is about several. One
 * value needs no name. A word that is cut where it stands is said in full before its reason.
 */
function DetailsParts({ parts, about }: { parts: readonly Part[]; about: About }) {
  const { announce } = useDatabaseView("ValueDetails");
  const box = useRef<HTMLDivElement>(null);
  // The focus stays on the record, so what the keys opened is said, each part after its names.
  useEffect(() => {
    if (about.by !== "record" || !box.current) return;
    const said = [...box.current.querySelectorAll<HTMLElement>("[data-of]")].map(
      (part) => `${part.dataset.of}: ${part.innerText.trim().replace(/\s*\n\s*/g, ", ")}`,
    );
    announce(said.join(". "));
  }, [about, announce]);
  return (
    <div ref={box} className="flex flex-col gap-2.5">
      {parts.map(({ names, says, unknown, cut }) => {
        const over = [about.named && names.join(", "), cut && unknown?.word].filter(Boolean);
        return (
          <div key={names[0]} className="flex flex-col gap-0.5">
            {over.length > 0 && <span className="text-xs text-fg-muted">{over.join(": ")}</span>}
            <div data-of={names.join(", ")}>{says}</div>
          </div>
        );
      })}
    </div>
  );
}

/** What the sheet needs of `useValueDetails`. */
type Sheet = Omit<ReturnType<typeof useValueDetails>, "props">;

function DetailsSheet({ about, open, close }: Omit<Sheet, "about"> & { about: About }) {
  const { items, properties } = useDatabaseView("ValueDetails");
  const parts = partsOf(
    items.find((entry) => entry.id === about.item),
    properties,
    about,
  );
  const empty = parts.length === 0;
  // The records changed under it: the value has nothing more to say, or is gone. Only while it is
  // open: a closed one still knows its last value, and must not stop the wait for the next.
  useEffect(() => {
    if (open && (empty || !about.value.isConnected)) close();
  });
  if (empty) return null;
  return (
    <HoverCardContent
      {...(about.card
        ? { anchor: about.card, side: "right", sideOffset: 8 }
        : // Its words start under the value's own.
          { anchor: about.value, sideOffset: 4, alignOffset: -8 })}
      // Nothing in it is to press, and it lies over the next records' values: a pointer that
      // runs down a column goes through it and meets them, where a finger on it would open one of
      // those records. Where the window is too low for all of it, the end is cut and not the start.
      className={cn(
        "max-h-(--available-height) w-auto max-w-80 min-w-0 overflow-hidden rounded-lg p-3 text-sm",
        about.by !== "finger" && "pointer-events-none",
      )}
    >
      <DetailsParts parts={parts} about={about} />
    </HoverCardContent>
  );
}

/** The one sheet of a view: about a value under the pointer, or about a record for the keys. */
export function ValueDetailsSheet({ about, open, close }: Sheet) {
  return (
    <HoverCard
      open={open}
      onOpenChange={(next, { event }) => {
        if (next) return;
        // A press on the word it stands under is the word's, whose click closes the sheet itself:
        // closed here already, that click would open it again.
        const view = about?.by === "finger" && about.value.closest('[data-slot="database-view"]');
        const press = view ? pressOf(event) : null;
        if (!view || !press || wordUnder(view, press) !== about.value) close();
      }}
    >
      {about && <DetailsSheet about={about} open={open} close={close} />}
    </HoverCard>
  );
}
