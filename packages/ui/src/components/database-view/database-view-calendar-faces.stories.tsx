import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";

import { cn } from "@/lib/cn";

import type { DatabaseCalendarEntryContext } from "./calendar/calendar-scope";
import { DatabaseView } from "./database-view";
import { DatabaseViewCalendarNav } from "./database-view-calendar-nav";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewToolbar, DatabaseViewToolbarSpacer } from "./database-view-toolbar";
import type { DatabaseCalendarSpan, DatabaseItem, DatabaseProperty } from "./types";

// A page's own face of a calendar's entries (`calendarEntry`): the bookings of a rehearsal
// studio, of which some are only held for a band and stand hollow (`data-bare`).
const meta = {
  title: "Components/DatabaseViewCalendarFaces",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 900 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const TODAY = "2026-12-17";
const NOW = "2026-12-17T10:40";

const STATE: DatabaseProperty = {
  id: "stand",
  label: "Stand",
  type: "status",
  options: [
    { id: "gehalten", label: "Vorgemerkt", color: "yellow", phase: "todo" },
    { id: "gebucht", label: "Gebucht", color: "blue", phase: "doing" },
    { id: "gespielt", label: "Gespielt", color: "green", phase: "done" },
    { id: "geplatzt", label: "Geplatzt", color: "red", phase: "done" },
  ],
};
const WHEN: DatabaseProperty = { id: "termin", label: "Termin", type: "date", time: true };

const ROWS: [id: string, title: string, state: string, when: string][] = [
  ["p1", "Chor der Volkshochschule", "gespielt", "2026-12-03T18:00"],
  ["p2", "Blechquintett Rosenheim", "gespielt", "2026-12-08T17:00"],
  ["p3", "Trio Halbdunkel", "geplatzt", "2026-12-10T19:00"],
  ["p4", "Klavier stimmen", "gespielt", "2026-12-14"],
  ["p5", "Nachtschicht", "gespielt", "2026-12-14T09:00"],
  ["p6", "Die Kesselflicker", "gespielt", "2026-12-15T10:00"],
  ["p7", "Schulband der Realschule", "gehalten", "2026-12-15T14:00"],
  ["p8", "Trio Halbdunkel", "geplatzt", "2026-12-16T11:00"],
  ["p9", "Nachtschicht", "gebucht", "2026-12-17T09:00"],
  ["p10", "Tonprobe Adventskonzert", "gehalten", "2026-12-17T11:00"],
  ["p11", "Die Kesselflicker", "gebucht", "2026-12-17T11:00"],
  ["p12", "Blechquintett Rosenheim", "gehalten", "2026-12-18T09:30"],
  ["p13", "Umbau der Bühne", "gehalten", "2026-12-18"],
  ["p14", "Chor der Volkshochschule", "gebucht", "2026-12-18T13:00"],
  ["p15", "Schulband der Realschule", "gehalten", "2026-12-19T10:00"],
  ["p16", "Weihnachtsfeier Feuerwehr", "gebucht", "2026-12-19T13:00"],
  ["p17", "Trio Halbdunkel", "gehalten", "2026-12-22T19:00"],
  ["p18", "Silvesterprobe", "gebucht", "2026-12-30T16:00"],
];

const ITEMS: DatabaseItem[] = ROWS.map(([id, title, stand, termin]) => ({
  id,
  title,
  values: { stand, termin },
}));

const isHeld = (item: DatabaseItem) => item.values.stand === "gehalten";
/** Held for a band that never came, and one whose request is being answered. */
const MISSED = "p7";
const ASKING = "p15";

/**
 * The page's face: its time and who plays. What is only held is hollow, with an edge of the
 * page's own in place of the wash; none any more once it was missed, and faint as a whole while
 * the request is being answered.
 */
function Face({ item, room, time }: { item: DatabaseItem } & DatabaseCalendarEntryContext) {
  const card = room === "week" || room === "day";
  const held = isHeld(item);
  return (
    <span
      data-bare={held}
      className={cn(
        "flex min-w-0 flex-1 overflow-hidden text-sm",
        card ? "flex-col rounded-md px-1.5 py-0.5" : "items-center gap-1.5 rounded-sm px-1",
        held && item.id !== MISSED ? "border border-dashed border-line" : "m-px",
        item.id === MISSED && "line-through",
        item.id === ASKING && "opacity-75",
      )}
    >
      {time !== null && <span className="shrink-0 text-xs tabular-nums">{time}</span>}
      <span className={cn("min-w-0 truncate", !held && "font-medium")}>{item.title}</span>
      {held && <span className="sr-only">, nur vorgemerkt</span>}
    </span>
  );
}

function Studio({
  span = "week",
  date = TODAY,
  chosen,
}: {
  span?: DatabaseCalendarSpan;
  date?: string;
  chosen?: string[];
}) {
  const [items, setItems] = useState(ITEMS);
  return (
    <DatabaseView
      aria-label="Proberaum"
      properties={[STATE, WHEN]}
      items={items}
      onItemsChange={(next) => setItems(next)}
      views={[
        {
          id: "plan",
          label: "Plan",
          type: "calendar",
          calendar: { date: "termin", span },
          shown: ["stand"],
        },
      ]}
      defaultCalendarDate={date}
      defaultSelected={chosen}
      today={TODAY}
      now={NOW}
    >
      <DatabaseViewToolbar>
        <DatabaseViewToolbarSpacer />
        <DatabaseViewCalendarNav />
      </DatabaseViewToolbar>
      <DatabaseViewContent calendarEntry={(item, context) => <Face item={item} {...context} />} />
    </DatabaseView>
  );
}

const card = (id: string) => `[data-calendar-entry="${id}"]`;

/**
 * A week in which some bookings are only held: hollow, on the page's ground, also on a day gone
 * by. Its highlight, its focus ring and its chosen look are the calendar's.
 */
export const HeldWeek: Story = {
  parameters: {
    visual: {
      target: card("p12"),
      motion: [
        { name: "point", hover: card("p12"), frames: 6 },
        { name: "choose", click: card("p12"), frames: 8 },
      ],
    },
  },
  render: () => <Studio />,
};

/**
 * Held and booked ones chosen together, in the hours and in the strip of days alone: the edge is
 * whole on each, whatever the face draws.
 */
export const HeldChosen: Story = {
  render: () => <Studio chosen={["p7", "p9", "p10", "p12", "p13", "p15", "p16"]} />,
};

/** One day, two at the same hour. */
export const HeldDay: Story = {
  render: () => <Studio span="day" />,
};

/** In a month an entry has no wash to leave out: the face is hollow by its edge alone. */
export const HeldMonth: Story = {
  parameters: { visual: { target: card("p12") } },
  render: () => <Studio span="month" chosen={["p13", "p14"]} />,
};

/** On a phone: the day picked under its month, in full. */
export const HeldPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Studio span="month" />,
};

/** On a phone in the hours. */
export const HeldPhoneDay: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Studio />,
};

/** The hollow card keeps what the calendar draws on it, and so does its copy under the pointer. */
export const HeldRead: Story = {
  render: () => <Studio />,
  play: async ({ canvasElement, step }) => {
    const entry = (id: string) => canvasElement.querySelector<HTMLElement>(card(id))!;
    const cell = (id: string) => entry(id).querySelector<HTMLElement>('[role="gridcell"]')!;
    await waitFor(() => expect(entry("p12")).not.toBeNull());
    /** A colour as the browser writes it, in the story's place. */
    const drawn = (value: string) => {
      const probe = entry("p12").parentElement!.appendChild(document.createElement("span"));
      probe.style.backgroundColor = value;
      const colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return colour;
    };
    const ground = drawn("var(--lf-ground)");
    const fill = (id: string) => getComputedStyle(entry(id)).backgroundColor;

    await step("Nur vorgemerkt steht auf dem Grund der Seite, gebucht auf dem des Stands", () => {
      void expect(fill("p12")).toBe(ground);
      void expect(getComputedStyle(entry("p12")).color).toBe(drawn("var(--lf-text)"));
      // `data-bare={false}`, as React writes it, is not bare.
      void expect(cell("p14").querySelector("[data-bare]")).toHaveAttribute("data-bare", "false");
      void expect(fill("p14")).not.toBe(ground);
    });

    await step("Gewählt trägt es den Ton und die Kante über seiner eigenen", async () => {
      await userEvent.click(entry("p12"));
      await waitFor(() => expect(entry("p12")).toHaveAttribute("data-selected"));
      await expect(fill("p12")).toBe(drawn("var(--lf-tint)"));
      // The edge is a layer of the calendar's over the face, whatever the face is.
      const edge = (id: string) => getComputedStyle(cell(id), "::after");
      await expect(edge("p12").borderTopWidth).toBe("2px");
      await expect(edge("p12").zIndex).toBe("1");
      await expect(edge("p14").borderTopWidth).toBe("0px");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(entry("p12")).not.toHaveAttribute("data-selected"));
      await expect(fill("p12")).toBe(ground);
    });

    await step("Getragen ist auch die Kopie hohl", async () => {
      const face = entry("p12");
      const box = face.getBoundingClientRect();
      const at = (type: string, x: number, y: number) =>
        face.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 1,
            pointerType: "mouse",
            isPrimary: true,
            buttons: 1,
            clientX: x,
            clientY: y,
          }),
        );
      at("pointerdown", box.x + 20, box.y + 10);
      at("pointermove", box.x + 30, box.y + 10);
      const copy = () =>
        document.querySelector<HTMLElement>('[data-slot="database-view-carry-face"]');
      await waitFor(() => expect(copy()).not.toBeNull());
      await expect(getComputedStyle(copy()!).backgroundColor).toBe(ground);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(copy()).toBeNull());
      at("pointerup", box.x + 30, box.y + 10);
    });
  },
};
