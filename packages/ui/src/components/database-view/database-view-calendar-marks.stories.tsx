import {
  Alert02Icon,
  DrumIcon,
  GuitarIcon,
  Mic01Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";

import { Icon } from "@/components/icon/icon";

import { DatabaseView } from "./database-view";
import { DatabaseViewCalendarNav } from "./database-view-calendar-nav";
import { DatabaseViewContent, type DatabaseViewContentProps } from "./database-view-content";
import { DatabaseViewToolbar, DatabaseViewToolbarSpacer } from "./database-view-toolbar";
import type { DatabaseCalendarSpan, DatabaseItem, DatabaseProperty } from "./types";

// A page's own mark of a calendar's entry (`calendarMark`), most of all in a phone's month, which
// shows nothing else of one: the plan of a rehearsal studio, whose held slots wear the band. And
// which of these marks warn (`calendarMarkWarns`), so that a full day keeps one in sight.
const meta = {
  title: "Components/DatabaseViewCalendarMarks",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 390, height: 844 } },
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

/** A band's sign: two shapes on a ground, as an app's icon is drawn. */
const sign = (ground: string, ink: string, shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${ground}"/><g fill="${ink}">${shape}</g></svg>`,
  )}`;

/** A sign twice as wide as it is high, as many logos are. */
const wide =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="32"><rect width="64" height="32" rx="8" fill="#0b6b57"/></svg>',
  );

const picture = (src: string) => <img src={src} alt="" />;
const letter = (first: string) => (
  <span className="flex size-3.5 items-center justify-center rounded-xs bg-fg-body text-[0.625rem] leading-none font-semibold text-ground">
    {first}
  </span>
);

/** What each band wears: a picture, an icon, a letter, a dot. */
const BANDS: Record<string, { name: string; mark: ReactNode }> = {
  kessel: {
    name: "Die Kesselflicker",
    mark: picture(sign("#b3261e", "#fff", '<path d="M7 9h18l-3 15H10z"/>')),
  },
  trio: {
    name: "Trio Halbdunkel",
    mark: picture(sign("#1f2a5c", "#ffd35c", '<path d="M21 6a11 11 0 1 0 5 15A9 9 0 0 1 21 6z"/>')),
  },
  schicht: { name: "Nachtschicht", mark: <Icon icon={GuitarIcon} /> },
  schule: { name: "Schulband der Realschule", mark: <Icon icon={DrumIcon} /> },
  chor: { name: "Chor der Volkshochschule", mark: <Icon icon={Mic01Icon} className="text-fg" /> },
  blech: { name: "Blechquintett Rosenheim", mark: letter("B") },
  // Three that would not keep to the square by themselves.
  wide: { name: "Bläserklasse", mark: picture(wide) },
  nested: {
    name: "Orchester im Keller",
    mark: (
      <span className="flex">
        <Icon icon={GuitarIcon} size={24} />
      </span>
    ),
  },
  words: { name: "Zweiklang", mark: <span className="text-fg">ZWEI</span> },
  // A dot drawn by its border: forced colours drop a ground.
  solo: {
    name: "Klavier allein",
    mark: <span className="size-1.5 rounded-full border-3 border-current" />,
  },
};

const ROWS: [band: string, state: string, when: string][] = [
  ["chor", "gespielt", "2026-12-01T18:00"],
  ["kessel", "gespielt", "2026-12-03T19:00"],
  ["trio", "gehalten", "2026-12-04T19:00"],
  ["schule", "gehalten", "2026-12-07T14:00"],
  ["blech", "gehalten", "2026-12-08T17:00"],
  ["schicht", "gespielt", "2026-12-08T20:00"],
  ["solo", "gehalten", "2026-12-10T10:00"],
  ["kessel", "gehalten", "2026-12-11T19:00"],
  ["trio", "gehalten", "2026-12-14T09:00"],
  ["schicht", "gehalten", "2026-12-14T13:00"],
  ["blech", "gehalten", "2026-12-14T18:00"],
  ["kessel", "gehalten", "2026-12-16T09:00"],
  ["trio", "gebucht", "2026-12-16T12:00"],
  ["schule", "gehalten", "2026-12-16T14:00"],
  ["schicht", "geplatzt", "2026-12-16T19:00"],
  ["chor", "gehalten", "2026-12-17T09:00"],
  ["kessel", "gehalten", "2026-12-17T14:00"],
  ["trio", "gebucht", "2026-12-17T19:00"],
  ["blech", "gebucht", "2026-12-18T17:00"],
  ["schicht", "gehalten", "2026-12-18T20:00"],
  ...Array.from({ length: 12 }, (_, at): [string, string, string] => [
    ["kessel", "trio", "schicht", "schule", "chor", "blech", "solo"][at % 7] ?? "solo",
    "gehalten",
    `2026-12-19T${String(8 + at)}:00`.replace("T8", "T08").replace("T9", "T09"),
  ]),
  ["wide", "gehalten", "2026-12-21T10:00"],
  ["nested", "gehalten", "2026-12-21T14:00"],
  ["words", "gehalten", "2026-12-21T18:00"],
  ["schule", "gehalten", "2026-12-22T14:00"],
  ["chor", "gebucht", "2026-12-23T18:00"],
];

const ITEMS: DatabaseItem[] = ROWS.map(([band, stand, termin], at) => ({
  id: `p${at}`,
  title: BANDS[band]?.name ?? band,
  values: { stand, termin, band },
}));

/** A held slot wears its band; what is booked, played or fell through keeps the state's mark. */
const bandMark: DatabaseViewContentProps["calendarMark"] = (item) =>
  item.values.stand === "gehalten" ? BANDS[String(item.values.band)]?.mark : null;

/**
 * Fuller days, a letter per slot in its order: `h` held, `b` booked, `x` fell through, `w` held
 * and confirmed by nobody, `k` held and open in the page's composer.
 */
const FULL_DAYS: Record<string, string> = {
  "2026-12-07": "hhhw",
  "2026-12-08": "whhbh",
  "2026-12-09": "hhxhw",
  "2026-12-10": "hhwxwh",
  "2026-12-11": "hkhhw",
  "2026-12-12": "hbw",
  "2026-12-13": "w",
  "2026-12-14": "hhhhhhhhhhwh",
  "2026-12-15": "hhhhxhhhhwhh",
  "2026-12-16": "hhkhhhhhhwhh",
  "2026-12-17": "hhhhhhhhhhw",
  "2026-12-18": "hhwhhw",
  "2026-12-19": "hhhbh",
};
const FULL_ITEMS: DatabaseItem[] = Object.entries(FULL_DAYS).flatMap(([day, slots]) =>
  [...slots].map((slot, at) => {
    const band = ["kessel", "trio", "schicht", "blech", "chor"][(at * 3) % 5] ?? "solo";
    const name = BANDS[band]?.name ?? band;
    return {
      id: `${day}-${at}`,
      title: slot === "w" ? `Nicht bestätigt: ${name}` : name,
      values: {
        stand: { b: "gebucht", x: "geplatzt" }[slot] ?? "gehalten",
        termin: `${day}T${String(8 + at).padStart(2, "0")}:00`,
        band,
        slot,
      },
    };
  }),
);

/** A slot that nobody confirmed wears a warning, the one in the composer a pencil. */
const slotMark: DatabaseViewContentProps["calendarMark"] = (item, context) => {
  if (item.values.slot === "w") {
    return <Icon icon={Alert02Icon} data-mark="warnt" className="text-warning" />;
  }
  if (item.values.slot === "k") {
    return <Icon icon={PencilEdit02Icon} data-mark="offen" className="text-accent" />;
  }
  return bandMark(item, context);
};

/** The studio on its fuller days; without `warns` as the view shows them by itself. */
function FullStudio({ warns = true, label }: { warns?: boolean; label?: string }) {
  return (
    <Studio
      records={FULL_ITEMS}
      date="2026-12-10"
      label={label}
      calendarMark={slotMark}
      calendarKeeps={({ values }) => values.slot === "k"}
      calendarMarkWarns={warns ? ({ values }) => values.slot === "w" : undefined}
    />
  );
}

function Studio({
  span = "month",
  shown = ["stand"],
  label = "Proberaum",
  records = ITEMS,
  date = TODAY,
  ...content
}: {
  span?: DatabaseCalendarSpan;
  shown?: string[];
  label?: string;
  records?: DatabaseItem[];
  /** The day that is picked, whose list stands under a phone's month. */
  date?: string;
} & Pick<
  DatabaseViewContentProps,
  "calendarMark" | "calendarEntry" | "calendarKeeps" | "calendarMarkWarns"
>) {
  const [items, setItems] = useState(records);
  return (
    <DatabaseView
      aria-label={label}
      properties={[STATE, WHEN]}
      items={items}
      onItemsChange={(next) => setItems(next)}
      views={[
        { id: "plan", label: "Plan", type: "calendar", calendar: { date: "termin", span }, shown },
      ]}
      defaultCalendarDate={date}
      today={TODAY}
      now={NOW}
    >
      <DatabaseViewToolbar>
        <DatabaseViewToolbarSpacer />
        <DatabaseViewCalendarNav />
      </DatabaseViewToolbar>
      <DatabaseViewContent {...content} />
    </DatabaseView>
  );
}

/**
 * On a phone a day shows its slots by the bands that hold them, as a picture, an icon, a letter
 * or a dot, and what is booked by its state. A full day shows two and how many more.
 */
export const PhoneMonth: Story = {
  render: () => <Studio calendarMark={bandMark} />,
};

/** The same on the smallest screens. */
export const SmallPhoneMonth: Story = {
  parameters: { visual: { viewport: { width: 320, height: 740 } } },
  render: () => <Studio calendarMark={bandMark} />,
};

/** With a face of the page's own in the list: the month over it still shows the marks. */
export const PhoneMonthOwnFace: Story = {
  render: () => (
    <Studio
      calendarMark={bandMark}
      calendarEntry={(item, { time }) => (
        <span className="flex min-w-0 flex-1 items-center gap-2 px-1.5 text-sm">
          <span className="text-xs text-fg-muted tabular-nums">{time}</span>
          <span className="truncate font-medium">{item.title}</span>
        </span>
      )}
    />
  ),
};

/** Where the view shows no state, what the page has no mark for keeps the view's dot. */
export const PhoneMonthNoState: Story = {
  render: () => <Studio calendarMark={bandMark} shown={[]} />,
};

/**
 * A slot that nobody confirmed keeps its warning in sight on a full day, in its place by its time,
 * though it is held as the others are. It stands beside one that fell through (the 9th, the 10th
 * with two that warn) and beside the one in the composer (the 11th). With „+11“ one mark is
 * left: the warning's before the red one's (the 15th), the open one's before both (the 16th).
 */
export const PhoneMonthWarns: Story = {
  render: () => <FullStudio />,
};

/** The same on the smallest screens, where two marks and „+n“ fill the day. */
export const SmallPhoneMonthWarns: Story = {
  parameters: { visual: { viewport: { width: 320, height: 740 } } },
  render: () => <FullStudio />,
};

/** Before the words of the view's own face, at 14px: a month on a desktop. */
export const Month: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 900 } } },
  render: () => <Studio calendarMark={bandMark} />,
};

/** And in the hours, in the ink of the state. */
export const Week: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 900 } } },
  render: () => <Studio span="week" calendarMark={bandMark} />,
};

/** The marks keep to their size and their day, and say nothing to assistive tech. */
export const MarksRead: Story = {
  render: () => (
    <>
      {[358, 288].map((width) => (
        <div key={width} style={{ width }}>
          <Studio calendarMark={bandMark} label={`${width} Pixel`} />
        </div>
      ))}
    </>
  ),
  play: async ({ canvasElement, step }) => {
    const views = [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="database-view"]')];
    await waitFor(() =>
      expect(canvasElement.querySelectorAll("[data-narrow]")).toHaveLength(views.length),
    );
    for (const view of views) {
      const day = (iso: string) => view.querySelector<HTMLElement>(`[data-calendar-day="${iso}"]`)!;
      const run = (iso: string) =>
        day(iso).querySelector<HTMLElement>('[data-slot$="calendar-marks"]')!;
      const marks = (iso: string) => [
        ...run(iso).querySelectorAll<HTMLElement>('[data-slot="database-view-calendar-mark"]'),
      ];

      await step("Vorgemerkt trägt die Band, gebucht den Stand", async () => {
        await expect(marks("2026-12-04")[0]!.querySelector("img")).not.toBeNull();
        await expect(marks("2026-12-07")[0]!.querySelector("svg")).not.toBeNull();
        // Booked: the state's own ring, which is no page's.
        await expect(marks("2026-12-23")).toEqual([]);
        await expect(run("2026-12-23").querySelector(".mark, [data-slot*=mark]")).not.toBeNull();
      });

      await step("Jedes Zeichen bleibt in 12 mal 12 Pixeln und in seinem Tag", async () => {
        for (const cell of view.querySelectorAll<HTMLElement>("[data-calendar-day]")) {
          const box = cell.getBoundingClientRect();
          for (const mark of cell.querySelectorAll(
            '[data-slot$="calendar-marks"] [data-slot="database-view-calendar-mark"], [data-slot$="calendar-marks"] :is(img, svg)',
          )) {
            const { left, right, width, height } = mark.getBoundingClientRect();
            await expect(Math.max(width, height)).toBeLessThanOrEqual(12);
            await expect(left).toBeGreaterThanOrEqual(box.left);
            await expect(right).toBeLessThanOrEqual(box.right);
          }
        }
      });

      await step(
        "Ein voller Tag zeigt zwei und die Zahl der übrigen, zuerst den geplatzten",
        async () => {
          await expect(run("2026-12-16")).toHaveTextContent("+2");
          await expect(marks("2026-12-14")).toHaveLength(3);
          await expect(run("2026-12-19")).toHaveTextContent("+11");
        },
      );

      await step("Vorgelesen wird, wie viele es sind, und in der Liste ihr Titel", async () => {
        await expect(run("2026-12-16")).toHaveAttribute("aria-hidden", "true");
        await expect(day("2026-12-16")).toHaveAccessibleName(
          "Mittwoch, 16. Dezember 2026, 4 Einträge",
        );
        await userEvent.click(day("2026-12-16"));
        await waitFor(() =>
          expect(
            [...view.querySelectorAll('[data-slot$="calendar-picked"] [data-calendar-entry]')].map(
              (entry) => entry.querySelector('[data-slot="database-view-title"]')?.textContent,
            ),
          ).toEqual([
            "Die Kesselflicker",
            "Trio Halbdunkel",
            "Schulband der Realschule",
            "Nachtschicht",
          ]),
        );
      });

      await step("In der Liste beginnen alle Zeiten auf einer Linie", async () => {
        // Two wear their band, two the state's ring, which is smaller.
        const entries = view.querySelectorAll(
          '[data-slot$="calendar-picked"] [data-calendar-entry]',
        );
        const starts = [...entries].map((entry) => {
          const time = [...entry.querySelectorAll("span")].find((part) =>
            /^\d\d:\d\d$/.test(part.textContent),
          );
          return Math.round(time!.getBoundingClientRect().left);
        });
        await expect(starts).toHaveLength(4);
        await expect(new Set(starts).size).toBe(1);
      });

      await step("Was die Seite zeichnet, nimmt weder Druck noch Fokus", async () => {
        const own = view.querySelectorAll('[data-slot="database-view-calendar-mark"]');
        await expect(own.length).toBeGreaterThan(0);
        for (const mark of own) await expect(mark).toHaveAttribute("inert");
      });
    }
  },
};

/** Which marks warn decides what stands under a day's number, and nothing else. */
export const WarnsRead: Story = {
  render: () => (
    <>
      <div style={{ width: 358 }}>
        <FullStudio label="Mit Warnung" />
      </div>
      <div style={{ width: 288 }}>
        <FullStudio label="Mit Warnung, schmal" />
      </div>
      <div style={{ width: 358 }}>
        <FullStudio warns={false} label="Ohne" />
      </div>
    </>
  ),
  play: async ({ canvasElement, step }) => {
    const views = [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="database-view"]')];
    await waitFor(() =>
      expect(canvasElement.querySelectorAll("[data-narrow]")).toHaveLength(views.length),
    );
    const [wide, small, plain] = views as [HTMLElement, HTMLElement, HTMLElement];
    const day = (view: HTMLElement, iso: string) =>
      view.querySelector<HTMLElement>(`[data-calendar-day="${iso}"]`)!;
    const parts = (view: HTMLElement, iso: string) => [
      ...day(view, iso).querySelector<HTMLElement>('[data-slot$="calendar-marks"]')!.children,
    ];
    /** A day's marks as they stand: the page's by name, a state's by its phase, a band's. */
    const marks = (view: HTMLElement, iso: string) =>
      parts(view, iso)
        .map((part) => {
          if (/^\+\d+$/.test(part.textContent)) return part.textContent;
          const own = part.querySelector<HTMLElement>("[data-mark]")?.dataset.mark;
          const phase = part.querySelector<HTMLElement>("[data-phase]")?.dataset.phase;
          return own ?? (phase === "done" ? "geplatzt" : phase === "doing" ? "gebucht" : "Band");
        })
        .join(" ");
    const read = (view: HTMLElement) =>
      Object.keys(FULL_DAYS).map((iso) => `${Number(iso.slice(-2))}: ${marks(view, iso)}`);

    await step("Ein voller Tag behält eine Warnung im Blick, an ihrem Platz", async () => {
      for (const view of [wide, small]) {
        await expect(read(view)).toEqual([
          "7: Band warnt +2",
          "8: warnt gebucht +3",
          "9: geplatzt warnt +3",
          "10: warnt geplatzt +4",
          "11: offen warnt +3",
          "12: Band gebucht warnt",
          "13: warnt",
          "14: warnt +11",
          "15: warnt +11",
          "16: offen +11",
          "17: Band warnt +9",
          "18: Band warnt +4",
          "19: Band gebucht +3",
        ]);
      }
    });

    await step("Ohne die Angabe wählt der Kalender nach dem Stand", async () => {
      await expect(read(plain)).toEqual([
        "7: Band Band +2",
        "8: warnt gebucht +3",
        "9: Band geplatzt +3",
        "10: Band geplatzt +4",
        "11: Band offen +3",
        "12: Band gebucht warnt",
        "13: warnt",
        "14: Band +11",
        "15: geplatzt +11",
        "16: offen +11",
        "17: Band Band +9",
        "18: Band Band +4",
        "19: Band gebucht +3",
      ]);
    });

    await step("Zeichen und Zahl bleiben in ihrem Tag", async () => {
      for (const view of [wide, small]) {
        for (const iso of Object.keys(FULL_DAYS)) {
          const box = day(view, iso).getBoundingClientRect();
          for (const part of parts(view, iso)) {
            const { left, right } = part.getBoundingClientRect();
            await expect(left).toBeGreaterThanOrEqual(box.left);
            await expect(right).toBeLessThanOrEqual(box.right);
          }
        }
      }
    });

    await step("Vorgelesen wird dasselbe, und die Liste bleibt, wie sie war", async () => {
      const heard = (view: HTMLElement) =>
        [...view.querySelectorAll<HTMLElement>("[data-calendar-day]")].map((cell) => [
          cell.getAttribute("aria-label"),
          cell.querySelector('[data-slot$="calendar-marks"]')?.getAttribute("aria-hidden"),
        ]);
      const list = (view: HTMLElement) =>
        [
          ...view.querySelectorAll<HTMLElement>(
            '[data-slot$="calendar-picked"] [data-calendar-entry]',
          ),
        ].map((entry) => entry.textContent);
      await expect(heard(wide)).toEqual(heard(plain));
      await expect(day(wide, "2026-12-10")).toHaveAccessibleName(
        "Donnerstag, 10. Dezember 2026, 6 Einträge",
      );
      await expect(list(wide)).toEqual(list(plain));
      await expect(list(wide)).toHaveLength(6);
      for (const view of [wide, plain]) await userEvent.click(day(view, "2026-12-15"));
      await waitFor(() => expect(list(wide)).toHaveLength(12));
      await expect(list(wide)).toEqual(list(plain));
      await expect(list(wide)[9]).toContain("Nicht bestätigt: ");
    });
  },
};
