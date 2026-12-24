import { Invoice01Icon, Mail01Icon, UserAdd01Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, type ReactNode, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { Avatar, AvatarFallback } from "@/components/avatar/avatar";
import { Button } from "@/components/button/button";
import { Link } from "@/components/link/link";
import { Masked } from "@/components/masked/masked";

import {
  AT,
  counting,
  dayOf,
  entries,
  euro,
  kinds,
  less,
  more,
  type Moved,
  shown,
  unexplained,
} from "./story-data";
import { Timeline, TimelineGroup, TimelineItem } from "./timeline";
import { TimelineResult } from "./timeline-result";
import { TimelineRun } from "./timeline-run";
import { TimelineVerdict } from "./timeline-verdict";

const meta = {
  title: "Components/Timeline",
  component: Timeline,
  parameters: { visual: { viewport: { width: 620, height: 420 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

function Person({ initials }: { initials: string }) {
  return (
    <Avatar size="sm">
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  );
}

/** A record number or an amount: it does not break at its hyphen or before its unit. */
function Whole({ children }: { children: ReactNode }) {
  return <span className="whitespace-nowrap">{children}</span>;
}

/** Two days of a workshop's quotes, every kind of entry among them. */
function Days() {
  return (
    <Timeline className="w-[540px]">
      <TimelineGroup label="Heute" dateTime="2026-11-19">
        <TimelineItem time="14:32" dateTime="2026-11-19T14:32" avatar={<Person initials="AW" />}>
          <strong>Anna Weber</strong> hat das Angebot <Whole>A-2026-0418</Whole> angenommen.
        </TimelineItem>
        <TimelineItem time="11:05" dateTime="2026-11-19T11:05" icon={Mail01Icon}>
          Das Angebot <Whole>A-2026-0421</Whole> wurde an <strong>Bäckerei Kornprobst</strong>{" "}
          versendet.
        </TimelineItem>
        <TimelineItem time="09:12" dateTime="2026-11-19T09:12" avatar={<Person initials="JK" />}>
          <strong>Jonas Klein</strong> hat <strong>Lena Fischer</strong> ins Team eingeladen.
        </TimelineItem>
      </TimelineGroup>
      <TimelineGroup label="Gestern" dateTime="2026-11-18">
        <TimelineItem time="17:48" dateTime="2026-11-18T17:48" tone="danger">
          Die Zahlung für die Rechnung <Whole>R-2026-0112</Whole> ist fehlgeschlagen.
        </TimelineItem>
        <TimelineItem time="12:00" dateTime="2026-11-18T12:00">
          Das Angebot <Whole>A-2026-0397</Whole> ist abgelaufen.
        </TimelineItem>
        <TimelineItem time="08:30" dateTime="2026-11-18T08:30" icon={Invoice01Icon}>
          Die Rechnung <Whole>R-2026-0112</Whole> über <Whole>1.240,00 €</Whole> wurde erstellt.
        </TimelineItem>
      </TimelineGroup>
    </Timeline>
  );
}

/**
 * Each entry is led by what it is: a person's avatar where a person acted, the event's symbol
 * where the system did something worth a symbol, the error mark where something failed, and the
 * plain mark for the rest. The rail runs straight through all of them.
 */
export const Default: Story = { render: () => <Days /> };

const arrivals = [
  {
    who: "Lena Fischer",
    initials: "LF",
    what: "hat das Angebot A-2026-0422 erstellt.",
    time: "15:10",
  },
  {
    who: "Paul Wagner",
    initials: "PW",
    what: "hat die Rechnung R-2026-0113 bezahlt.",
    time: "15:24",
  },
  { who: "Mia Becker", initials: "MB", what: "hat das Team verlassen.", time: "15:41" },
];

/**
 * An entry that joins the list on screen opens its room at the top and fades in from above;
 * what stands below moves down with it. What is there on load does not move.
 */
export const Joining: Story = {
  parameters: {
    // From the top: centred, the whole board would move up as the list grows.
    layout: "padded",
    visual: {
      viewport: { width: 620, height: 380 },
      motion: [{ name: "join", click: '[data-step="join"]' }],
    },
  },
  render: function Render() {
    const [count, setCount] = useState(0);
    return (
      <div className="flex w-[540px] flex-col gap-4">
        <Button
          size="sm"
          variant="secondary"
          data-step="join"
          className="self-start"
          onClick={() => setCount((current) => Math.min(current + 1, arrivals.length))}
        >
          Nächstes Ereignis
        </Button>
        <Timeline>
          {arrivals
            .slice(0, count)
            .reverse()
            .map((entry) => (
              <TimelineItem
                key={entry.who}
                time={entry.time}
                avatar={<Person initials={entry.initials} />}
              >
                <strong>{entry.who}</strong> {entry.what}
              </TimelineItem>
            ))}
          <TimelineItem time="14:32" avatar={<Person initials="AW" />}>
            <strong>Anna Weber</strong> hat das Angebot A-2026-0418 angenommen.
          </TimelineItem>
          <TimelineItem time="11:05" icon={Mail01Icon}>
            Das Angebot A-2026-0421 wurde an <strong>Bäckerei Kornprobst</strong> versendet.
          </TimelineItem>
          <TimelineItem time="09:12" icon={UserAdd01Icon}>
            <strong>Lena Fischer</strong> ist dem Team beigetreten.
          </TimelineItem>
        </Timeline>
      </div>
    );
  },
};

/** On a phone a long sentence wraps beside its mark; the time stays at the end of the first line. */
export const Phone: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 390, height: 520 } } },
  render: () => (
    <div className="w-full [&_[data-slot=timeline]]:w-full">
      <Days />
    </div>
  ),
};

/**
 * Tests the gate in every engine: nothing moves on load, an entry that joins later has a
 * transition, and a list revealed from `hidden` stands still again.
 */
export const Gate: Story = {
  render: function Render() {
    const [count, setCount] = useState(0);
    const [shown, setShown] = useState(true);
    return (
      <div className="flex w-[540px] flex-col gap-4">
        <div className="flex gap-2">
          <Button size="sm" data-step="join" onClick={() => setCount((current) => current + 1)}>
            Ereignis
          </Button>
          <Button size="sm" data-step="toggle" onClick={() => setShown((current) => !current)}>
            Ein- und ausblenden
          </Button>
        </div>
        <div hidden={!shown}>
          <Timeline>
            {Array.from({ length: count }, (_, index) => (
              <TimelineItem key={`new-${index}`} time="15:00">
                Neues Ereignis {count - index}.
              </TimelineItem>
            ))}
            <TimelineItem time="14:32">Das Angebot A-2026-0418 wurde angenommen.</TimelineItem>
          </Timeline>
        </div>
      </div>
    );
  },
  play: async ({ canvasElement, step }) => {
    const list = () => canvasElement.querySelector<HTMLElement>('[data-slot="timeline"]')!;
    const moving = () =>
      list()
        .getAnimations({ subtree: true })
        .filter((animation) => animation instanceof CSSTransition);
    const click = (name: string) =>
      userEvent.click(canvasElement.querySelector<HTMLElement>(`[data-step="${name}"]`)!);

    await step("What is there on load does not move", async () => {
      await expect(moving()).toHaveLength(0);
    });

    await step("An entry that joins later fades in", async () => {
      await new Promise((done) => setTimeout(done, 250));
      await click("join");
      await waitFor(() =>
        expect(moving().some((animation) => animation.transitionProperty === "opacity")).toBe(true),
      );
    });

    await step("A list revealed from hidden stands still", async () => {
      await new Promise((done) => setTimeout(done, 700));
      await click("toggle");
      await click("join");
      await click("toggle");
      await new Promise((done) => requestAnimationFrame(done));
      await expect(moving()).toHaveLength(0);
    });
  },
};

/**
 * `variant="dated"`: the days stand in a column of their own, for a list that is read for when
 * something was. People lead their entries here as in the other list.
 */
export const Dated: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 820, height: 260 } } },
  render: () => (
    <Timeline variant="dated">
      <TimelineItem time="19. Nov." dateTime="2026-11-19" avatar={<Person initials="AW" />}>
        <strong>Anna Weber</strong> hat das Angebot <Whole>A-2026-0418</Whole> angenommen.
      </TimelineItem>
      <TimelineItem time="17. Nov." dateTime="2026-11-17" icon={Mail01Icon}>
        Das Angebot <Whole>A-2026-0421</Whole> wurde an <strong>Bäckerei Kornprobst</strong>{" "}
        versendet.
      </TimelineItem>
      <TimelineItem time="12. Nov." dateTime="2026-11-12" tone="danger">
        Die Zahlung für die Rechnung <Whole>R-2026-0112</Whole> ist fehlgeschlagen.
      </TimelineItem>
      <TimelineItem time="24. Sept." dateTime="2026-09-24">
        Das Angebot <Whole>A-2026-0397</Whole> ist abgelaufen.
      </TimelineItem>
      <TimelineItem time="3. Aug." dateTime="2026-08-03" avatar={<Person initials="JK" />}>
        <strong>Jonas Klein</strong> hat <strong>Lena Fischer</strong> ins Team eingeladen.
      </TimelineItem>
    </Timeline>
  ),
};

/**
 * What a `TimelineResult` can say: more and less than usual, a rise nobody has an explanation for, a
 * figure that is still growing, a figure alone, days without anything to hold them against, as much
 * as usual to the euro.
 */
export const Results: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 820, height: 760 } } },
  render: () => (
    <Timeline variant="dated">
      <TimelineItem
        time="15. Dez."
        icon={kinds.campaign.icon}
        result={<TimelineResult {...shown(counting)} />}
      >
        Weihnachtsbäume im Topf
      </TimelineItem>
      <TimelineItem
        time="29. Nov."
        icon={kinds.press.icon}
        result={<TimelineResult {...shown(more)} />}
      >
        Gartensendung stellt unseren Adventskalender mit Samen vor
      </TimelineItem>
      <TimelineItem
        time="24. Sept."
        result={<TimelineResult {...shown(unexplained)} at={undefined} />}
      />
      <TimelineItem
        time="1. Aug."
        icon={kinds.outage.icon}
        result={<TimelineResult {...shown(less)} />}
      >
        Kartenzahlung gestört, fünf Tage nur auf Rechnung
      </TimelineItem>
      <TimelineItem
        time="8. Juli"
        icon={kinds.price.icon}
        result={<TimelineResult value={312} format={euro} note="in 4 Tagen, üblich 660 €" />}
      >
        Saatgut im Bündel
      </TimelineItem>
      <TimelineItem
        time="2. Juli"
        icon={kinds.campaign.icon}
        result={
          <TimelineResult
            data={more.data}
            value={null}
            note="5.882 € in 9 Tagen, kein Vergleich"
            at={AT}
          />
        }
      >
        Der Shop geht online
      </TimelineItem>
      <TimelineItem
        time="1. Juli"
        icon={kinds.mail.icon}
        result={
          <TimelineResult
            data={less.data.map((value) => (value === null ? null : less.usual))}
            usual={less.usual}
            value={0.2}
            format={euro}
            note="in 5 Tagen, üblich 745 €"
            at={AT}
          />
        }
      >
        Newsletter: Der Shop geht online
      </TimelineItem>
    </Timeline>
  ),
};

/** Hidden, an amount gives way to glyphs. Its sign and its curve stay: they say nothing of its size. */
export const Hidden: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 820, height: 140 } } },
  render: () => (
    <Timeline variant="dated">
      <TimelineItem
        time="29. Nov."
        icon={kinds.press.icon}
        result={
          <TimelineResult
            {...shown(more)}
            masked
            note={
              <>
                in 9 Tagen, üblich <Masked masked unit={"\u00a0€"} />
              </>
            }
          />
        }
      >
        Gartensendung stellt unseren Adventskalender mit Samen vor
      </TimelineItem>
    </Timeline>
  ),
};

/** What a `TimelineVerdict` can say, after the name in either list. */
export const Verdicts: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 820, height: 420 } } },
  render: () => {
    const items = [
      { title: "Gutscheine zum Ausdrucken", verdict: { state: "measuring", day: 0, of: 14 } },
      { title: "48 Pflanzenporträts", verdict: { state: "measuring", day: 3, of: 14 } },
      { title: "Versand ab 60 € frei", verdict: { state: "shared", with: "Gartensendung" } },
      { title: "Neue Fotos für alle Gehölze", verdict: { state: "chance" } },
      { title: "Ratgeber: Laub, Kompost, Mulch", verdict: { state: "unknown" } },
    ] as const;
    const list = items.map(({ title, verdict }, index) => (
      <TimelineItem
        key={title}
        time={`${20 - index}. Dez.`}
        result={<TimelineVerdict {...verdict} />}
      >
        {title}
      </TimelineItem>
    ));
    return (
      <div className="flex flex-col gap-8">
        <Timeline variant="dated">{list}</Timeline>
        <Timeline>{list}</Timeline>
      </div>
    );
  },
};

const together = ["Gutscheine zum Ausdrucken", "Versand ab 60 € frei", "Neue Startseite"];
const rows = (titles: readonly string[]) =>
  titles.map((title, index) => (
    <div key={title}>
      <Link variant="title" href={`#zusammen-${index}`}>
        {title}
      </Link>
    </div>
  ));

/**
 * Several things on one day are one entry: a name to a line, each a link of its own, and what came
 * of them all after the last one. An entry of one name stands beside each for comparison. Below, what
 * is said under a name: a list, a second paragraph.
 */
export const Several: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 820, height: 640 } } },
  render: () => (
    <Timeline variant="dated">
      <TimelineItem
        time="15. Dez."
        icon={kinds.campaign.icon}
        result={<TimelineVerdict state="measuring" day={8} of={14} />}
      >
        {rows(together)}
      </TimelineItem>
      <TimelineItem
        time="14. Dez."
        icon={kinds.campaign.icon}
        result={<TimelineVerdict state="measuring" day={9} of={14} />}
      >
        <Link variant="title" href="#eins">
          Gutscheine zum Ausdrucken
        </Link>
      </TimelineItem>
      <TimelineItem
        time="29. Nov."
        icon={kinds.press.icon}
        result={<TimelineResult {...shown(more)} />}
      >
        {rows(["Gartensendung stellt unseren Adventskalender mit Samen vor", together[1]!])}
      </TimelineItem>
      <TimelineItem
        time="28. Nov."
        icon={kinds.press.icon}
        result={<TimelineResult {...shown(more)} />}
      >
        <Link variant="title" href="#zwei">
          Gartensendung stellt unseren Adventskalender mit Samen vor
        </Link>
      </TimelineItem>
      <TimelineItem
        time="24. Nov."
        icon={kinds.price.icon}
        result={
          <>
            <TimelineVerdict
              state="shared"
              with={
                <>
                  Jahreskarte jetzt <Masked masked unit={"\u00a0€"} />
                </>
              }
            />
            <ul className="mt-1 list-disc ps-4">
              <li>Einzelkarte wie bisher</li>
              <li>Zehnerkarte entfällt</li>
            </ul>
          </>
        }
      >
        Neue Preise ab Januar
      </TimelineItem>
      <TimelineItem time="21. Nov." icon={kinds.pictures.icon}>
        Neue Fotos für alle Gehölze
        <p className="text-sm text-fg-muted">Aufgenommen im Oktober, auch die Rückseiten.</p>
      </TimelineItem>
    </Timeline>
  ),
};

/** On a phone what came of it stands under the names, and each name is a row of its own to press. */
export const SeveralOnAPhone: Story = {
  ...Several,
  name: "Several, on a phone",
  parameters: { layout: "padded", visual: { viewport: { width: 390, height: 900 } } },
};

/** The same in the list of the last days. */
export const SeveralLately: Story = {
  name: "Several, lately",
  parameters: { visual: { viewport: { width: 620, height: 200 } } },
  render: () => (
    <Timeline className="w-[540px]">
      <TimelineItem time="14:32" icon={Mail01Icon} result={<TimelineVerdict state="chance" />}>
        {rows(together)}
      </TimelineItem>
      <TimelineItem time="11:05" icon={Mail01Icon} result={<TimelineVerdict state="chance" />}>
        Gutscheine zum Ausdrucken
      </TimelineItem>
    </Timeline>
  ),
};

/** Where the words after several names stand, measured against an entry of one. */
export const SeveralMeasured: Story = {
  ...Several,
  name: "Several, measured",
  play: async ({ canvasElement }) => {
    const entries = [...canvasElement.querySelectorAll('[data-slot="timeline-entry"]')];
    const box = (entry: number, selector: string) =>
      [...entries[entry]!.querySelectorAll(selector)].at(-1)!.getBoundingClientRect();
    /** From the last name down to what came of it. */
    const down = (entry: number, selector: string) =>
      Math.round(box(entry, selector).top - box(entry, "a").top);

    await expect(down(0, '[data-slot="timeline-verdict"]')).toBe(
      down(1, '[data-slot="timeline-verdict"]'),
    );
    await expect(down(0, '[data-slot="timeline-verdict"]')).toBeLessThan(8);
    await expect(down(2, '[data-slot="timeline-result"]')).toBe(
      down(3, '[data-slot="timeline-result"]'),
    );
    await expect(
      canvasElement.querySelectorAll("p :is(div, p, ul), span :is(div, p, ul)"),
    ).toHaveLength(0);
  },
};

/** For a finger the whole entry opens its one name, and of several each has a row of its own. */
export const SeveralPressed: Story = {
  ...Several,
  name: "Several, for a finger",
  render: () => <div data-pointer="coarse">{Several.render?.({}, {} as never)}</div>,
  play: async ({ canvasElement }) => {
    const entries = [...canvasElement.querySelectorAll('[data-slot="timeline-entry"]')];
    /** The words of the link a press opens, there where the part stands or `off` px under its middle. */
    const pressed = (part: Element, off = 0) => {
      const { left, top, width, height } = part.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2, top + height / 2 + off);
      return hit?.closest("a")?.textContent;
    };
    const names = [...entries[0]!.querySelectorAll("a")];
    for (const [index, name] of names.entries()) {
      await expect(pressed(name)).toBe(name.textContent);
      // Halfway to the next one it is still its own.
      const next = names[index + 1];
      if (!next) continue;
      await expect(pressed(name, 20)).toBe(name.textContent);
      await expect(pressed(next, -20)).toBe(next.textContent);
    }
    const tops = names.map((name) => name.getBoundingClientRect().top);
    await expect(tops.slice(1).map((top, index) => Math.round(top - tops[index]!))).toEqual([
      44, 44,
    ]);

    const one = entries[1]!;
    for (const part of ["time", '[data-slot="timeline-verdict"]', "a"]) {
      await expect(pressed(one.querySelector(part)!)).toBe("Gutscheine zum Ausdrucken");
    }
    const figure = entries[3]!;
    await expect(pressed(figure.querySelector('[data-slot="timeline-result"]')!)).toBe(
      figure.querySelector("a")!.textContent,
    );
  },
};

function Folded(props: Omit<ComponentProps<typeof TimelineRun>, "children">) {
  return (
    <Timeline variant="dated">
      <TimelineItem
        time="29. Nov."
        icon={kinds.press.icon}
        result={<TimelineResult {...shown(more)} />}
      >
        <Link variant="title" href="#gartensendung">
          Gartensendung stellt unseren Adventskalender mit Samen vor
        </Link>
      </TimelineItem>
      <TimelineRun {...props}>
        {entries.slice(5, 8).map(({ key, day, kind, title }) => (
          <TimelineItem
            key={key}
            time={dayOf(day)}
            icon={kinds[kind!].icon}
            iconLabel={kinds[kind!].name}
            result={<TimelineVerdict state="chance" />}
          >
            <Link variant="title" href={`#${kind}`}>
              {title}
            </Link>
          </TimelineItem>
        ))}
      </TimelineRun>
      <TimelineItem time="3. Nov." icon={kinds.price.icon}>
        <Link variant="title" href="#knollen">
          Knollen und Zwiebeln um 20 % gesenkt
        </Link>
      </TimelineItem>
    </Timeline>
  );
}

/** An entry joins a dated list as it does the other one, with all that is under its name. */
export const JoiningDated: Story = {
  name: "Joining, dated",
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 820, height: 380 },
      motion: [{ name: "join", click: '[data-step="join"]' }],
    },
  },
  render: function Render() {
    const [count, setCount] = useState(0);
    const joining = entries.filter(({ result }) => result === more || result === less);
    return (
      <div className="flex flex-col items-start gap-4">
        <Button
          size="sm"
          variant="secondary"
          data-step="join"
          onClick={() => setCount((current) => Math.min(current + 1, joining.length))}
        >
          Nächstes Ergebnis
        </Button>
        <Timeline variant="dated">
          {joining
            .slice(0, count)
            .reverse()
            .map(({ key, title, result }) => (
              <TimelineItem
                key={key}
                time="heute"
                icon={kinds.campaign.icon}
                result={<TimelineResult {...shown(result as Moved)} />}
              >
                {title}
              </TimelineItem>
            ))}
          <TimelineItem
            time="21. Nov."
            icon={kinds.pictures.icon}
            result={<TimelineVerdict state="chance" />}
          >
            Neue Fotos für alle Gehölze
          </TimelineItem>
          <TimelineItem time="17. Nov." icon={kinds.change.icon}>
            Kasse merkt sich die Lieferadresse
          </TimelineItem>
        </Timeline>
      </div>
    );
  },
};

/**
 * Entries that brought nothing of their own are one line, which says how many they are and opens to
 * all of them. The rail stays whole behind it while they come and go.
 */
export const Run: Story = {
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 820, height: 320 },
      target: '[data-slot="timeline-run-trigger"]',
      motion: [{ name: "open", click: '[data-slot="timeline-run-trigger"]' }],
    },
  },
  render: () => <Folded />,
};

/** In a list of the last days, with one that is still open among those folded and none after it. */
export const RunLast: Story = {
  name: "Run at the end, open",
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 620, height: 300 },
      motion: [{ name: "close", click: '[data-slot="timeline-run-trigger"]', frames: 6 }],
    },
  },
  render: () => (
    <Timeline className="max-w-[540px]">
      <TimelineItem time="14:32" avatar={<Person initials="AW" />}>
        <strong>Anna Weber</strong> hat das Angebot <Whole>A-2026-0418</Whole> angenommen.
      </TimelineItem>
      <TimelineRun label="4 weitere von heute" time="8 bis 12 Uhr" defaultOpen>
        <TimelineItem time="11:40" icon={Mail01Icon}>
          Drei Erinnerungen wurden versendet.
        </TimelineItem>
        <TimelineItem time="10:15" incomplete>
          Die Zahlung für die Rechnung <Whole>R-2026-0112</Whole> wird geprüft.
        </TimelineItem>
        <TimelineItem time="09:12" avatar={<Person initials="JK" />}>
          <strong>Jonas Klein</strong> hat sich angemeldet.
        </TimelineItem>
        <TimelineItem time="08:03" icon={Invoice01Icon}>
          Die Rechnung <Whole>R-2026-0113</Whole> wurde erstellt.
        </TimelineItem>
      </TimelineRun>
    </Timeline>
  ),
};

const onOpenChange = fn();

/** The pointer and the keys on a run, what is found in it while it is closed, and a run of one. */
export const Keyboard: Story = {
  parameters: { layout: "padded" },
  render: () => (
    <div className="flex flex-col gap-8">
      <Folded onOpenChange={onOpenChange} />
      <Timeline aria-label="Eine allein">
        <TimelineRun>
          <TimelineItem>Das Angebot A-2026-0418 wurde angenommen.</TimelineItem>
        </TimelineRun>
        <TimelineRun>{[]}</TimelineRun>
      </Timeline>
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: "3 weitere ohne eigenes Ergebnis" });
    const panel = () =>
      canvasElement.querySelector<HTMLElement>('[data-slot="timeline-run-panel"]')!;
    const folded = () => canvas.queryByRole("link", { name: "Kasse merkt sich die Lieferadresse" });
    onOpenChange.mockClear();

    await step("Closed, what it holds is in the page for the browser's search only", async () => {
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(panel()).toHaveTextContent("Kasse merkt sich die Lieferadresse");
      await expect(panel()).toHaveAttribute("hidden");
      await expect(panel().getBoundingClientRect().height).toBe(0);
    });

    await step("Tab reaches the line after the name above it, and Enter opens it", async () => {
      await userEvent.tab();
      await userEvent.tab();
      await expect(trigger).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await expect(onOpenChange).toHaveBeenLastCalledWith(true);
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await waitFor(() => expect(folded()).toBeVisible());
    });

    await step("The next Tab is the first of its entries", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("link", { name: "Neue Fotos für alle Gehölze" })).toHaveFocus();
    });

    await step("It is as high as what it holds", async () => {
      await waitFor(() =>
        expect(Math.round(panel().getBoundingClientRect().height)).toBe(
          Math.round(panel().firstElementChild!.getBoundingClientRect().height),
        ),
      );
    });

    await step("A press closes it, and the focus no longer goes to its entries", async () => {
      const link = canvas.getByRole("link", { name: "Neue Fotos für alle Gehölze" });
      await userEvent.click(trigger);
      await expect(onOpenChange).toHaveBeenLastCalledWith(false);
      await waitFor(() => expect(panel()).toHaveAttribute("hidden"));
      // The browser's own answer: `userEvent.tab()` does not know what is only there to be found.
      link.focus();
      await expect(link).not.toHaveFocus();
    });

    await step("A run of one is that entry, and one of none is nothing", async () => {
      const list = canvas.getByRole("list", { name: "Eine allein" });
      await expect(within(list).getAllByRole("listitem")).toHaveLength(1);
      await expect(within(list).queryByRole("button")).toBeNull();
    });
  },
};
