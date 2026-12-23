import { CalendarAdd01Icon, SquareLock02Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState } from "react";
import { expect, fireEvent, fn, screen, userEvent, waitFor } from "storybook/test";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/context-menu/context-menu";
import {
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@/components/menu/menu";

import { DatabaseView, type DatabaseViewProps } from "./database-view";
import { DatabaseViewCalendarNav } from "./database-view-calendar-nav";
import { DatabaseViewContent, type DatabaseViewContentProps } from "./database-view-content";
import { DatabaseViewToolbar, DatabaseViewToolbarSpacer } from "./database-view-toolbar";
import type { DatabaseNewStart } from "./new-record";
import type {
  DatabaseCalendarSpan,
  DatabaseItem,
  DatabaseProperty,
  DatabaseViewAbilities,
} from "./types";

// The menu of an empty place on a calendar (`calendarMenu`): the big room of a music school,
// Musikschule Lindenhof, where a lesson is entered or the room is kept free.
const meta = {
  title: "Components/DatabaseViewCalendarMenu",
  component: School,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 900 } },
  },
} satisfies Meta<typeof School>;

export default meta;
type Story = StoryObj<typeof meta>;

const TODAY = "2026-12-17";
const NOW = "2026-12-17T10:40";

const KIND: DatabaseProperty = {
  id: "art",
  label: "Art",
  type: "status",
  options: [
    { id: "frei", label: "Freigehalten", color: "gray", phase: "todo" },
    { id: "stunde", label: "Unterricht", color: "blue", phase: "doing" },
    { id: "probe", label: "Probe", color: "purple", phase: "doing" },
    { id: "vorspiel", label: "Vorspiel", color: "orange", phase: "doing" },
  ],
};
const WHEN: DatabaseProperty = { id: "termin", label: "Termin", type: "date", time: true };

const ROWS: [title: string, kind: string, when: string][] = [
  ["Geige, Gruppe am Dienstag", "stunde", "2026-12-01T15:00"],
  ["Klavier, Frau Aydin", "stunde", "2026-12-03T10:00"],
  ["Orchester, Streicher", "probe", "2026-12-04T17:30"],
  ["Klavier stimmen", "frei", "2026-12-07T08:00"],
  ["Geige, Gruppe am Dienstag", "stunde", "2026-12-08T15:00"],
  ["Orchester, Bläser", "probe", "2026-12-11T17:30"],
  ["Schlagzeug, Herr Lindner", "stunde", "2026-12-14T09:00"],
  ["Chor der Eltern", "probe", "2026-12-14T19:00"],
  ["Geige, Gruppe am Dienstag", "stunde", "2026-12-15T15:00"],
  ["Klavier, Frau Aydin", "stunde", "2026-12-17T10:00"],
  ["Generalprobe", "probe", "2026-12-17T16:00"],
  ["Stühle stellen", "frei", "2026-12-18"],
  ["Vorspiel zu Weihnachten", "vorspiel", "2026-12-18T17:00"],
  ["Klavier, Frau Aydin", "stunde", "2026-12-21T10:00"],
  ["Weihnachtsferien", "frei", "2026-12-24"],
];
const ITEMS: DatabaseItem[] = ROWS.map(([title, art, termin], at) => ({
  id: `m${at}`,
  title,
  values: { art, termin },
}));

/** Which element of a calendar the menu opens on by itself, and where in it, for a still picture. */
type OpenOn = { on: string; x?: number; y?: number };

type SchoolProps = {
  span?: DatabaseCalendarSpan;
  date?: string;
  properties?: DatabaseProperty[];
  can?: DatabaseViewAbilities;
  allows?: DatabaseViewContentProps["calendarAllows"];
  open?: OpenOn;
  /** What the menu offers in place of the school's two entries. */
  calendarMenu?: DatabaseViewContentProps["calendarMenu"];
  onCreate?: DatabaseViewProps["onCreate"];
};

/** The room's plan as the school keeps it: what the menu offers is added at the place. */
function School({
  span = "month",
  date = TODAY,
  properties = [KIND, WHEN],
  can,
  allows,
  open,
  calendarMenu,
  onCreate,
}: SchoolProps) {
  const [items, setItems] = useState(ITEMS);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = box.current;
    if (!open || !node) return;
    let frame = 0;
    // Again as the window takes its size: the menu stands where the pointer was.
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const target = node.querySelector(open.on);
        if (!target) return;
        const rect = target.getBoundingClientRect();
        target.dispatchEvent(
          new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            clientX: rect.left + (open.x ?? rect.width / 2),
            clientY: rect.top + (open.y ?? rect.height / 2),
          }),
        );
      });
    });
    observer.observe(node);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [open]);
  const add = (title: string, art: string, termin: string) =>
    setItems((now) => [...now, { id: `n${now.length}`, title, values: { art, termin } }]);
  return (
    <div ref={box}>
      <DatabaseView
        aria-label="Großer Saal"
        properties={properties}
        items={items}
        onItemsChange={(next) => setItems(next)}
        views={[
          {
            id: "plan",
            label: "Plan",
            type: "calendar",
            calendar: { date: "termin", span },
            shown: ["art"],
          },
        ]}
        defaultCalendarDate={date}
        today={TODAY}
        now={NOW}
        can={can}
        onCreate={onCreate}
      >
        <DatabaseViewToolbar>
          <DatabaseViewToolbarSpacer />
          <DatabaseViewCalendarNav />
        </DatabaseViewToolbar>
        <DatabaseViewContent
          calendarAllows={allows}
          calendarMenu={
            calendarMenu ??
            ((at) => (
              <>
                <MenuItem icon={CalendarAdd01Icon} onClick={() => add("Neue Stunde", "stunde", at)}>
                  Neue Stunde
                </MenuItem>
                <MenuItem icon={SquareLock02Icon} onClick={() => add("Freigehalten", "frei", at)}>
                  Saal freihalten
                </MenuItem>
              </>
            ))
          }
        />
      </DatabaseView>
    </div>
  );
}

/** On an empty day of a month: the menu names the day, which keeps the wash of a hover. */
export const Month: Story = {
  args: { open: { on: '[data-calendar-day="2026-12-16"]' } },
};

/** On a day of the month beside it: the wash lies over the well. */
export const MonthOutside: Story = {
  args: { open: { on: '[data-calendar-day="2027-01-02"]' } },
};

/** On a quarter hour of a week: the box a press would write in stays, with its time. */
export const Week: Story = {
  args: { span: "week", open: { on: '[data-calendar-column="2026-12-16"]', y: 11.3 * 64 } },
};

/** On the strip of days alone over a week, or on a day's name above it: the day without a time. */
export const WeekStrip: Story = {
  args: { span: "week", open: { on: '[data-calendar-strip][data-calendar-day="2026-12-16"]' } },
};

const TIMED: DatabaseProperty[] = [KIND, { ...WHEN, timeRequired: true }];

/** On a day's name where every record has its time: the one its „+“ begins with. */
export const WeekNameTimed: Story = {
  args: {
    span: "week",
    properties: TIMED,
    open: { on: '[data-calendar-day-key="2026-12-19"]' },
  },
};

/** One day alone. */
export const Day: Story = {
  args: { span: "day", open: { on: '[data-calendar-column="2026-12-17"]', y: 12.6 * 64 } },
};

/** Where the page's entries begin with a heading of their own, a line stands before it. */
export const OwnHeading: Story = {
  args: {
    open: { on: '[data-calendar-day="2026-12-16"]' },
    calendarMenu: () => (
      <MenuGroup>
        <MenuGroupLabel>Neu im Saal</MenuGroupLabel>
        <MenuItem icon={CalendarAdd01Icon}>Neue Stunde</MenuItem>
        <MenuItem icon={SquareLock02Icon}>Saal freihalten</MenuItem>
      </MenuGroup>
    ),
  },
};

const PHONE = { visual: { viewport: { width: 390, height: 844 } } };

/** A finger held on a day of a phone's month: the day picked before it stays picked. */
export const PhoneMonth: Story = {
  parameters: PHONE,
  args: { open: { on: '[data-calendar-day-key="2026-12-22"]' } },
};

/** Held on the picked day itself: its tint takes the wash as well. */
export const PhoneMonthPicked: Story = {
  parameters: PHONE,
  args: { open: { on: '[data-calendar-day="2026-12-17"]', y: 24 } },
};

/** Held at a day's corner: the sheet lies over the whole day, and only its first line names it. */
export const PhoneMonthCovered: Story = {
  parameters: PHONE,
  args: { open: { on: '[data-calendar-day="2026-12-22"]', x: 2, y: 2 } },
};

/** At the edge of the smallest screens. */
export const SmallPhoneMonth: Story = {
  parameters: { visual: { viewport: { width: 320, height: 740 } } },
  args: { open: { on: '[data-calendar-day-key="2026-12-20"]' } },
};

/** A finger held on a quarter hour: the sheet lies over the time, and says it. */
export const PhoneDay: Story = {
  parameters: PHONE,
  args: { span: "day", open: { on: '[data-calendar-column="2026-12-17"]', y: 12.6 * 64 } },
};

/** The menu that is open, by the name of its place. */
const menuNow = () =>
  document.querySelector('[data-slot="context-menu-content"]:not([data-closed])');
const nameNow = () => menuNow()?.getAttribute("aria-label") ?? null;
/** A right click in an element, `y` px under its top. Whether the browser's own menu is held back. */
const rightClick = async (on: Element, y = 8, x = 8) => {
  const box = on.getBoundingClientRect();
  const point = { clientX: box.left + x, clientY: box.top + y, button: 2 };
  return !(await fireEvent.contextMenu(on, point));
};
const close = async () => {
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
};
const find = (root: Element, selector: string) => root.querySelector<HTMLElement>(selector)!;
const asked = fn((at: string) => <MenuItem>{`Neue Stunde, ${at}`}</MenuItem>);

/**
 * The place under the pointer is the one a press there would write on: a day of a month, a
 * quarter hour, the day alone in the strip or on a day's name. An entry keeps its own menu.
 */
export const Places: Story = {
  args: { span: "week", calendarMenu: asked },
  play: async ({ canvasElement, step }) => {
    const column = () => find(canvasElement, '[data-calendar-column="2026-12-17"]');
    await waitFor(() => expect(column()).not.toBeNull());

    await step("Eine Viertelstunde", async () => {
      await expect(await rightClick(column(), 13.4 * 64)).toBe(true);
      await waitFor(() => expect(nameNow()).toBe("Donnerstag, 17. Dezember 2026, 13:15"));
      await screen.findByText("Do., 17. Dez., 13:15");
      await screen.findByText("Neue Stunde, 2026-12-17T13:15");
      const ghost = find(canvasElement, '[data-slot="database-view-calendar-ghost"]');
      await expect(ghost).toHaveTextContent("13:15");
      await close();
      await expect(canvasElement.querySelector("[data-asked]")).toBeNull();
    });

    await step("Neben einer Karte und unter ihr", async () => {
      const card = find(column(), "[data-calendar-entry]");
      const box = card.parentElement!;
      await expect(await rightClick(box, 4, box.clientWidth - 2)).toBe(true);
      await waitFor(() => expect(nameNow()).toBe("Donnerstag, 17. Dezember 2026, 10:00"));
      await close();
      asked.mockClear();
      await rightClick(card);
      await screen.findByRole("menuitem", { name: "Umbenennen" });
      await expect(nameNow()).toBeNull();
      await expect(asked).not.toHaveBeenCalled();
      await close();
    });

    await step("Auf einer Karte gehalten, über den Rand des Tages gerutscht", async () => {
      const card = find(column(), "[data-calendar-entry]");
      const over = column().getBoundingClientRect().left - 1 - card.getBoundingClientRect().left;
      await rightClick(card, 8, over);
      await screen.findByRole("menuitem", { name: "Umbenennen" });
      await expect(nameNow()).toBeNull();
      await expect(asked).not.toHaveBeenCalled();
      await close();
    });

    await step("Der Tag allein: im Streifen und auf seinem Namen", async () => {
      for (const selector of [
        '[data-calendar-strip][data-calendar-day="2026-12-19"]',
        '[data-calendar-day-key="2026-12-19"]',
      ]) {
        await expect(await rightClick(find(canvasElement, selector))).toBe(true);
        await waitFor(() => expect(nameNow()).toBe("Samstag, 19. Dezember 2026"));
        await expect(find(canvasElement, "[data-asked]")).toHaveAttribute("data-calendar-strip");
        await close();
      }
    });
  },
};

/** Where every record has its time, a day's name stands for the first one free. */
export const PlacesTimed: Story = {
  args: {
    span: "week",
    properties: TIMED,
    allows: (at) => at >= NOW,
    calendarMenu: asked,
  },
  play: async ({ canvasElement }) => {
    const name = () => find(canvasElement, '[data-calendar-day-key="2026-12-17"]');
    await waitFor(() => expect(name()).not.toBeNull());
    await expect(await rightClick(name())).toBe(true);
    await waitFor(() => expect(nameNow()).toBe("Donnerstag, 17. Dezember 2026, 10:45"));
    await close();
    // No day alone is written here: the strip has nothing to offer.
    await expect(await rightClick(find(canvasElement, "[data-calendar-strip]"))).toBe(false);
  },
};

/** What is chosen is written on the place, and the focus goes back to the day. */
export const Choose: Story = {
  play: async ({ canvasElement, step }) => {
    const day = (iso: string) => find(canvasElement, `[data-calendar-day="${iso}"]`);
    const key = (iso: string) => find(canvasElement, `[data-calendar-day-key="${iso}"]`);
    await waitFor(() => expect(day("2026-12-22")).not.toBeNull());

    await step("Ein Eintrag des Menüs", async () => {
      await rightClick(day("2026-12-22"), 60);
      await waitFor(() => expect(day("2026-12-22")).toHaveAttribute("data-asked"));
      await userEvent.click(await screen.findByRole("menuitem", { name: "Saal freihalten" }));
      await waitFor(() => expect(day("2026-12-22")).toHaveTextContent("Freigehalten"));
      await waitFor(() => expect(document.activeElement).toBe(key("2026-12-22")));
    });

    await step("Escape schließt es, und die Pfeile gehen vom Tag weiter", async () => {
      key("2026-12-16").focus();
      await rightClick(key("2026-12-16"));
      await waitFor(() => expect(nameNow()).toBe("Mittwoch, 16. Dezember 2026"));
      await close();
      await waitFor(() => expect(document.activeElement).toBe(key("2026-12-16")));
      // On to the day shown, which is drawn already.
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() => expect(document.activeElement).toBe(key("2026-12-17")));
    });
  },
};

/**
 * The page moves the calendar on while the menu is open: its day is out of sight, so the focus
 * goes to the day now shown.
 */
export const CalendarMoves: Story = {
  play: async ({ canvasElement, step }) => {
    const key = (day: string) =>
      find(canvasElement, `[data-calendar-day-key="${day}"]:not([inert] *)`);
    const moveOn = async (from: string, name: string, next: string, to: string) => {
      await waitFor(() => expect(key(from)).not.toBeNull());
      key(from).focus();
      await rightClick(key(from));
      await waitFor(() => expect(nameNow()).toBe(name));
      // The menu is modal: the page's own change comes from elsewhere, not from a press.
      find(canvasElement, `button[aria-label="${next}"]`).click();
      await waitFor(() => expect(key(to)).not.toBeNull());
      await close();
      await waitFor(() => expect(document.activeElement).toBe(key(to)));
    };
    await step("Einen Monat weiter", () =>
      moveOn("2026-12-16", "Mittwoch, 16. Dezember 2026", "Zum nächsten Monat", "2027-01-17"),
    );
    await step("Eine Woche weiter", async () => {
      await userEvent.click(screen.getByRole("button", { name: "Woche" }));
      const name = "Mittwoch, 13. Januar 2027";
      await moveOn("2027-01-13", name, "Zur nächsten Woche", "2027-01-24");
    });
  },
};

/** A menu inside the menu: chosen there, the focus goes back to the day as well. */
export const SubMenu: Story = {
  args: {
    calendarMenu: () => (
      <MenuSub>
        <MenuSubTrigger icon={CalendarAdd01Icon}>Neue Stunde</MenuSubTrigger>
        <MenuSubContent>
          <MenuItem>Klavier</MenuItem>
          <MenuItem>Geige</MenuItem>
        </MenuSubContent>
      </MenuSub>
    ),
  },
  play: async ({ canvasElement }) => {
    const key = () => find(canvasElement, '[data-calendar-day-key="2026-12-22"]');
    await waitFor(() => expect(key()).not.toBeNull());
    for (const byKey of [true, false]) {
      key().focus();
      await rightClick(key());
      await waitFor(() => expect(nameNow()).toBe("Dienstag, 22. Dezember 2026"));
      (await screen.findByRole("menuitem", { name: "Neue Stunde" })).focus();
      await userEvent.keyboard("{ArrowRight}");
      const item = await screen.findByRole("menuitem", { name: "Klavier" });
      await waitFor(() => expect(item).toHaveFocus());
      if (byKey) await userEvent.keyboard("{Enter}");
      else await userEvent.click(item);
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
      await waitFor(() => expect(key()).toHaveFocus());
    }
  },
};

const RULES = { open: "Offen", full: "Ausgebucht", nothing: "Ohne Angebot", read: "Nur lesen" };

/** A page that lives: its rules change while a menu is open. */
function LiveSchool() {
  const [rule, setRule] = useState<keyof typeof RULES>("open");
  return (
    <>
      {(Object.keys(RULES) as (keyof typeof RULES)[]).map((each) => (
        <button key={each} type="button" onClick={() => setRule(each)}>
          {RULES[each]}
        </button>
      ))}
      <School
        can={{ create: rule !== "read" }}
        allows={() => rule !== "full"}
        calendarMenu={() => (rule === "nothing" ? null : <MenuItem>Neue Stunde</MenuItem>)}
      />
    </>
  );
}

/** Refused, or with nothing left to offer, an open menu closes and stays closed. */
export const RulesChange: Story = {
  render: () => <LiveSchool />,
  play: async ({ canvasElement, step }) => {
    const day = () => find(canvasElement, '[data-calendar-day="2026-12-22"]');
    // The menu is modal: the page's own change comes from elsewhere, not from a press.
    const rule = (name: string) =>
      [...canvasElement.querySelectorAll("button")]
        .find((key) => key.textContent === name)!
        .click();
    await waitFor(() => expect(day()).not.toBeNull());
    for (const name of [RULES.full, RULES.nothing, RULES.read]) {
      await step(name, async () => {
        await rightClick(day(), 60);
        await waitFor(() => expect(day()).toHaveAttribute("data-asked"));
        rule(name);
        await waitFor(() => expect(day()).not.toHaveAttribute("data-asked"));
        await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
        rule(RULES.open);
        await new Promise((resolve) => setTimeout(resolve, 200));
        await expect(menuNow()).toBeNull();
        await expect(day()).not.toHaveAttribute("data-asked");
      });
    }
  },
};

/** In a panel with a menu of the page's own, a finger on a day opens the day's alone. */
export const InsidePageMenu: Story = {
  render: () => (
    <ContextMenu>
      <ContextMenuTrigger>
        <School />
      </ContextMenuTrigger>
      <ContextMenuContent aria-label="Saal">
        <MenuItem>Plan drucken</MenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
  play: async ({ canvasElement, step }) => {
    const day = () => find(canvasElement, '[data-calendar-day="2026-12-22"]');
    const names = () =>
      [...document.querySelectorAll('[role="menu"]')].map((menu) =>
        menu.getAttribute("aria-label"),
      );
    const hold = async (on: Element) => {
      const { left, top } = on.getBoundingClientRect();
      const touch = new Touch({ identifier: 1, target: on, clientX: left + 8, clientY: top + 4 });
      const finger = (type: string, touches: Touch[]) =>
        on.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches }));
      finger("touchstart", [touch]);
      await new Promise((resolve) => setTimeout(resolve, 650));
      finger("touchend", []);
    };
    await waitFor(() => expect(day()).not.toBeNull());
    await step("Auf einem Tag das Menü des Tages", async () => {
      await hold(day());
      await expect(names()).toEqual(["Dienstag, 22. Dezember 2026"]);
      await close();
    });
    await step("Neben den Tagen das der Seite", async () => {
      await hold(find(canvasElement, '[data-slot="database-view-calendar-title"]'));
      await expect(names()).toEqual(["Saal"]);
      await close();
    });
  },
};

/**
 * With a finger the keys of a day reach 44px, past the day's edge. The menu is the day's under the
 * finger all the same, not that of the key it touched.
 */
export const DayUnderFinger: Story = {
  render: () => (
    <div data-pointer="coarse">
      <School />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const day = () => find(canvasElement, '[data-calendar-day="2026-12-09"]');
    await waitFor(() => expect(day()).not.toBeNull());
    day().scrollIntoView({ block: "center" });
    const box = day().getBoundingClientRect();
    const point = { clientX: box.left + 18, clientY: box.bottom - 2, button: 2 };
    const key = document.elementFromPoint(point.clientX, point.clientY)!;
    await expect(key).toHaveAttribute("data-calendar-day-key", "2026-12-16");
    await fireEvent.contextMenu(key, point);
    await waitFor(() => expect(nameNow()).toBe("Mittwoch, 9. Dezember 2026"));
    await close();
  },
};

/** Nothing to offer: no menu opens, and the browser's own is left alone. */
export const NothingToOffer: Story = {
  args: {
    allows: (at) => at >= TODAY,
    calendarMenu: (at) => (at === "2026-12-22" ? <>{null}</> : <MenuItem>Neue Stunde</MenuItem>),
  },
  play: async ({ canvasElement }) => {
    const day = (iso: string) => find(canvasElement, `[data-calendar-day="${iso}"]`);
    await waitFor(() => expect(day("2026-12-22")).not.toBeNull());
    // The page has no entry for it; nothing may be written there; beside the days.
    await expect(await rightClick(day("2026-12-22"), 60)).toBe(false);
    await expect(await rightClick(day("2026-12-16"), 60)).toBe(false);
    await expect(await rightClick(find(canvasElement, "[data-calendar-day]").parentElement!)).toBe(
      false,
    );
    await expect(menuNow()).toBeNull();
    await expect(await rightClick(day("2026-12-23"), 60)).toBe(true);
    await waitFor(() => expect(nameNow()).toBe("Mittwoch, 23. Dezember 2026"));
    await close();
  },
};

/** Where no record is made (`can.create`) the menu is not asked for at all. */
export const ReadOnly: Story = {
  args: { can: { create: false }, calendarMenu: asked },
  play: async ({ canvasElement }) => {
    const day = () => find(canvasElement, '[data-calendar-day="2026-12-22"]');
    await waitFor(() => expect(day()).not.toBeNull());
    asked.mockClear();
    await expect(await rightClick(day(), 60)).toBe(false);
    await expect(asked).not.toHaveBeenCalled();
  },
};

const made = fn<(start: DatabaseNewStart) => void>();
const offered = fn<(at: string, start: DatabaseNewStart) => void>();

/** The press stays as it was, and the menu is handed what it would have started. */
export const PressStays: Story = {
  args: {
    span: "week",
    onCreate: made,
    calendarMenu: (at, start) => (
      <MenuItem onClick={() => offered(at, start)}>Neue Stunde</MenuItem>
    ),
  },
  play: async ({ canvasElement }) => {
    const column = () => find(canvasElement, '[data-calendar-column="2026-12-16"]');
    await waitFor(() => expect(column()).not.toBeNull());
    made.mockClear();
    offered.mockClear();
    const box = column().getBoundingClientRect();
    const point = { clientX: box.left + 8, clientY: box.top + 12 * 64 + 4 };
    await fireEvent.click(column(), point);
    await expect(made).toHaveBeenCalledTimes(1);
    await fireEvent.contextMenu(column(), { ...point, button: 2 });
    await userEvent.click(await screen.findByRole("menuitem", { name: "Neue Stunde" }));
    await expect(made).toHaveBeenCalledTimes(1);
    await expect(offered).toHaveBeenCalledWith("2026-12-16T12:00", made.mock.calls[0]?.[0]);
  },
};
