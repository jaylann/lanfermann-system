import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, screen, userEvent, waitFor, within } from "storybook/test";

import { Field, FieldDescription, FieldLabel } from "@/components/field/field";
import { TimeField } from "@/components/time-field/time-field";
import { cn } from "@/lib/cn";

import type { DatabaseCalendarEntryContext } from "./calendar/calendar-scope";
import { DatabaseView } from "./database-view";
import { DatabaseViewCalendarNav } from "./database-view-calendar-nav";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewToolbar, DatabaseViewToolbarSpacer } from "./database-view-toolbar";
import type { DatabaseCalendarSpan, DatabaseItem, DatabaseProperty } from "./types";

// The appointment that is open in a page's composer, which the calendar keeps in sight
// (`calendarKeeps`): the plan of a joinery on its fullest days.
const meta = {
  title: "Components/DatabaseViewCalendarKeeps",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 900 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const TODAY = "2026-12-15";
const NOW = "2026-12-15T10:40";

const KIND: DatabaseProperty = {
  id: "art",
  label: "Art",
  type: "status",
  options: [
    { id: "aufmass", label: "Aufmaß", color: "blue", phase: "todo" },
    { id: "werkstatt", label: "Werkstatt", color: "orange", phase: "doing" },
    { id: "montage", label: "Montage", color: "purple", phase: "doing" },
    { id: "abnahme", label: "Abnahme", color: "green", phase: "done" },
    { id: "buero", label: "Büro", color: "gray" },
    { id: "ausgefallen", label: "Ausgefallen", color: "red", phase: "done" },
  ],
};
const WHEN: DatabaseProperty = {
  id: "termin",
  label: "Termin",
  type: "date",
  time: true,
  timeRequired: true,
};

const ROWS: [title: string, kind: string, when: string][] = [
  ["Aufmaß Haustür, Hausverwaltung Kern", "aufmass", "2026-12-09T10:15"],
  ["Fensterbänke montieren", "montage", "2026-12-10T08:00"],
  ["Esstisch schleifen und ölen", "werkstatt", "2026-12-11T07:30"],
  ["Theke vormontieren", "werkstatt", "2026-12-15T08:00"],
  ["Aufmaß Dachausbau, Familie Seidl", "aufmass", "2026-12-15T14:30"],
  // Wednesday: four within half an hour.
  ["Küchenfronten lackieren", "werkstatt", "2026-12-16T07:30"],
  ["Lieferung Beschläge", "buero", "2026-12-16T09:00"],
  ["Treppe ölen, Familie Öztürk", "montage", "2026-12-16T09:00"],
  ["Aufmaß Garderobe, Praxis Dr. Lang", "aufmass", "2026-12-16T09:15"],
  ["Schubkästen einpassen", "werkstatt", "2026-12-16T09:30"],
  ["Abnahme Einbauschrank", "abnahme", "2026-12-16T13:00"],
  // Thursday: nine over the day.
  ["Werkstattbesprechung", "buero", "2026-12-17T07:15"],
  ["Leimholz abholen", "buero", "2026-12-17T08:00"],
  ["Esstisch ausliefern, Familie Brandl", "montage", "2026-12-17T09:30"],
  ["Furnier sortieren", "werkstatt", "2026-12-17T10:30"],
  ["Kundengespräch Familie Wolf", "buero", "2026-12-17T11:15"],
  ["Montage Garderobe, Praxis Dr. Lang", "ausgefallen", "2026-12-17T12:30"],
  ["Abnahme Fensterbänke", "abnahme", "2026-12-17T13:30"],
  ["Lack nachbestellen", "buero", "2026-12-17T14:15"],
  ["Angebot Dachausbau schreiben", "buero", "2026-12-17T15:00"],
  // Friday: two at the same time.
  ["Theke montieren, Café Kornblume", "montage", "2026-12-18T09:00"],
  ["Maschinen warten", "werkstatt", "2026-12-18T09:00"],
  ["Abnahme Theke", "abnahme", "2026-12-18T16:30"],
  ["Rechnungen zum Jahresende", "buero", "2026-12-22T09:00"],
];
const ITEMS: DatabaseItem[] = ROWS.map(([title, art, termin], at) => ({
  id: `t${at}`,
  title,
  values: { art, termin },
}));
/** The appointment being written: „Treppe nachmessen“, planned for the end of a full day. */
const WRITTEN = "neu";
const written = (on: string, at: string): DatabaseItem => ({
  id: WRITTEN,
  title: "Treppe nachmessen, Familie Seidl",
  values: { art: "aufmass", termin: `${on}T${at}` },
});

/** The page's face: as the view's, and the appointment being written hollow with a dashed edge. */
function PageFace({ item, room, time }: { item: DatabaseItem } & DatabaseCalendarEntryContext) {
  const card = room === "week" || room === "day";
  const open = item.id === WRITTEN;
  return (
    <span
      data-bare={open}
      className={cn(
        "flex min-w-0 flex-1 overflow-hidden text-sm",
        card ? "flex-col rounded-md px-2 py-0.5" : "items-center gap-1.5 rounded-sm px-1",
        open ? "border border-dashed border-accent" : "m-px",
      )}
    >
      {time !== null && <span className="shrink-0 text-xs tabular-nums">{time}</span>}
      <span className="min-w-0 truncate font-medium">{item.title}</span>
    </span>
  );
}

type PlannerProps = {
  span?: DatabaseCalendarSpan;
  /** The day and the time the written appointment stands at first. */
  on?: string;
  at?: string;
  /** The page draws the entries itself. */
  ownFace?: boolean;
  /** Whether the composer has it open from the start; a click on any opens that one. */
  open?: boolean;
  /** The view's name, where a story shows two. */
  label?: string;
  /** Classes for the calendar's height; its own unless given. */
  height?: string;
};

/** A composer of one field, and the plan beside it that keeps the appointment open in it. */
function Planner({
  span = "month",
  on = "2026-12-17",
  at = "16:30",
  ownFace = false,
  open: opens = true,
  label = "Werkstattplan",
  height,
}: PlannerProps) {
  const [items, setItems] = useState(() => [...ITEMS, written(on, at)]);
  const [open, setOpen] = useState<string | null>(opens ? WRITTEN : null);
  const item = items.find(({ id }) => id === open);
  const [day = "", time = ""] = String(item?.values.termin ?? "").split("T");
  return (
    <div className="flex flex-col gap-4">
      <Field className="w-64">
        <FieldLabel>Beginn</FieldLabel>
        <TimeField
          className="w-36"
          disabled={!item}
          value={time}
          onValueChange={(next) => {
            if (next === "") return;
            setItems((all) =>
              all.map((one) =>
                one.id === open
                  ? { ...one, values: { ...one.values, termin: `${day}T${next}` } }
                  : one,
              ),
            );
          }}
        />
        <FieldDescription>{item?.title ?? "Kein Termin geöffnet"}</FieldDescription>
      </Field>
      <DatabaseView
        aria-label={label}
        properties={[KIND, WHEN]}
        items={items}
        onItemsChange={(next) => setItems([...next])}
        views={[
          {
            id: "plan",
            label: "Plan",
            type: "calendar",
            calendar: { date: "termin", span },
            shown: ["art"],
          },
        ]}
        defaultCalendarDate={on}
        today={TODAY}
        now={NOW}
        onOpen={setOpen}
        openOn="click"
      >
        <DatabaseViewToolbar>
          <DatabaseViewToolbarSpacer />
          <DatabaseViewCalendarNav />
        </DatabaseViewToolbar>
        <DatabaseViewContent
          calendarKeeps={({ id }) => id === open}
          calendarEntry={
            ownFace ? (one, context) => <PageFace item={one} {...context} /> : undefined
          }
          calendarClassName={height}
        />
      </DatabaseView>
    </div>
  );
}

/** The same in a box of a page's width, for the tests, whose window is a phone's. */
function Wide(props: PlannerProps) {
  return (
    <div style={{ width: 1200 }}>
      <Planner height="h-[720px] max-h-none" {...props} />
    </div>
  );
}

const phone = { visual: { viewport: { width: 390, height: 844 } } };

/** In its place by its time, for one that would be the tenth of its day; „+n“ counts the others. */
export const Month: Story = { render: () => <Planner /> };

/** Three at the same time: the one open in the composer stands beside the count of the others. */
export const Week: Story = {
  render: () => <Planner span="week" on="2026-12-18" at="09:00" />,
};

/** Beside a single neighbour both stand in full, the earlier one first. */
export const WeekOneNeighbour: Story = {
  render: () => <Planner span="week" on="2026-12-22" at="08:45" />,
};

/** A day has four lanes, and the last of them is the count's. */
export const Day: Story = {
  render: () => <Planner span="day" on="2026-12-16" at="09:30" />,
};

/** On a phone its mark is one of the two under its day, beside the one that fell through. */
export const PhoneMonth: Story = { parameters: phone, render: () => <Planner /> };

/** A phone's week shows one day, in two lanes. */
export const PhoneWeek: Story = {
  parameters: phone,
  render: () => <Planner span="week" on="2026-12-16" at="09:00" />,
};

/** The view does not mark the one that is kept: here the page does, with a face of its own. */
export const OwnFace: Story = { render: () => <Planner ownFace /> };
export const OwnFaceWeek: Story = {
  render: () => <Planner ownFace span="week" on="2026-12-18" at="09:00" />,
};

const slot = (name: string) => `[data-slot="database-view-${name}"]`;
/** What a day draws, in the order it is read: each entry by its time, a draft, the count. */
const drawn = (canvasElement: HTMLElement, day: string) =>
  [
    ...canvasElement.querySelectorAll<HTMLElement>(
      ["[data-calendar-entry]", slot("draft"), slot("calendar-more")]
        .flatMap((part) => [
          `[data-calendar-day="${day}"]:not([data-calendar-strip]) ${part}`,
          `[data-calendar-column="${day}"] ${part}`,
        ])
        .join(),
    ),
  ].map((one) => {
    if (one.matches(slot("draft"))) return "Entwurf";
    if (one.matches(slot("calendar-more"))) return one.textContent;
    const time = /\d\d:\d\d/.exec(one.textContent)?.[0] ?? "";
    return one.dataset.calendarEntry === WRITTEN ? `${time} neu` : time;
  });
const cardIn = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLElement>(`[data-calendar-entry="${WRITTEN}"]`)!;
const moreOn = (canvasElement: HTMLElement, day: string) =>
  canvasElement.querySelector<HTMLElement>(
    `:is([data-calendar-day="${day}"], [data-calendar-column="${day}"]) ${slot("calendar-more")}`,
  )!;

/** The count is of the others, and its list is the whole day in a month. */
export const CountsOthers: Story = {
  render: () => <Wide />,
  play: async ({ canvasElement, step }) => {
    const day = "2026-12-17";
    await step(
      "Der Termin aus dem Formular hat eine Zeile, gezählt werden die anderen",
      async () => {
        await waitFor(() =>
          expect(drawn(canvasElement, day)).toEqual(["07:15", "08:00", "16:30 neu", "+7 weitere"]),
        );
        await expect(
          canvasElement.querySelector(`[data-calendar-day="${day}"]`),
        ).toHaveAccessibleName(/, 10 Einträge$/);
      },
    );
    await step("Die Liste hinter „+7 weitere“ zeigt den ganzen Tag", async () => {
      await userEvent.click(moreOn(canvasElement, day));
      const list = await screen.findByRole("dialog", { name: /^Donnerstag, 17\. / });
      await expect(within(list).getAllByRole("listitem")).toHaveLength(10);
    });
  },
};

/** What a day draws while the time of the appointment changes in the composer. */
export const TimeTyped: Story = {
  render: () => (
    <>
      <Wide label="Monat" />
      <Wide label="Drei" span="week" on="2026-12-18" at="08:00" />
      <Wide label="Nachbar" span="week" on="2026-12-22" at="08:45" />
    </>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const fields = () => canvas.getAllByRole("combobox", { name: "Beginn" });
    const type = async (which: number, time: string) => {
      const field = fields()[which]!;
      await userEvent.clear(field);
      await userEvent.type(field, time);
      await userEvent.tab();
    };
    const view = (name: string) => canvas.getByLabelText(name, { selector: slot("calendar") });
    await waitFor(() => expect(canvasElement.querySelectorAll("[data-narrow]")).toHaveLength(0));

    await step("Im Monat wandert nur seine Zeile, die anderen bleiben dieselben", async () => {
      for (const [time, lines] of [
        ["11:00", ["07:15", "08:00", "11:00 neu"]],
        ["07:30", ["07:15", "07:30 neu", "08:00"]],
        ["07:00", ["07:00 neu", "07:15", "08:00"]],
      ] as const) {
        await type(0, time);
        await waitFor(() =>
          expect(drawn(view("Monat"), "2026-12-17")).toEqual([...lines, "+7 weitere"]),
        );
      }
    });

    await step("In den Stunden werden zwei zur Zahl, solange er auf ihnen steht", async () => {
      for (const [time, cards] of [
        ["08:30", ["08:30 neu", "+2"]],
        ["09:00", ["09:00 neu", "+2"]],
        ["09:30", ["+2", "09:30 neu"]],
        ["10:00", ["09:00", "09:00", "10:00 neu"]],
      ] as const) {
        await type(1, time);
        await waitFor(() => expect(drawn(view("Drei"), "2026-12-18")).toEqual([...cards, "16:30"]));
      }
    });

    await step("Neben einem einzigen Nachbarn bleiben beide lesbar", async () => {
      await expect(drawn(view("Nachbar"), "2026-12-22")).toEqual(["08:45 neu", "09:00"]);
      await type(2, "09:00");
      await waitFor(() =>
        expect(drawn(view("Nachbar"), "2026-12-22")).toEqual(["09:00", "09:00 neu"]),
      );
    });
  },
};

/**
 * Opened from the list behind „+n“ an appointment comes out beside it. The key stays the same one,
 * so its list fades out with what it showed, and the focus goes back to it.
 */
export const OpenedFromMore: Story = {
  render: () => <Wide span="day" on="2026-12-16" at="09:30" open={false} />,
  play: async ({ canvasElement }) => {
    const day = "2026-12-16";
    await waitFor(() =>
      expect(drawn(canvasElement, day)).toEqual([
        "07:30",
        "09:00",
        "09:00",
        "09:15",
        "+2",
        "13:00",
      ]),
    );
    const key = moreOn(canvasElement, day);
    await userEvent.click(key);
    const list = await screen.findByRole("dialog", { name: /^Mittwoch, 16\. / });
    const titles = () =>
      within(list)
        .getAllByRole("listitem")
        .map((one) => one.textContent);
    const before = titles();
    await expect(before).toHaveLength(2);
    await userEvent.click(within(list).getByRole("button", { name: /Treppe nachmessen/ }));
    // Kept at once: the count now begins at a quarter past, and holds the one that gave way. The
    // list is still on its way out as it was.
    await expect(drawn(canvasElement, day)).toEqual([
      "07:30",
      "09:00",
      "09:00",
      "+2",
      "09:30 neu",
      "13:00",
    ]);
    await expect(list).toBeInTheDocument();
    await expect(titles()).toEqual(before);
    await waitFor(() => expect(list).not.toBeInTheDocument());
    await expect(moreOn(canvasElement, day)).toBe(key);
    await expect(key).toHaveFocus();
    await userEvent.click(key);
    await expect(
      within(await screen.findByRole("dialog", { name: /^Mittwoch, 16\. / })).queryByText(
        /Treppe nachmessen/,
      ),
    ).toBeNull();
  },
};

const middleOf = (element: Element): [number, number] => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left + width / 2, top + height / 2];
};

/** Carried onto a full day it stands there in its place, and lands where it is seen. */
export const Carried: Story = {
  render: () => <Wide />,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(cardIn(canvasElement)).not.toBeNull());
    const [fromX, fromY] = middleOf(cardIn(canvasElement));
    const [toX, toY] = middleOf(canvasElement.querySelector('[data-calendar-day="2026-12-16"]')!);
    const at = (part: number) => ({
      pointerId: 1,
      pointerType: "mouse",
      isPrimary: true,
      button: 0,
      buttons: 1,
      clientX: fromX + (toX - fromX) * part,
      clientY: fromY + (toY - fromY) * part,
    });
    await fireEvent.pointerDown(cardIn(canvasElement), at(0));
    for (let move = 1; move <= 6; move += 1) {
      await fireEvent.pointerMove(cardIn(canvasElement), at(move / 6));
    }
    await waitFor(() =>
      expect(canvasElement.querySelector("[data-landing]")).toHaveAttribute(
        "data-calendar-day",
        "2026-12-16",
      ),
    );
    await fireEvent.pointerUp(cardIn(canvasElement), { ...at(1), buttons: 0 });
    await expect(drawn(canvasElement, "2026-12-16")).toEqual([
      "07:30",
      "09:00",
      "16:30 neu",
      "+4 weitere",
    ]);
    await expect(drawn(canvasElement, "2026-12-17")).toEqual([
      "07:15",
      "08:00",
      "09:30",
      "+6 weitere",
    ]);
    await waitFor(() => expect(document.querySelector(slot("carry-face"))).toBeNull());
    await expect(cardIn(canvasElement)).not.toHaveAttribute("data-carried");
  },
};

/** The arrows reach it as any other entry, and moved with Alt it keeps the focus on every day. */
export const KeyboardWalk: Story = {
  render: () => (
    <>
      <Wide label="Monat" />
      <Wide label="Woche" span="week" on="2026-12-18" at="09:00" />
    </>
  ),
  play: async ({ canvas, step }) => {
    const view = (name: string) => canvas.getByLabelText(name, { selector: slot("calendar") });
    const focused = () => (document.activeElement as HTMLElement).dataset.calendarEntry;
    await waitFor(() => expect(cardIn(view("Woche"))).not.toBeNull());

    await step("Im Monat vom Eintrag darüber hinunter, und mit Alt auf den Tag davor", async () => {
      const above = [
        ...view("Monat").querySelectorAll<HTMLElement>(
          '[data-calendar-day="2026-12-17"] [data-calendar-entry]',
        ),
      ][1]!;
      above.focus();
      await userEvent.keyboard("{ArrowDown}");
      await expect(focused()).toBe(WRITTEN);
      await userEvent.keyboard("{Alt>}{ArrowLeft}{/Alt}");
      await waitFor(() =>
        expect(drawn(view("Monat"), "2026-12-16")).toEqual([
          "07:30",
          "09:00",
          "16:30 neu",
          "+4 weitere",
        ]),
      );
      await expect(cardIn(view("Monat"))).toHaveFocus();
    });

    await step("In der Woche mit Alt durch die Stunde der anderen", async () => {
      cardIn(view("Woche")).focus();
      for (const cards of [
        ["+2", "09:15 neu"],
        ["+2", "09:30 neu"],
        ["09:00", "09:00", "09:45 neu"],
      ]) {
        await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
        await waitFor(() =>
          expect(drawn(view("Woche"), "2026-12-18")).toEqual([...cards, "16:30"]),
        );
        await expect(cardIn(view("Woche"))).toHaveFocus();
      }
    });
  },
};

/** A title being typed on the day takes its line first; the kept one stays, the count follows. */
export const WithDraft: Story = {
  render: () => <Wide />,
  play: async ({ canvasElement }) => {
    const key = () =>
      canvasElement.querySelector<HTMLElement>('[data-calendar-day-key="2026-12-17"]')!;
    await waitFor(() => expect(key()).not.toBeNull());
    key().focus();
    await userEvent.keyboard("n");
    await waitFor(() =>
      expect(drawn(canvasElement, "2026-12-17")).toEqual([
        "07:15",
        "16:30 neu",
        "Entwurf",
        "+8 weitere",
      ]),
    );
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(drawn(canvasElement, "2026-12-17")).toEqual([
        "07:15",
        "08:00",
        "16:30 neu",
        "+7 weitere",
      ]),
    );
  },
};
