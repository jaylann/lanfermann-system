import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, waitFor } from "storybook/test";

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
import { DatabaseViewContent } from "./database-view-content";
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
      <DatabaseViewContent calendarClassName={calendarClassName} />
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
