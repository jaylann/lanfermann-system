import { Alert02Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type CSSProperties, useState } from "react";
import { expect } from "storybook/test";

import { Icon } from "@/components/icon/icon";
import { LocaleProvider } from "@/locale/locale";

import { DatabaseView } from "./database-view";
import { DatabaseViewCalendarNav } from "./database-view-calendar-nav";
import { DatabaseViewContent } from "./database-view-content";
import { DatabaseViewToolbar, DatabaseViewToolbarSpacer } from "./database-view-toolbar";
import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig } from "./types";

// A calendar's week whose days are too narrow for two cards with their mark and their time side
// by side: the plan of a joinery in a small window or beside a sidebar (#653).
type NarrowArgs = {
  /** The box's width in px. */
  width: number;
  /** Times in twelve hours, under the English locale. */
  english: boolean;
};

const meta = {
  title: "Components/DatabaseViewCalendarNarrow",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 852, height: 780 } },
  },
  args: { width: 820, english: false },
  argTypes: {
    width: { control: { type: "range", min: 560, max: 1400, step: 4 } },
  },
  render: (args) => <NarrowWeek {...args} />,
} satisfies Meta<NarrowArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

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

/** The appointment open in the page's composer, which a full hour keeps in sight. */
const KEPT = "Treppe nachmessen, Familie Seidl";
/** Those nobody has confirmed: the page's own mark, which warns. */
const OPEN = new Set(["Lieferung Beschläge", "Abnahme Theke", "Kundengespräch Familie Wolf"]);

const ROWS: [title: string, kind: string, when: string][] = [
  // One alone, and two at the same time.
  ["Jahresinventur Holzlager", "buero", "2026-12-14T07:30"],
  ["Theke montieren, Café Kornblume", "montage", "2026-12-14T10:00"],
  ["Maschinen warten", "werkstatt", "2026-12-14T10:00"],
  // Half an hour apart, one after the other.
  ["Eichenbohlen zuschneiden", "werkstatt", "2026-12-15T08:00"],
  ["Lack nachbestellen", "buero", "2026-12-15T08:30"],
  ["Aufmaß Dachausbau, Familie Seidl", "aufmass", "2026-12-15T09:00"],
  ["Esstisch verleimen", "werkstatt", "2026-12-15T12:00"],
  // A mark that warns, beside another.
  ["Lieferung Beschläge", "buero", "2026-12-16T09:00"],
  ["Küchenfronten lackieren", "werkstatt", "2026-12-16T09:00"],
  ["Abnahme Einbauschrank", "abnahme", "2026-12-16T13:00"],
  ["Abnahme Theke", "abnahme", "2026-12-16T13:30"],
  // Four within an hour, one of them kept.
  ["Werkstattbesprechung", "buero", "2026-12-17T07:15"],
  ["Esstisch ausliefern, Familie Brandl", "montage", "2026-12-17T09:30"],
  ["Aufmaß Garderobe, Praxis Dr. Lang", "aufmass", "2026-12-17T09:30"],
  ["Furnier sortieren", "werkstatt", "2026-12-17T09:45"],
  [KEPT, "aufmass", "2026-12-17T09:45"],
  ["Abnahme Fensterbänke", "abnahme", "2026-12-17T13:30"],
  // A quarter hour apart.
  ["Treppe ölen, Familie Öztürk", "montage", "2026-12-18T08:00"],
  ["Kundengespräch Familie Wolf", "buero", "2026-12-18T08:15"],
  ["Haustür nachstellen", "montage", "2026-12-18T11:00"],
  ["Angebot Theke", "buero", "2026-12-18T11:15"],
  ["Leimholz abholen", "buero", "2026-12-19T08:30"],
];
const ITEMS: DatabaseItem[] = ROWS.map(([title, art, termin], at) => ({
  id: `t${at}`,
  title,
  values: { art, termin },
}));
const VIEWS: DatabaseViewConfig[] = [
  {
    id: "kalender",
    label: "Kalender",
    type: "calendar",
    calendar: { date: "termin", span: "week" },
    shown: ["art"],
  },
];

function NarrowWeek({ width, english }: NarrowArgs) {
  const [items, setItems] = useState(ITEMS);
  const [views, setViews] = useState(VIEWS);
  const week = (
    <div data-week="" style={{ width, "--box": "600px" } as CSSProperties}>
      <DatabaseView
        aria-label="Werkstattplan"
        properties={[KIND, WHEN]}
        items={items}
        onItemsChange={(next) => setItems(next)}
        views={views}
        onViewsChange={(next) => setViews(next)}
        defaultCalendarDate="2026-12-17"
        today="2026-12-17"
        now="2026-12-17T07:00"
      >
        <DatabaseViewToolbar>
          <DatabaseViewToolbarSpacer />
          <DatabaseViewCalendarNav />
        </DatabaseViewToolbar>
        <DatabaseViewContent
          calendarClassName="h-(--box) max-h-none"
          calendarKeeps={(item) => item.title === KEPT}
          calendarMark={(item) =>
            OPEN.has(item.title) ? <Icon icon={Alert02Icon} className="text-warning" /> : null
          }
          calendarMarkWarns={(item) => OPEN.has(item.title)}
        />
      </DatabaseView>
    </div>
  );
  return english ? <LocaleProvider locale="en">{week}</LocaleProvider> : week;
}

/** The next frame but one: the box's new width is measured and laid out. */
const laidOut = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );

/**
 * What is wrong in a week at the width it has: a time that is cut by its own box or its card, a
 * card that does not say its time to assistive tech, a title of more lines than its card has room
 * for, a warning that is not seen.
 */
function faultsIn(canvasElement: HTMLElement): string[] {
  const cards = [
    ...canvasElement.querySelectorAll<HTMLElement>('[data-calendar-entry][data-room="week"]'),
  ];
  let line: number | undefined;
  return cards.flatMap((card) => {
    const name = card.querySelector('[data-slot="database-view-title"]')?.textContent ?? "";
    const time = card.querySelector<HTMLElement>('[data-slot="database-view-calendar-time"]');
    if (!time || !/^\d\d:\d\d/.test(time.textContent)) return [`${name}: says no time`];
    const box = card.getBoundingClientRect();
    const faults: string[] = [];
    // What is there for assistive tech alone is a pixel wide.
    if (time.offsetWidth > 1) {
      const words = document.createRange();
      words.selectNodeContents(time);
      const at = words.getBoundingClientRect();
      const whole =
        time.scrollWidth <= time.clientWidth &&
        at.left >= box.left &&
        at.right <= box.right &&
        // The font's own box is a little taller than its digits and a close line.
        at.top >= box.top - 2 &&
        at.bottom <= box.bottom + 2;
      if (!whole) faults.push(`${name}: ${time.textContent} is cut`);
    }
    // The box that cuts the title: the words themselves run on behind it.
    let title = card.querySelector('[data-slot="database-view-title"]');
    while (title && title !== card && getComputedStyle(title).overflowY !== "hidden") {
      title = title.parentElement;
    }
    const top = title ? Math.round(title.getBoundingClientRect().top - box.top) : 0;
    // Under a time or a mark every title starts as far down as its neighbours'.
    if ((time.offsetWidth > 1 || OPEN.has(name)) && Math.abs(top - (line ??= top)) > 1) {
      faults.push(`${name}: the title starts at ${top}px`);
    }
    if (title && title.getBoundingClientRect().bottom > box.bottom + 2) {
      faults.push(`${name}: the title leaves its card`);
    }
    if (OPEN.has(name)) {
      const mark = card.querySelector('[data-slot="database-view-calendar-mark"]');
      if (!mark || mark.getBoundingClientRect().width < 14) faults.push(`${name}: warns unseen`);
    }
    return faults;
  });
}

/** Whole at every width a week of seven days has, from the narrowest on. */
const whole: NonNullable<Story["play"]> = async ({ canvasElement, step }) => {
  const box = canvasElement.querySelector<HTMLElement>("[data-week]");
  if (!box) throw new Error("The story has no week.");
  const kept = box.style.width;
  await document.fonts.ready;
  await step("No time is cut at any width between a phone's and a wide window's", async () => {
    const faults: string[] = [];
    for (let width = 564; width <= 1400; width += 12) {
      box.style.width = `${width}px`;
      await laidOut();
      faults.push(...faultsIn(canvasElement).map((fault) => `${width}: ${fault}`));
    }
    await expect(faults).toEqual([]);
  });
  box.style.width = kept;
};

/** The mark gives way first; one that warns stays, and the time goes in its place. */
export const NarrowCards: Story = {};

/** In a smaller box the time goes as a whole, and the title takes its line. */
export const NarrowestCards: Story = {
  args: { width: 720 },
  parameters: { visual: { viewport: { width: 752, height: 780 } } },
};

/** A time in twelve hours is longer, so what it needs is more. */
export const NarrowCardsEnglish: Story = {
  args: { width: 1024, english: true },
  parameters: { visual: { viewport: { width: 1056, height: 780 } } },
};

export const Whole: Story = { play: whole };
export const WholeEnglish: Story = { args: { english: true }, play: whole };
