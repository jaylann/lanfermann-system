"use client";

import { PreviewCard } from "@base-ui/react/preview-card";
import {
  createContext,
  type FocusEvent,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { HoverCard, HoverCardContent } from "@/components/hover-card/hover-card";
import { cn } from "@/lib/cn";

import { useDatabaseView } from "./database-view-context";
import { holdsEntries } from "./item-menu";
import { propertyById } from "./model";
import type { DatabaseItem, DatabaseProperty } from "./types";

/** The value a trigger stands for, by the ids of its record and its property. */
type ValueRef = { item: string; property: string };
/** What the keyboard's sheet is about: all of a record's values in sight that have details. */
type RecordRef = {
  item: string;
  properties: string[];
  /** The card the sheet stands beside, on a board. */
  card: Element | null;
};
type Handle = ReturnType<typeof PreviewCard.createHandle<ValueRef>>;

/** How long the keyboard rests on a record before its details open: as long as a pointer does. */
const REST = 600;

/** The record of this view that an event is about: not a popup's part, nor an inner view's. */
function recordOf({ target, currentTarget }: SyntheticEvent<HTMLElement>): HTMLElement | null {
  return target instanceof HTMLElement &&
    target.matches("[data-selection-item]") &&
    target.closest('[data-slot="database-view"]') === currentTarget
    ? target
    : null;
}

const HandleContext = createContext<Handle | null>(null);

/** The details of a record's value, where its property has some for this record. */
export function detailsOf(property: DatabaseProperty, item: DatabaseItem): ReactNode {
  const node = "details" in property ? property.details?.(item) : undefined;
  return holdsEntries(node) ? node : null;
}

/**
 * The triggers of a record whose values stand in sight, in their order. One that the table has
 * scrolled away or keeps under its pinned title is not: a sheet there would point at nothing.
 */
function triggersInSight(record: Element): HTMLElement[] {
  return [...record.querySelectorAll<HTMLElement>("[data-value-details]")].filter((trigger) => {
    const { left, top, height } = trigger.getBoundingClientRect();
    return height > 0 && trigger.contains(document.elementFromPoint(left + 1, top + height / 2));
  });
}

/**
 * The details of a view's values: one sheet for all of them, opened by a pointer that rests on a
 * value and by the keyboard's focus that rests on a record. `props` go on the view's own element,
 * the rest to `ValueDetailsProvider`.
 */
export function useValueDetails(board: boolean) {
  const handle = useMemo(() => PreviewCard.createHandle<ValueRef>(), []);
  const [record, setRecord] = useState<RecordRef | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const show = (element: HTMLElement) => {
    const triggers = triggersInSight(element);
    const [first] = triggers;
    if (!first) return;
    setRecord({
      item: element.dataset.selectionItem ?? "",
      properties: triggers.map((trigger) => trigger.dataset.valueDetails ?? ""),
      card: board ? element : null,
    });
    handle.open(first.id);
  };
  const close = () => {
    clearTimeout(timer.current);
    if (handle.isOpen) handle.close();
  };

  return {
    handle,
    record,
    setRecord,
    props: {
      onFocus: (event: FocusEvent<HTMLElement>) => {
        const focused = recordOf(event);
        if (!focused) return;
        close();
        if (!focused.matches(":focus-visible")) return;
        timer.current = setTimeout(() => {
          if (document.activeElement === focused) show(focused);
        }, REST);
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (recordOf(event)) close();
      },
      onKeyDownCapture: (event: KeyboardEvent<HTMLElement>) => {
        // Enter opens the record, whose own details say the same.
        if (event.key === "Enter" && recordOf(event)) close();
        if (event.key !== "Escape" || event.nativeEvent.isComposing || !handle.isOpen) return;
        // Before the record hears it: the sheet goes first, then whatever Escape does there.
        event.preventDefault();
        event.stopPropagation();
        close();
      },
    },
  };
}

/** Around a value that may have details: what a pointer rests on, over a dotted line. */
export function ValueDetails({
  item,
  property,
  place,
  has,
  spread,
  children,
}: {
  item: DatabaseItem;
  property: DatabaseProperty;
  place: "row" | "card";
  /** The value has details now. Without them nothing shows and nothing opens. */
  has: boolean;
  /** The value takes the whole width of its place (`PropertyEditor`). */
  spread?: boolean;
  children: ReactElement;
}) {
  const handle = useContext(HandleContext);
  const id = useId();
  if (!handle) return children;
  return (
    <PreviewCard.Trigger
      handle={handle}
      id={id}
      payload={{ item: item.id, property: property.id }}
      render={(props, { open }) => (
        <span
          {...props}
          // Not Base UI's own word for it, by which a table holds its columns (`useHeldFit`): who
          // only looks at a value is not at work on it.
          data-popup-open={undefined}
          data-showing={open ? "" : undefined}
        />
      )}
      data-slot="database-view-value-details-trigger"
      data-value-details={has ? property.id : undefined}
      className={cn(
        "inline-flex max-w-full min-w-0 items-center rounded-sm transition-[background-color] spring-snap",
        spread && "w-full",
        // A value that is a key has a wash of its own.
        "not-has-[button]:data-showing:bg-hover",
        has &&
          "[&_.truncate]:underline [&_.truncate]:decoration-fg-muted [&_.truncate]:decoration-dotted [&_.truncate]:decoration-1 [&_.truncate]:underline-offset-[3px]",
        place === "card" && "-mx-1 max-w-[calc(100%+0.5rem)]",
      )}
    >
      {children}
    </PreviewCard.Trigger>
  );
}

type Part = { property: DatabaseProperty; details: ReactNode };

/** What stands in the sheet, each part under its value's name where there are several. */
function DetailsParts({ parts, record }: { parts: readonly Part[]; record: RecordRef | null }) {
  const { announce } = useDatabaseView("ValueDetails");
  const box = useRef<HTMLDivElement>(null);
  // The focus stays on the record, so what the keys opened is said, each part after its name.
  useEffect(() => {
    if (!record || !box.current) return;
    const said = [...box.current.querySelectorAll<HTMLElement>("[data-of]")].map(
      (part) => `${part.dataset.of}: ${part.innerText.trim().replace(/\s*\n\s*/g, ", ")}`,
    );
    announce(said.join(". "));
  }, [record, announce]);
  return (
    <div ref={box} className="flex flex-col gap-2.5">
      {parts.map(({ property, details }) => (
        <div key={property.id} className="flex flex-col gap-0.5">
          {parts.length > 1 && <span className="text-xs text-fg-muted">{property.label}</span>}
          <div data-of={property.label}>{details}</div>
        </div>
      ))}
    </div>
  );
}

/** The one sheet of a view: about a value under the pointer, or about a record for the keys. */
function DetailsSheet({ value, record }: { value?: ValueRef; record: RecordRef | null }) {
  const { items, properties } = useDatabaseView("ValueDetails");
  const id = record?.item ?? value?.item;
  const item = items.find((entry) => entry.id === id);
  const about = record?.properties ?? (value ? [value.property] : []);
  const parts = about.flatMap((name): Part[] => {
    const property = propertyById(properties, name);
    const details = item && property ? detailsOf(property, item) : null;
    return property && details !== null ? [{ property, details }] : [];
  });
  if (parts.length === 0) return null;
  const card = parts.length > 1 ? (record?.card ?? undefined) : undefined;
  return (
    <HoverCardContent
      {...(card
        ? { anchor: card, side: "right", sideOffset: 8 }
        : // Its words start under the value's own.
          { sideOffset: 4, alignOffset: -8 })}
      // Nothing in it is to press, and it lies over the next records' values: a pointer that
      // runs down a column goes through it and meets them. Where the window is too low for all of
      // it, the end is cut and not the start.
      className="pointer-events-none max-h-(--available-height) w-auto max-w-80 min-w-0 overflow-hidden rounded-lg p-3 text-sm"
    >
      <DetailsParts parts={parts} record={record} />
    </HoverCardContent>
  );
}

/** Around the parts of a view: gives their values the sheet, and holds it. */
export function ValueDetailsProvider({
  handle,
  record,
  setRecord,
  children,
}: Omit<ReturnType<typeof useValueDetails>, "props"> & { children: ReactNode }) {
  return (
    <HandleContext value={handle}>
      {children}
      <HoverCard
        handle={handle}
        onOpenChange={(open, details) => {
          if (!open) return;
          const { trigger, reason } = details;
          if (
            !trigger?.hasAttribute("data-value-details") ||
            // While what changes the value stands open, its details stay away.
            trigger.querySelector('[aria-expanded="true"]')
          ) {
            details.cancel();
            // The value the pointer came from has its sheet no longer.
            if (reason === "trigger-hover" && handle.isOpen) handle.close();
          } else if (reason !== "imperative-action") setRecord(null);
        }}
      >
        {({ payload }) => <DetailsSheet value={payload} record={record} />}
      </HoverCard>
    </HandleContext>
  );
}
