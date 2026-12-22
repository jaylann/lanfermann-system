import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, screen, userEvent, waitFor, within } from "storybook/test";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/dialog/dialog";
import { DockStack } from "@/components/dock-stack/dock-stack";

import { DatabaseView } from "./database-view";
import { DatabaseViewCalendarNav } from "./database-view-calendar-nav";
import { DatabaseViewContent, type DatabaseViewContentProps } from "./database-view-content";
import type { DatabaseViewLook } from "./database-view-context";
import { DatabaseViewDetails } from "./database-view-details";
import { DatabaseViewSearchDock } from "./database-view-search-dock";
import { DatabaseViewSelectionBar } from "./database-view-selection-bar";
import { DatabaseViewSwitch } from "./database-view-switch";
import {
  DatabaseViewFilter,
  DatabaseViewNew,
  DatabaseViewOptions,
  DatabaseViewSearchKey,
  DatabaseViewSort,
  DatabaseViewToolbar,
  DatabaseViewToolbarSpacer,
} from "./database-view-toolbar";
import { KIND as WORK_KIND, PEOPLE } from "./story-data";
import type {
  DatabaseCalendarSpan,
  DatabaseItem,
  DatabaseProperty,
  DatabaseViewAbilities,
  DatabaseViewConfig,
} from "./types";

// The appointments of a joinery, Schreinerei Huber, in December 2026: what stands in the
// calendar of the workshop, from the first measuring to the handover.
const meta = {
  title: "Components/DatabaseViewCalendar",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 900 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** The day the stories stand on, a Thursday, and the time it is. */
const TODAY = "2026-12-17";
const NOW = "2026-12-17T10:40";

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
  ],
};
const WHEN: DatabaseProperty = { id: "termin", label: "Termin", type: "date", time: true };
const ORDERED: DatabaseProperty = { id: "bestellt", label: "Bestellt am", type: "date" };
const PLACE: DatabaseProperty = { id: "ort", label: "Ort", type: "text" };
const PROPERTIES: DatabaseProperty[] = [KIND, WHEN, PEOPLE, PLACE, ORDERED];

type Row = [
  id: string,
  title: string,
  kind: string,
  when: string | null,
  people: string[],
  place?: string,
];

const ROWS: Row[] = [
  ["t1", "Aufmaß Küche, Familie Brandl", "aufmass", "2026-11-30T08:30", ["maria"], "Prien"],
  ["t2", "Eichenbohlen zuschneiden", "werkstatt", "2026-12-01T07:30", ["jonas"]],
  ["t3", "Angebot Theke, Café Kornblume", "buero", "2026-12-02", ["lena"]],
  ["t4", "Treppe ölen, Familie Öztürk", "montage", "2026-12-03T13:00", ["tobias"], "Rosenheim"],
  ["t5", "Abnahme Einbauschrank", "abnahme", "2026-12-04T16:00", ["maria"], "Bernau"],
  ["t6", "Lieferung Beschläge", "buero", "2026-12-07", []],
  ["t7", "Esstisch verleimen", "werkstatt", "2026-12-08T09:00", ["jonas", "maria"]],
  ["t8", "Aufmaß Haustür, Hausverwaltung Kern", "aufmass", "2026-12-09T10:15", ["lena"]],
  ["t9", "Fensterbänke montieren", "montage", "2026-12-10T08:00", ["tobias"], "Aschau"],
  ["t10", "Esstisch schleifen und ölen", "werkstatt", "2026-12-11T07:30", ["jonas"]],
  ["t11", "Jahresinventur Holzlager", "buero", "2026-12-14", ["maria", "lena"]],
  ["t12", "Theke vormontieren", "werkstatt", "2026-12-15T08:00", ["jonas"]],
  ["t13", "Aufmaß Dachausbau, Familie Seidl", "aufmass", "2026-12-15T14:30", ["lena"], "Grassau"],
  ["t14", "Küchenfronten lackieren", "werkstatt", "2026-12-16T07:30", ["tobias"]],
  ["t15", "Werkstattbesprechung", "buero", "2026-12-17T07:15", ["maria"]],
  ["t16", "Esstisch ausliefern, Familie Brandl", "montage", "2026-12-17T09:30", ["jonas", "maria"]],
  ["t17", "Aufmaß Garderobe, Praxis Dr. Lang", "aufmass", "2026-12-17T10:00", ["lena"]],
  ["t18", "Abnahme Fensterbänke", "abnahme", "2026-12-17T13:30", ["tobias"], "Aschau"],
  ["t19", "Angebot Dachausbau schreiben", "buero", "2026-12-17T15:00", ["lena"]],
  ["t20", "Material für Januar bestellen", "buero", "2026-12-17", ["maria"]],
  ["t21", "Theke montieren, Café Kornblume", "montage", "2026-12-18T07:00", ["jonas", "tobias"]],
  ["t22", "Abnahme Theke", "abnahme", "2026-12-18T16:30", ["maria"], "Prien"],
  ["t23", "Maschinen warten", "werkstatt", "2026-12-21T08:00", ["tobias"]],
  ["t24", "Rechnungen zum Jahresende", "buero", "2026-12-22", ["maria"]],
  ["t25", "Betriebsferien", "buero", "2026-12-24", []],
  ["t26", "Aufmaß Wintergarten, Familie Huber", "aufmass", "2027-01-04T09:00", ["lena"]],
  ["t27", "Haustür nachstellen, Familie Mayr", "montage", null, ["tobias"]],
  ["t28", "Muster für Arbeitsplatten abholen", "buero", null, []],
];

const ITEMS: DatabaseItem[] = ROWS.map(([id, title, kind, when, people, place]) => ({
  id,
  title,
  values: { art: kind, termin: when, wer: people, ort: place ?? null },
}));

/** A day that holds more than its cell has room for. */
const CROWDED: DatabaseItem[] = [
  ...ITEMS,
  ...[
    "Leimholz abholen",
    "Kundengespräch Familie Wolf",
    "Furnier sortieren",
    "Lack nachbestellen",
  ].map((title, index): DatabaseItem => ({
    id: `c${index}`,
    title,
    values: { art: "buero", termin: `2026-12-17T${11 + index}:00`, wer: [] },
  })),
];

/** The kind of work as a select whose options carry symbols, and the appointments with one each. */
const WORK: DatabaseProperty = { ...WORK_KIND, id: "bereich", label: "Bereich" };
const WITH_WORK: DatabaseProperty[] = [WORK, ...PROPERTIES];
const WORK_IDS = [
  "kueche",
  "moebel",
  "moebel",
  "treppe",
  "moebel",
  "tueren",
  "aussen",
  "reparatur",
];
const BY_WORK: DatabaseItem[] = ITEMS.map((item, index) => ({
  ...item,
  values: { ...item.values, bereich: WORK_IDS[index % WORK_IDS.length] ?? null },
}));

const viewsOf = (span: DatabaseCalendarSpan, shown: string[]): DatabaseViewConfig[] => [
  {
    id: "kalender",
    label: "Kalender",
    type: "calendar",
    calendar: { date: "termin", span },
    shown,
  },
  { id: "liste", label: "Liste", type: "list", groupBy: "art", shown: ["termin", "wer"] },
  { id: "board", label: "Board", type: "board", groupBy: "art", shown: ["termin", "wer"] },
];

type DemoProps = {
  span?: DatabaseCalendarSpan;
  items?: DatabaseItem[];
  date?: string;
  loading?: boolean;
  look?: Partial<DatabaseViewLook>;
  menu?: "options";
  calendarClassName?: string;
  properties?: DatabaseProperty[];
  /** The properties the calendar shows: its first status or select marks the entries. */
  shown?: string[];
  /** A click opens the appointment in a dialog of the page's; choosing is left to Cmd and Shift. */
  opens?: boolean;
  /** Hears each day the calendar says it shows now. */
  onDate?: (day: string) => void;
  /** Which records may move, and where to. */
  can?: DatabaseViewAbilities;
  calendarAllows?: DatabaseViewContentProps["calendarAllows"];
  calendarEntry?: DatabaseViewContentProps["calendarEntry"];
};

/** The appointments kept by the page, as an app keeps them: it sets what the view hands it. */
function Demo({
  span = "month",
  items: initial = ITEMS,
  date = TODAY,
  loading,
  look,
  menu,
  calendarClassName,
  properties = PROPERTIES,
  shown = ["art", "wer"],
  opens = false,
  onDate,
  can,
  calendarAllows,
  calendarEntry,
}: DemoProps) {
  const [items, setItems] = useState(initial);
  const [views, setViews] = useState(() => viewsOf(span, shown));
  const [opened, setOpened] = useState<string | null>(null);
  const openedItem = items.find((item) => item.id === opened);
  return (
    <DatabaseView
      aria-label="Termine"
      properties={properties}
      items={items}
      onItemsChange={(next) => setItems(next)}
      views={views}
      onViewsChange={setViews}
      defaultCalendarDate={date}
      onCalendarDateChange={onDate}
      today={TODAY}
      now={NOW}
      loading={loading}
      look={look}
      can={can}
      onOpen={opens ? setOpened : undefined}
      openOn={opens ? "click" : undefined}
    >
      <DatabaseViewToolbar>
        <DatabaseViewSwitch />
        <DatabaseViewToolbarSpacer />
        <DatabaseViewCalendarNav />
        <DatabaseViewFilter />
        <DatabaseViewSort />
        <DatabaseViewOptions defaultOpen={menu === "options"} />
        {/* The search is a key here and a dock at the foot: F or „/“ raises it. */}
        <DatabaseViewSearchKey />
        <DatabaseViewNew />
      </DatabaseViewToolbar>
      <DatabaseViewContent
        calendarClassName={calendarClassName}
        calendarAllows={calendarAllows}
        calendarEntry={calendarEntry}
      />
      <DockStack>
        <DatabaseViewSearchDock />
        <DatabaseViewSelectionBar />
      </DockStack>
      {/* What a click opens is the page's: here a dialog with the appointment's values. */}
      <Dialog
        open={openedItem !== undefined}
        onOpenChange={(open) => {
          if (!open) setOpened(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{openedItem?.title || "Ohne Titel"}</DialogTitle>
          </DialogHeader>
          <DialogBody>{openedItem && <DatabaseViewDetails id={openedItem.id} />}</DialogBody>
        </DialogContent>
      </Dialog>
    </DatabaseView>
  );
}

const entry = '[data-calendar-entry="t12"]';
const nav = '[data-slot="database-view-calendar-nav"]';

/** A month: the appointments on their days, today on its disc, the week's number before each row. */
export const Month: Story = {
  parameters: {
    visual: {
      target: entry,
      // The carry follows the pointer and has no strip: it is looked at in the running story.
      // So is a turn of the period, which is the browser's own scroll and no transition.
      motion: [
        { name: "point", hover: entry, frames: 6 },
        { name: "choose", click: entry, frames: 8 },
        { name: "span", click: `${nav} [data-slot="segment"]:nth-of-type(2)`, frames: 8 },
        { name: "more", click: '[data-slot="database-view-calendar-more"]', frames: 8 },
      ],
    },
  },
  render: () => <Demo />,
};

/**
 * The keyboard's path: Alt and the arrows move an appointment a day or a week and the focus
 * stays on it, Page Down and T turn the period, N writes a new one on the day in focus.
 */
export const Keyboard: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement, step }) => {
    const card = () => canvasElement.querySelector<HTMLElement>(entry);
    const dayOf = () => card()?.closest("[data-calendar-day]")?.getAttribute("data-calendar-day");
    const title = () =>
      // Its first words are the full title; the second are the short one a phone shows.
      canvasElement.querySelector('[data-slot="database-view-calendar-title"] > span')?.textContent;
    const said = () =>
      canvasElement.querySelector('[data-slot="database-view-announcer"]')?.textContent;
    await waitFor(() => expect(card()).not.toBeNull());

    await step("Alt und Pfeil nach rechts verschiebt um einen Tag", async () => {
      card()!.focus();
      await fireEvent.keyDown(card()!, { key: "ArrowRight", altKey: true });
      await waitFor(() => expect(dayOf()).toBe("2026-12-16"));
      await waitFor(() => expect(document.activeElement).toBe(card()));
      await expect(said()).toBe(
        "„Theke vormontieren“ steht jetzt am Mittwoch, 16. Dezember 2026 um 08:00.",
      );
    });

    await step("Alt und Pfeil nach unten verschiebt um eine Woche", async () => {
      await fireEvent.keyDown(card()!, { key: "ArrowDown", altKey: true });
      await waitFor(() => expect(dayOf()).toBe("2026-12-23"));
    });

    await step("Bild ab zeigt den nächsten Monat, T wieder heute", async () => {
      await fireEvent.keyDown(card()!, { key: "PageDown" });
      await waitFor(() => expect(title()).toBe("Januar 2027"));
      const grid = canvasElement.querySelector<HTMLElement>('[data-slot="database-view-calendar"]');
      await fireEvent.keyDown(grid!, { key: "t" });
      await waitFor(() => expect(title()).toBe("Dezember 2026"));
    });

    await step("Die Pfeile gehen von Tag zu Tag, N legt dort einen Eintrag an", async () => {
      const day = (iso: string) =>
        canvasElement.querySelector<HTMLElement>(`[data-calendar-day-key="${iso}"]`);
      await waitFor(() => expect(day("2026-12-17")).not.toBeNull());
      day("2026-12-17")!.focus();
      await fireEvent.keyDown(day("2026-12-17")!, { key: "ArrowDown" });
      await waitFor(() => expect(document.activeElement).toBe(day("2026-12-24")));
      await fireEvent.keyDown(day("2026-12-24")!, { key: "n" });
      await waitFor(() =>
        expect(
          canvasElement.querySelector(
            '[data-calendar-day="2026-12-24"] [data-slot="database-view-draft"]',
          ),
        ).not.toBeNull(),
      );
    });
  },
};

/** A day with more appointments than its cell holds says how many more there are. */
export const MonthCrowded: Story = {
  render: () => <Demo items={CROWDED} />,
};

/** On a phone a cell shows dots, and the day pressed lists its appointments under the month. */
export const MonthPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Demo />,
};

/** Nothing planned yet: the grid stands, and today's cell says how to begin. */
export const MonthEmpty: Story = {
  render: () => <Demo items={[]} />,
};

export const MonthLoading: Story = {
  render: () => <Demo loading />,
};

/**
 * A week: the appointments at their hours, those without a time in the strip above, the line of
 * now across today.
 */
export const Week: Story = {
  render: () => <Demo span="week" />,
};

/** Appointments that overlap stand side by side; past two in a week's column, „+n“ says the rest. */
export const WeekCrowded: Story = {
  render: () => <Demo span="week" items={CROWDED} />,
};

/** A day: one column of hours, the cards with room for two lines. */
export const Day: Story = {
  render: () => <Demo span="day" items={CROWDED} />,
};

/** On a phone a week shows one day, under a strip of its seven. */
export const WeekPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 844 } } },
  render: () => <Demo span="week" />,
};

/**
 * A click opens an appointment in what the page gives (`openOn="click"`, here a dialog); Cmd or
 * Shift with the click, or the menu, chooses it.
 */
export const OpenOnClick: Story = {
  render: () => <Demo opens />,
  play: async ({ canvasElement, step }) => {
    const card = () => canvasElement.querySelector<HTMLElement>(entry);
    await waitFor(() => expect(card()).not.toBeNull());

    await step("Ein Klick mit Cmd wählt aus und öffnet nichts", async () => {
      await fireEvent.click(card()!, { metaKey: true });
      await waitFor(() => expect(card()).toHaveAttribute("data-selected"));
      await expect(document.querySelector('[role="dialog"]')).toBeNull();
      await fireEvent.click(card()!, { metaKey: true });
      await waitFor(() => expect(card()).not.toHaveAttribute("data-selected"));
    });

    await step("Ein Klick allein öffnet den Dialog der Seite und wählt nichts aus", async () => {
      await fireEvent.click(card()!);
      await waitFor(() =>
        expect(document.querySelector('[role="dialog"]')).toHaveTextContent("Theke vormontieren"),
      );
      await expect(card()).not.toHaveAttribute("data-selected");
    });
  },
};

/**
 * Marked by a select whose options carry symbols (the kind of work, a project): each entry
 * wears its option's symbol in its hue, in place of the dot.
 */
export const MarkSymbols: Story = {
  render: () => <Demo items={BY_WORK} properties={WITH_WORK} shown={["bereich", "wer"]} />,
};
export const MarkSymbolsWeek: Story = {
  render: () => (
    <Demo span="week" items={BY_WORK} properties={WITH_WORK} shown={["bereich", "wer"]} />
  ),
};

/** „Ansicht“ of a calendar: its span and the date property it stands on. */
export const OptionsOpen: Story = {
  render: () => <Demo menu="options" />,
};

/** A calendar in a box whose height the test sets, as a foot that streams in under it does. */
function Resized({ span }: { span: DatabaseCalendarSpan }) {
  const [opened, setOpened] = useState(0);
  const [told, setTold] = useState<string[]>([]);
  return (
    <div data-testid="box" data-told={told.join(" ")} style={{ width: 960 }}>
      <button
        type="button"
        onClick={() => {
          setTold([]);
          setOpened((count) => count + 1);
        }}
      >
        Neu öffnen
      </button>
      {opened > 0 && (
        <Demo
          key={opened}
          span={span}
          date={RESIZED_DAY}
          calendarClassName="h-(--box) max-h-none"
          onDate={(day) => setTold((days) => [...days, day])}
        />
      )}
    </div>
  );
}

/** The last days of the month: a box of a few rows scrolls down to them as it opens. */
const RESIZED_DAY = "2026-12-29";

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** What a resized calendar shows and has said, and how to resize it and to open it anew. */
function resizedBox(canvasElement: HTMLElement, span: DatabaseCalendarSpan) {
  const box = canvasElement.querySelector<HTMLElement>('[data-testid="box"]')!;
  const month = span === "month";
  const scroller = () =>
    box.querySelector<HTMLElement>(
      `[data-slot="database-view-calendar-${month ? "weeks" : "hours"}"]`,
    )!;
  /** The days that stand whole in the box, as they are drawn. */
  const seen = () => {
    const around = scroller().getBoundingClientRect();
    return [
      ...scroller().querySelectorAll<HTMLElement>(
        month ? "[data-calendar-day]" : "[data-calendar-column]",
      ),
    ]
      .filter((day) => {
        const rect = day.getBoundingClientRect();
        return month
          ? rect.top > around.top - 2 && rect.bottom < around.bottom + 2
          : rect.left > around.left + 50 && rect.right < around.right + 2;
      })
      .map((day) => day.dataset.calendarDay ?? day.dataset.calendarColumn ?? "");
  };
  /** The days the calendar has in sight by its own account: those that are not inert. */
  const live = () =>
    [
      ...scroller().querySelectorAll<HTMLElement>(
        month ? "[data-calendar-day]" : "[data-calendar-column]",
      ),
    ]
      .filter((day) => !day.closest("[inert]"))
      .map((day) => day.dataset.calendarDay ?? day.dataset.calendarColumn ?? "");
  return {
    scroller,
    seen,
    live,
    told: () => box.dataset.told ?? "",
    size: (height: number) => box.style.setProperty("--box", `${height}px`),
    width: (width: number) => box.style.setProperty("width", `${width}px`),
    open: async () => {
      box.querySelector("button")!.click();
      await waitFor(() => expect(scroller()).not.toBeNull());
    },
  };
}

/** A box `from` px high (and 960px wide) that is given another height or width `after` some ms. */
type Resize = { from: number; to?: number; width?: number; after: number };

/** Opens it at one size, gives it another after a while, and looks at it once it rests. */
async function resizeWhileOpening(
  canvasElement: HTMLElement,
  span: DatabaseCalendarSpan,
  cases: readonly Resize[],
) {
  const at = resizedBox(canvasElement, span);
  const failures: string[] = [];
  for (const { from, to = from, width = 960, after } of cases) {
    at.size(from);
    at.width(960);
    await at.open();
    await pause(after);
    at.size(to);
    at.width(width);
    await pause(700);
    const seen = at.seen();
    const ok =
      at.told() === "" &&
      seen.includes(RESIZED_DAY) &&
      JSON.stringify(seen) === JSON.stringify(at.live());
    if (!ok) {
      failures.push(
        `${from} to ${to}, ${width} wide, after ${after}: told "${at.told()}", sees ${seen[0]} to ${seen.at(-1)}, counts ${at.live()[0]} to ${at.live().at(-1)}`,
      );
    }
  }
  await expect(failures).toEqual([]);
}

/** A box that changes its height while a month opens, or later, leaves the day shown where it is. */
export const ResizedMonth: Story = {
  render: () => <Resized span="month" />,
  play: ({ canvasElement }) =>
    resizeWhileOpening(canvasElement, "month", [
      { from: 520, to: 470, after: 30 },
      { from: 526, to: 481, after: 150 },
      { from: 520, to: 470, after: 350 },
      { from: 520, to: 640, after: 150 },
      { from: 660, to: 500, after: 350 },
      { from: 520, width: 800, after: 150 },
      { from: 526, to: 481, after: 900 },
    ]),
};

/**
 * Two heights at which a row is as high and only the number of rows differs: five weeks of 160px
 * in a box of 800, six in one of 960.
 */
export const ResizedMonthRows: Story = {
  render: () => <Resized span="month" />,
  play: async ({ canvasElement }) => {
    const at = resizedBox(canvasElement, "month");
    at.size(800);
    await at.open();
    await pause(900);
    const five = 1600 - at.scroller().clientHeight;
    await resizeWhileOpening(canvasElement, "month", [
      { from: five, to: five + 160, after: 900 },
      { from: five + 160, to: five, after: 900 },
      { from: five, to: five + 160, after: 150 },
    ]);
  },
};

export const ResizedWeek: Story = {
  render: () => <Resized span="week" />,
  play: ({ canvasElement }) =>
    resizeWhileOpening(canvasElement, "week", [
      { from: 520, to: 470, after: 30 },
      { from: 520, to: 640, after: 150 },
      { from: 520, to: 470, after: 350 },
      { from: 520, width: 800, after: 150 },
      { from: 520, width: 500, after: 150 },
      { from: 520, to: 640, width: 800, after: 900 },
    ]),
};

/** While the reader scrolls, another height leaves the scroll theirs: it does not go back. */
export const ResizedWhileScrolling: Story = {
  render: () => <Resized span="month" />,
  play: async ({ canvasElement }) => {
    const at = resizedBox(canvasElement, "month");
    at.size(520);
    await at.open();
    await pause(900);
    const [before = ""] = at.live();
    const box = at.scroller();
    const from = box.scrollTop;
    await fireEvent.wheel(box);
    box.scrollBy({ top: box.clientHeight, behavior: "smooth" });
    await waitFor(() => expect(box.scrollTop - from).toBeGreaterThan(box.clientHeight / 2), {
      interval: 10,
    });
    at.size(470);
    await pause(700);
    const [after = ""] = at.live();
    await expect(after > before).toBe(true);
    await expect(at.seen()).toEqual(at.live());
    await expect(at.told()).not.toBe("");
  },
};

/** The appointments as a page keeps them that plans ahead: each has its time, none in the past. */
const TIMED: DatabaseProperty[] = PROPERTIES.map((property) =>
  property === WHEN ? { ...WHEN, timeRequired: true } : property,
);
/** What is accepted stays where it was; the rest may move. */
const OPEN_ONLY: DatabaseViewAbilities = { move: (item) => item.values.art !== "abnahme" };
/** From now on: a day alone counts from today. */
const fromNow = (at: string) => (at.includes("T") ? at >= NOW : at >= TODAY);

const press = (target: Element, type: string, x: number, y: number) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      pointerType: "mouse",
      isPrimary: true,
      button: 0,
      buttons: type === "pointerup" ? 0 : 1,
      clientX: x,
      clientY: y,
    }),
  );

const middleOf = (element: Element) => {
  const box = element.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2] as const;
};

/**
 * Carries an entry onto a target and lets go, after `meanwhile` where something happens on the
 * way; says whether it was lifted and found a landing.
 */
async function carryTo(entry: Element, target: Element, meanwhile?: () => void) {
  const [x, y] = middleOf(entry);
  const [toX, toY] = middleOf(target);
  press(entry, "pointerdown", x, y);
  press(entry, "pointermove", x + 8, y);
  const lifted = document.querySelector('[data-slot="database-view-carry"]') !== null;
  press(entry, "pointermove", toX, toY);
  await pause(50);
  const landing = document.querySelector("[data-landing][data-calendar-day]") !== null;
  if (meanwhile) {
    meanwhile();
    await pause(50);
  }
  press(entry, "pointerup", toX, toY);
  await waitFor(() =>
    expect(document.querySelector('[data-slot="database-view-carry"]')).toBeNull(),
  );
  return { lifted, landing };
}

const menuRow = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((row) =>
    row.textContent.includes(name),
  );

/** Opens an entry's menu and, from it, the sheet that moves it. */
async function openMenu(card: Element) {
  const [clientX, clientY] = middleOf(card);
  await fireEvent.contextMenu(card, { clientX, clientY });
  await waitFor(() => expect(menuRow("Umbenennen")).toBeDefined());
}

/**
 * Which records may move (`can.move`) and where to (`calendarAllows`): what is accepted stays
 * where it is, nothing goes behind now, and every appointment has its time (`timeRequired`).
 * Carrying, Alt with the arrows and „Verschieben auf …“ hold to the same answer.
 */
export const MoveRules: Story = {
  render: () => <Demo properties={TIMED} can={OPEN_ONLY} calendarAllows={fromNow} />,
  play: async ({ canvasElement, step }) => {
    const card = (id: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-calendar-entry="${id}"]`)!;
    const day = (iso: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-calendar-day="${iso}"]`)!;
    const dayOf = (id: string) =>
      card(id).closest("[data-calendar-day]")?.getAttribute("data-calendar-day");
    await waitFor(() => expect(card("t22")).not.toBeNull());

    await step(
      "Ein Eintrag, der nicht verschoben werden darf, bietet nichts davon an",
      async () => {
        card("t22").focus();
        await fireEvent.keyDown(card("t22"), { key: "ArrowRight", altKey: true });
        await expect(dayOf("t22")).toBe("2026-12-18");
        await expect(await carryTo(card("t22"), day("2026-12-23"))).toEqual({
          lifted: false,
          landing: false,
        });
        await expect(dayOf("t22")).toBe("2026-12-18");
        await openMenu(card("t22"));
        await expect(menuRow("Verschieben auf")).toBeUndefined();
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(menuRow("Umbenennen")).toBeUndefined());
      },
    );

    await step("Ein Tag, den die Seite nicht nimmt, wird kein Ziel", async () => {
      await expect(await carryTo(card("t21"), day("2026-12-15"))).toEqual({
        lifted: true,
        landing: false,
      });
      await expect(dayOf("t21")).toBe("2026-12-18");
      await fireEvent.keyDown(card("t21"), { key: "ArrowUp", altKey: true });
      await expect(dayOf("t21")).toBe("2026-12-18");
      await expect(await carryTo(card("t21"), day("2026-12-23"))).toEqual({
        lifted: true,
        landing: true,
      });
      await expect(dayOf("t21")).toBe("2026-12-23");
    });

    await step("„Verschieben auf …“ bietet nur an, was geht, und nennt die Grenze", async () => {
      await openMenu(card("t21"));
      await userEvent.click(menuRow("Verschieben auf")!);
      const sheet = await screen.findByRole("dialog", { name: "Verschieben auf …" });
      const key = (name: string | RegExp) => within(sheet).queryByRole("button", { name });
      await expect(key("Ganztägig")).toBeNull();
      await expect(key("Entfernen")).toBeNull();
      await expect(key(/16\. Dezember 2026/)).toBeDisabled();
      await expect(key(/17\. Dezember 2026/)).toBeEnabled();

      // Today still has times to give, but not the 07:00 it had: it waits for one.
      await userEvent.click(key(/17\. Dezember 2026/)!);
      await expect(dayOf("t21")).toBe("2026-12-23");
      await expect(key("Fertig")).toHaveAttribute("aria-disabled", "true");
      const time = within(sheet).getByRole("combobox", { name: "Uhrzeit" });
      await userEvent.type(time, "9:00");
      await userEvent.tab();
      await waitFor(() => expect(sheet).toHaveTextContent("Wähle eine Uhrzeit ab 10:40."));
      await expect(dayOf("t21")).toBe("2026-12-23");
      await userEvent.clear(time);
      await userEvent.type(time, "16:15{Enter}");
      // That day is full: the seventh stands under „+n weitere“.
      await waitFor(() =>
        expect(day("2026-12-17")).toHaveAccessibleName("Donnerstag, 17. Dezember 2026, 7 Einträge"),
      );
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });
  },
};

/** Opens „Verschieben auf …“ of the appointment t12, which is on 15 December at 08:00. */
async function moveSheet(canvasElement: HTMLElement) {
  const card = () => canvasElement.querySelector<HTMLElement>(entry)!;
  await waitFor(() => expect(card()).not.toBeNull());
  await openMenu(card());
  await userEvent.click(menuRow("Verschieben auf")!);
  await screen.findByRole("dialog", { name: "Verschieben auf …" });
  // Looked up anew each time: moved to another day, the appointment is drawn there, sheet and all.
  const sheet = () => within(screen.getByRole("dialog", { name: "Verschieben auf …" }));
  const key = (name: string | RegExp) => sheet().getByRole("button", { name });
  return {
    time: () => sheet().getByRole("combobox", { name: "Uhrzeit" }),
    key,
    close: async () => {
      await userEvent.click(key("Fertig"));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    },
    /** The day the appointment stands on, and what it says there. */
    stands: async (iso: string, time: string) => {
      await waitFor(() =>
        expect(card().closest("[data-calendar-day]")).toHaveAttribute("data-calendar-day", iso),
      );
      await expect(card()).toHaveTextContent(time);
    },
  };
}

/** A time emptied in the sheet is not taken away: the next day picked still has it. */
export const MoveKeepsTime: Story = {
  render: () => <Demo />,
  play: async ({ canvasElement }) => {
    const { time, key, close, stands } = await moveSheet(canvasElement);
    for (const text of ["25:99", ""]) {
      await userEvent.clear(time());
      if (text) await userEvent.type(time(), text);
      await userEvent.tab();
      await expect(key("Fertig")).not.toHaveAttribute("aria-disabled", "true");
    }
    await userEvent.click(key(/23\. Dezember 2026/));
    await stands("2026-12-23", "08:00");
    await expect(time()).toHaveValue("08:00");
    await close();
  },
};

/** Nothing over noon: a time between the day's first and last that is refused all the same. */
const notAtNoon = (at: string) => !/T12:/.test(at);

/**
 * Where only some times are allowed, one that is not holds the sheet open, with the text as it
 * was typed, and the time the appointment has is kept for the next day picked.
 */
export const MoveRefusedTime: Story = {
  render: () => <Demo calendarAllows={notAtNoon} />,
  play: async ({ canvasElement, step }) => {
    const { time, key, stands } = await moveSheet(canvasElement);

    await step("Eine geleerte Uhrzeit wartet, am nächsten Tag steht sie wieder", async () => {
      await userEvent.clear(time());
      await userEvent.tab();
      await expect(key("Fertig")).toHaveAttribute("aria-disabled", "true");
      await userEvent.click(key(/23\. Dezember 2026/));
      await stands("2026-12-23", "08:00");
      await expect(time()).toHaveValue("08:00");
    });

    await step("Der Grund unter der Uhrzeit rückt „Ganztägig“ nicht nach unten", async () => {
      const top = (element: Element) => element.getBoundingClientRect().top;
      const field = () => time().closest('[data-slot="time-field"]')!;
      const before = top(key("Ganztägig")) - top(field());
      await expect(Math.abs(before)).toBeLessThan(0.5);
      await userEvent.clear(time());
      await userEvent.type(time(), "25:99");
      await userEvent.tab();
      await screen.findByText(/^Gib eine Uhrzeit ein/);
      await expect(Math.abs(top(key("Ganztägig")) - top(field()) - before)).toBeLessThan(0.5);
    });

    await step("Die Eingabetaste schließt bei einer Uhrzeit nicht, die nicht geht", async () => {
      await userEvent.clear(time());
      await userEvent.type(time(), "12:30{Enter}");
      await pause(100);
      await expect(screen.queryByRole("dialog")).not.toBeNull();
      await expect(time()).toHaveValue("12:30");
      await expect(key("Fertig")).toHaveAttribute("aria-disabled", "true");
      await stands("2026-12-23", "08:00");
      await userEvent.clear(time());
      await userEvent.type(time(), "13:15{Enter}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await stands("2026-12-23", "13:15");
    });
  },
};

/** `timeRequired` asks for a time where there is one: a record on a day alone still moves by days. */
export const MoveDayAlone: Story = {
  render: () => <Demo properties={TIMED} />,
  play: async ({ canvasElement }) => {
    const card = () => canvasElement.querySelector<HTMLElement>('[data-calendar-entry="t24"]')!;
    const day = (iso: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-calendar-day="${iso}"]`)!;
    await waitFor(() => expect(card()).not.toBeNull());
    card().focus();
    await fireEvent.keyDown(card(), { key: "ArrowRight", altKey: true });
    await waitFor(() => expect(day("2026-12-23")).toContainElement(card()));
    await expect(await carryTo(card(), day("2026-12-21"))).toEqual({ lifted: true, landing: true });
    await waitFor(() => expect(day("2026-12-21")).toContainElement(card()));
    await openMenu(card());
    await userEvent.click(menuRow("Verschieben auf")!);
    const sheet = await screen.findByRole("dialog", { name: "Verschieben auf …" });
    await userEvent.click(within(sheet).getByRole("button", { name: /23\. Dezember 2026/ }));
    await waitFor(() => expect(day("2026-12-23")).toContainElement(card()));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

/** A page whose rules change while the calendar is in use: a post that has just gone out. */
function ChangingRules() {
  const [rule, setRule] = useState<"open" | "shut" | "fixed">("open");
  return (
    <>
      <button type="button" onClick={() => setRule("open")}>
        Alles offen
      </button>
      <button type="button" onClick={() => setRule("shut")}>
        Kein Tag mehr frei
      </button>
      <button type="button" onClick={() => setRule("fixed")}>
        Nichts mehr verschieben
      </button>
      <Demo can={{ move: rule !== "fixed" }} calendarAllows={() => rule !== "shut"} />
    </>
  );
}

/** The rules are asked again as an appointment is let go, and a sheet they closed stays closed. */
export const MoveRulesChange: Story = {
  render: () => <ChangingRules />,
  play: async ({ canvas, canvasElement, step }) => {
    const card = () => canvasElement.querySelector<HTMLElement>(entry)!;
    const day = (iso: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-calendar-day="${iso}"]`)!;
    const rule = (name: string) => canvas.getByRole("button", { name }).click();
    await waitFor(() => expect(card()).not.toBeNull());

    for (const name of ["Kein Tag mehr frei", "Nichts mehr verschieben"]) {
      await step(`„${name}“, während er getragen wird: er geht zurück`, async () => {
        await expect(await carryTo(card(), day("2026-12-23"), () => rule(name))).toEqual({
          lifted: true,
          landing: true,
        });
        await expect(day("2026-12-15")).toContainElement(card());
        await expect(
          canvasElement.querySelector('[data-slot="database-view-announcer"]'),
        ).toHaveTextContent("Nicht verschoben.");
        rule("Alles offen");
      });
    }

    await step("Ein Blatt, das sich so geschlossen hat, geht nicht von selbst auf", async () => {
      const sheet = () => screen.queryByRole("dialog", { name: "Verschieben auf …" });
      await openMenu(card());
      await userEvent.click(menuRow("Verschieben auf")!);
      await waitFor(() => expect(sheet()).not.toBeNull());
      rule("Nichts mehr verschieben");
      await waitFor(() => expect(sheet()).toBeNull());
      rule("Alles offen");
      await pause(300);
      await expect(sheet()).toBeNull();
    });
  },
};

/** In a week nothing with a time of its own goes into the strip of days alone, nor is made there. */
export const MoveRulesWeek: Story = {
  render: () => <Demo span="week" properties={TIMED} can={OPEN_ONLY} calendarAllows={fromNow} />,
  play: async ({ canvasElement }) => {
    const card = () => canvasElement.querySelector<HTMLElement>('[data-calendar-entry="t21"]')!;
    const strip = () =>
      canvasElement.querySelector<HTMLElement>(
        '[data-calendar-strip][data-calendar-day="2026-12-19"]',
      )!;
    await waitFor(() => expect(card()).not.toBeNull());
    await expect(await carryTo(card(), strip())).toEqual({ lifted: true, landing: false });
    await expect(card()).toHaveAttribute("data-room", "week");
    await fireEvent.click(strip());
    await pause(50);
    await expect(document.querySelector('[data-slot="database-view-draft"]')).toBeNull();
  },
};

/** Each appointment with the address of its own page. */
const LINKED: DatabaseItem[] = CROWDED.map((item) => ({ ...item, href: `#termin-${item.id}` }));

/** Clicks and says whether the browser would follow the link; the test's page stays where it is. */
async function followed(target: Element, init: MouseEventInit = {}) {
  let follows = false;
  const listen = (event: MouseEvent) => {
    follows = !event.defaultPrevented;
    event.preventDefault();
  };
  window.addEventListener("click", listen, { once: true });
  await fireEvent.click(target, init);
  window.removeEventListener("click", listen);
  return follows;
}

/**
 * Appointments with an address (`href`) are links: a click with a key held goes to the browser,
 * for a new tab, a plain one opens the page's dialog as ever, and they are still carried.
 */
export const Links: Story = {
  render: () => <Demo opens items={LINKED} />,
  play: async ({ canvasElement, step }) => {
    const card = (id: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-calendar-entry="${id}"]`)!;
    const link = (id: string) => within(card(id)).getByRole("link");
    const day = (iso: string) =>
      canvasElement.querySelector<HTMLElement>(`[data-calendar-day="${iso}"]`)!;
    const dialog = () => document.querySelector('[role="dialog"]');
    const close = async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(dialog()).toBeNull());
    };
    await waitFor(() => expect(card("t12")).not.toBeNull());

    await step("Mit Cmd, Strg oder Umschalt gehört der Klick dem Browser", async () => {
      await expect(link("t12")).toHaveAttribute("href", "#termin-t12");
      for (const key of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }]) {
        await expect(await followed(link("t12"), key)).toBe(true);
      }
      await expect(dialog()).toBeNull();
      await expect(card("t12")).not.toHaveAttribute("data-selected");
    });

    await step("Ein Klick allein und die Eingabetaste öffnen den Dialog", async () => {
      await expect(await followed(link("t12"))).toBe(false);
      await waitFor(() => expect(dialog()).toHaveTextContent("Theke vormontieren"));
      await close();
      link("t12").focus();
      await expect(card("t12")).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(dialog()).toHaveTextContent("Theke vormontieren"));
      await close();
    });

    await step("Mit der Maus wird er weiter verschoben", async () => {
      await expect(await carryTo(link("t12"), day("2026-12-23"))).toEqual({
        lifted: true,
        landing: true,
      });
      await waitFor(() => expect(day("2026-12-23")).toContainElement(card("t12")));
      await expect(dialog()).toBeNull();
    });

    await step(
      "„Öffnen“ im Menü ist derselbe Link, mit Umschalt kommt das des Browsers",
      async () => {
        await openMenu(link("t13"));
        const row = menuRow("Öffnen")!;
        await expect(row).toHaveAttribute("href", "#termin-t13");
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(menuRow("Umbenennen")).toBeUndefined());
        // Not prevented: the browser goes on to its own menu.
        await expect(await fireEvent.contextMenu(link("t13"), { shiftKey: true })).toBe(true);
        await expect(menuRow("Umbenennen")).toBeUndefined();
        // The keys' event is the entry's, not its link's, whatever is held with them.
        await fireEvent.contextMenu(card("t13"), { shiftKey: true });
        await waitFor(() => expect(menuRow("Umbenennen")).toBeDefined());
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(menuRow("Umbenennen")).toBeUndefined());
      },
    );

    await step("Hinter „+n weitere“ sind es auch Links", async () => {
      const today = day("2026-12-17");
      await userEvent.click(
        today.querySelector<HTMLElement>('[data-slot="database-view-calendar-more"]')!,
      );
      const more = await screen.findByRole("link", { name: /Lack nachbestellen/ });
      await expect(await followed(more, { metaKey: true })).toBe(true);
      await expect(await followed(more)).toBe(false);
      await waitFor(() =>
        expect(screen.queryAllByRole("heading", { name: "Lack nachbestellen" })).not.toEqual([]),
      );
    });
  },
};

/** A carry given up with Escape is no click on the link either, when the mouse is let go. */
export const LinksGivenUp: Story = {
  render: () => <Demo items={LINKED} />,
  play: async ({ canvasElement }) => {
    const card = () => canvasElement.querySelector<HTMLElement>(entry)!;
    await waitFor(() => expect(card()).not.toBeNull());
    const face = within(card()).getByRole("link");
    const [x, y] = middleOf(face);
    const carried = () => document.querySelector('[data-slot="database-view-carry"]');
    press(face, "pointerdown", x, y);
    press(face, "pointermove", x + 8, y);
    await expect(carried()).not.toBeNull();
    await fireEvent.keyDown(face, { key: "Escape" });
    await waitFor(() => expect(carried()).toBeNull());
    // Held on for longer than a click takes to follow its release.
    await pause(200);
    press(face, "pointerup", x + 8, y);
    await expect(await followed(face)).toBe(false);
    // The next press is a click again.
    press(face, "pointerdown", x, y);
    press(face, "pointerup", x, y);
    await expect(await followed(face)).toBe(true);
  },
};

/** A finger that holds an appointment and lets go opens its menu, and only that. */
export const LinksHeld: Story = {
  render: () => <Demo opens items={LINKED} />,
  play: async ({ canvasElement }) => {
    const card = () => canvasElement.querySelector<HTMLElement>('[data-calendar-entry="t12"]')!;
    await waitFor(() => expect(card()).not.toBeNull());
    const face = within(card()).getByRole("link");
    const [clientX, clientY] = middleOf(face);
    const touch = { pointerId: 2, pointerType: "touch", isPrimary: true, clientX, clientY };
    await fireEvent.pointerDown(face, touch);
    await pause(400);
    await fireEvent.pointerUp(face, touch);
    // What a browser sends after a touch that did not wander.
    await expect(await followed(face)).toBe(false);
    await waitFor(() => expect(menuRow("Umbenennen")).toBeDefined());
    await expect(document.querySelector('[role="dialog"]')).toBeNull();
  },
};

/**
 * The page's own face of an entry names it by its words: the entry points at no title the face
 * does not draw. Without `onOpen` a plain click follows the link.
 */
export const LinksOwnFace: Story = {
  render: () => (
    <Demo
      items={LINKED}
      calendarEntry={(item, { time }) => (
        <span className="flex min-w-0 flex-1 items-center gap-1.5 px-1.5 text-sm">
          <span className="truncate font-medium">{item.title}</span>
          <span className="ms-auto text-xs text-fg-muted tabular-nums">{time}</span>
        </span>
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    const cards = () => [...canvasElement.querySelectorAll("[data-calendar-entry]")];
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const missing = [...canvasElement.querySelectorAll("[aria-labelledby]")].filter((element) =>
      element
        .getAttribute("aria-labelledby")!
        .split(" ")
        .some((id) => document.getElementById(id) === null),
    );
    await expect(missing).toEqual([]);
    const card = canvasElement.querySelector('[data-calendar-entry="t12"]')!;
    await expect(card).toHaveAccessibleName(/^Theke vormontieren/);
    await expect(await followed(within(card as HTMLElement).getByRole("link"))).toBe(true);
  },
};
