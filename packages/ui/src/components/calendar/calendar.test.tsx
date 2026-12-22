import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { toIsoDate } from "@/internal/iso-date";
import { LocaleProvider } from "@/locale/locale";

import { Calendar } from "./calendar";
import { withinMonth } from "./calendar-selection";
import { MonthCalendar } from "./month-calendar";

/**
 * A page that is rendered ahead of time has no "now": Next refuses to prerender a component that
 * reads the clock while rendering. So on a server the calendar must get by without it.
 */
describe("a calendar rendered on a server", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** A clock that cannot be read: `new Date()` and `Date.now()` throw, a given date still works. */
  function withoutAClock() {
    const RealDate = Date;
    class NoClock extends RealDate {
      constructor(...given: unknown[]) {
        if (given.length === 0) throw new Error("the clock was read while rendering");
        super(...(given as ConstructorParameters<typeof Date>));
      }
      static override now(): number {
        throw new Error("the clock was read while rendering");
      }
    }
    vi.stubGlobal("Date", NoClock);
  }

  it("shows the month of what is chosen without asking what day it is", () => {
    withoutAClock();
    const html = renderToString(<Calendar defaultValue="2026-11-19" />);
    expect(html).toContain("November 2026");
    expect(html).not.toContain("invisible");
  });

  it("shows the month of a range's first day", () => {
    withoutAClock();
    const html = renderToString(
      <Calendar mode="range" defaultValue={{ from: "2027-04-05", to: "2027-04-16" }} />,
    );
    expect(html).toContain("April 2027");
    expect(html).not.toContain("invisible");
  });

  it("keeps its place and stays blank when nothing says which month", () => {
    withoutAClock();
    const html = renderToString(<Calendar />);
    expect(html).toContain("invisible");
  });

  it("opens on today's month when it is told the day", () => {
    withoutAClock();
    const html = renderToString(<Calendar today="2026-11-14" />);
    expect(html).toContain("November 2026");
    expect(html).not.toContain("invisible");
  });

  it("shows a year of months on the year of what is chosen, without asking what day it is", () => {
    withoutAClock();
    const html = renderToString(
      <MonthCalendar value={{ from: "2027-03-01", to: "2027-05-31" }} onValueChange={() => {}} />,
    );
    expect(html).toContain(">2027<");
    expect(html).toContain("Apr. 2027, ausgewählt");
    expect(html).not.toContain("invisible");
  });

  it("keeps a year of months blank when nothing says which year", () => {
    withoutAClock();
    const html = renderToString(
      <MonthCalendar value={{ from: "", to: "" }} onValueChange={() => {}} />,
    );
    expect(html).toContain("invisible");
  });

  it("leaves out the months wholly outside the limits, not the ones they cut", () => {
    withoutAClock();
    const html = renderToString(
      <MonthCalendar
        value={{ from: "", to: "" }}
        onValueChange={() => {}}
        today="2026-11-14"
        min="2026-03-15"
        max="2026-11-14"
      />,
    );
    const disabled = [...html.matchAll(/aria-label="([^"]+)"[^>]*disabled=""/g)].map(
      (match) => match[1],
    );
    expect(disabled).toEqual(["Jan. 2026", "Feb. 2026", "Dez. 2026"]);
  });
});

/** The names of the month grids, in the order they stand. */
const grids = (html: string) =>
  [...html.matchAll(/<table[^>]*aria-label="([^"]+)"/g)].map((match) => match[1] ?? "");
/** What the cells of the days say, for assistive tech. */
const cells = (html: string) =>
  [...html.matchAll(/<td[^>]*aria-label="([^"]+)"/g)].map((match) => match[1] ?? "");

describe("a calendar that only shows (readOnly)", () => {
  const range = { from: "2026-11-16", to: "2026-11-27" };
  const html = renderToString(<Calendar mode="range" readOnly value={range} today="2026-11-14" />);

  it("draws its days as text: nothing in the grid takes a press or the focus", () => {
    expect(html).not.toMatch(/<button[^>]*data-slot="calendar-day"/);
    expect(html).not.toMatch(/<td[^>]*tabindex/);
    expect([...html.matchAll(/<span[^>]*data-slot="calendar-day"/g)]).toHaveLength(42);
    expect(html).not.toContain("hover:bg-hover active:scale");
  });

  it("keeps the month keys", () => {
    expect(html).toContain('aria-label="Zum vorherigen Monat"');
    expect(html).toContain('aria-label="Zum nächsten Monat"');
  });

  it("says that it is a preview, and which days lie in the range", () => {
    expect(grids(html)).toEqual(["November 2026, Vorschau"]);
    expect(html).toMatch(/<table[^>]*aria-readonly="true"/);
    const said = cells(html);
    expect(said).toContain("Heute, Samstag, 14. November 2026");
    expect(said).toContain("Sonntag, 15. November 2026");
    expect(said).toContain("Montag, 16. November 2026, im Zeitraum");
    expect(said).toContain("Freitag, 27. November 2026, im Zeitraum");
    expect(said).toContain("Samstag, 28. November 2026");
    expect(said.filter((name) => name.endsWith("im Zeitraum"))).toHaveLength(12);
  });

  it("draws the range as one shape", () => {
    expect([...html.matchAll(/data-slot="calendar-selection"/g)]).toHaveLength(1);
    expect(html).not.toMatch(/data-slot="calendar-selection"[^>]*data-empty/);
  });

  it("opens on the month the range starts in, also when it runs through today", () => {
    const window = { from: "2026-08-17", to: "2026-11-14" };
    const shown = renderToString(
      <Calendar mode="range" readOnly value={window} today="2026-11-14" />,
    );
    expect(grids(shown)).toEqual(["August 2026, Vorschau"]);
    // To choose from, the same range opens on today's month.
    const picked = renderToString(<Calendar mode="range" value={window} today="2026-11-14" />);
    expect(grids(picked)).toEqual(["November 2026"]);
  });

  it("shows one day as well", () => {
    const day = renderToString(<Calendar readOnly value="2026-11-19" today="2026-11-14" />);
    expect(cells(day).filter((name) => name.endsWith("im Zeitraum"))).toEqual([
      "Donnerstag, 19. November 2026, im Zeitraum",
    ]);
  });

  it("says it in English", () => {
    const english = renderToString(
      <LocaleProvider locale="en">
        <Calendar mode="range" readOnly value={range} today="2026-11-14" />
      </LocaleProvider>,
    );
    expect(grids(english)).toEqual(["November 2026, preview"]);
    expect(cells(english)).toContain("Monday, November 16, 2026, in the range");
    expect(cells(english)).toContain("Today, Saturday, November 14, 2026");
  });

  it("leaves a calendar to choose from as it was", () => {
    const picked = renderToString(<Calendar mode="range" value={range} today="2026-11-14" />);
    expect(grids(picked)).toEqual(["November 2026"]);
    expect(picked).not.toContain("aria-readonly");
    expect([...picked.matchAll(/<button[^>]*data-slot="calendar-day"/g)]).toHaveLength(42);
    expect(picked).toContain('class="p-0 text-center"');
    expect(picked).toContain("hover:bg-hover");
  });
});

describe("a calendar of two months", () => {
  // 17 August to 14 November: the last two weeks of August, and all of September.
  const window = { from: "2026-08-17", to: "2026-11-14" };
  const html = renderToString(
    <Calendar mode="range" readOnly months={2} value={window} today="2026-11-14" />,
  );

  it("stands on the month the range starts in and the one after", () => {
    expect(grids(html)).toEqual(["August 2026, Vorschau", "September 2026, Vorschau"]);
  });

  it("shows each month's own days only, so no day of the range is drawn twice", () => {
    const said = cells(html);
    expect(said).toHaveLength(31 + 30);
    expect(new Set(said).size).toBe(said.length);
    expect(said.filter((name) => name.endsWith("im Zeitraum"))).toHaveLength(15 + 30);
    // An empty cell keeps a day's size, so a week of none of the month's days keeps its row.
    expect(html).toMatch(
      /<td[^>]*data-hidden="true"[^>]*class="size-\(--calendar-cell\) p-0 text-center/,
    );
  });

  it("draws one shape per month", () => {
    expect([...html.matchAll(/data-slot="calendar-selection"/g)]).toHaveLength(2);
  });

  it("is two months to choose from as well", () => {
    const picked = renderToString(
      <Calendar mode="range" months={2} defaultValue={window} today="2026-09-10" />,
    );
    expect(grids(picked)).toEqual(["September 2026", "Oktober 2026"]);
    expect([...picked.matchAll(/<button[^>]*data-slot="calendar-day"/g)]).toHaveLength(30 + 31);
  });
});

describe("the part of a range in a month", () => {
  const day = (iso: string) => {
    const [year = 0, month = 1, date = 1] = iso.split("-").map(Number);
    return new Date(year, month - 1, date);
  };
  const part = (from: string, to: string, month: string) => {
    const within = withinMonth({ from: day(from), to: day(to) }, day(month));
    return within && [toIsoDate(within.from), toIsoDate(within.to)];
  };

  it("cuts a range at the month's first and last day", () => {
    expect(part("2026-08-17", "2026-11-14", "2026-09-01")).toEqual(["2026-09-01", "2026-09-30"]);
    expect(part("2026-08-17", "2026-11-14", "2026-08-01")).toEqual(["2026-08-17", "2026-08-31"]);
    expect(part("2026-08-17", "2026-11-14", "2026-11-01")).toEqual(["2026-11-01", "2026-11-14"]);
  });

  it("keeps a range inside the month, and a leap day", () => {
    expect(part("2026-11-16", "2026-11-27", "2026-11-01")).toEqual(["2026-11-16", "2026-11-27"]);
    expect(part("2028-02-20", "2028-03-05", "2028-02-01")).toEqual(["2028-02-20", "2028-02-29"]);
  });

  it("is nothing where the range does not reach the month", () => {
    expect(part("2026-08-17", "2026-08-31", "2026-09-01")).toBeUndefined();
    expect(part("2026-10-01", "2026-10-01", "2026-09-01")).toBeUndefined();
  });
});

describe("a calendar while the reader's zone changes under an open page", () => {
  const machine = process.env.TZ;
  afterEach(() => {
    if (machine === undefined) delete process.env.TZ;
    else process.env.TZ = machine;
  });

  it("keeps the names of its days and of its month", async () => {
    process.env.TZ = "America/New_York";
    // The names are made as the module is read.
    vi.resetModules();
    const { Calendar: Opened } = await import("./calendar");
    for (const zone of ["America/New_York", "Asia/Tokyo"]) {
      process.env.TZ = zone;
      expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
      const chosen = renderToString(<Opened defaultValue="2026-11-18" />);
      expect(chosen).toContain("Mittwoch, 18. November 2026, ausgewählt");
      const shown = renderToString(
        <Opened readOnly mode="range" value={{ from: "2026-11-18", to: "2026-11-18" }} />,
      );
      expect(shown).toContain("Mittwoch, 18. November 2026, im Zeitraum");
      expect(shown).toContain("November 2026, Vorschau");
    }
  });
});
