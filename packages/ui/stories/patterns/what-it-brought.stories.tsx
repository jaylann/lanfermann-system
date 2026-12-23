import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";

import { Card, CardBar, CardContent, CardFooter } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { Link } from "@/components/link/link";
import {
  alone,
  AT,
  calm,
  dayOf,
  entries,
  type Entry,
  euro,
  hardest,
  kinds,
  monthsOf,
  noteOf,
  partsOf,
  WINDOW,
} from "@/components/timeline/story-data";
import { Timeline, TimelineGroup, TimelineItem } from "@/components/timeline/timeline";
import { TimelineResult } from "@/components/timeline/timeline-result";
import { TimelineRun } from "@/components/timeline/timeline-run";
import { TimelineVerdict } from "@/components/timeline/timeline-verdict";
import type { UsualColors } from "@/internal/chart/usual";
import { cn } from "@/lib/cn";

const meta = {
  title: "Patterns/What it brought",
  parameters: { layout: "padded", visual: { viewport: { width: 1120, height: 1080 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** What came of an entry: its figure with the days around it, or the words why there is none. */
function Brought({ entry, colors }: { entry: Entry; colors?: UsualColors }) {
  const { result, title } = entry;
  if (result.state === "moved") {
    return (
      <TimelineResult
        value={result.value}
        format={euro}
        note={noteOf(result)}
        data={result.data}
        usual={result.usual}
        stretch={result.stretch}
        at={title === null ? undefined : AT}
        incomplete={result.counting}
        ahead={WINDOW - result.data.length}
        colors={colors}
      />
    );
  }
  if (result.state === "shared") return <TimelineVerdict state="shared" with={result.with} />;
  if (result.state === "measuring") {
    return <TimelineVerdict state="measuring" day={result.day} of={result.of} />;
  }
  return <TimelineVerdict state={result.state} />;
}

function Done({ entry, colors }: { entry: Entry; colors?: UsualColors }) {
  const { kind, title, day, result } = entry;
  return (
    <TimelineItem
      time={dayOf(day)}
      dateTime={day}
      icon={kind === null ? undefined : kinds[kind].icon}
      iconLabel={kind === null ? undefined : kinds[kind].name}
      result={<Brought entry={entry} colors={colors} />}
      incomplete={result.state === "shared" && result.open}
    >
      {title !== null && (
        <Link href="#" variant="title">
          {title}
        </Link>
      )}
    </TimelineItem>
  );
}

/** Between two entries that stand by themselves the others are one line, which opens. */
function parts(all: readonly Entry[], colors?: UsualColors, open?: string) {
  return partsOf(all).map((part, index, { length }) => {
    if (!Array.isArray(part)) return <Done key={part.key} entry={part} colors={colors} />;
    return (
      <TimelineRun
        key={part[0]!.key}
        // Elsewhere the days around it say when.
        time={index === length - 1 ? monthsOf(part) : undefined}
        defaultOpen={part.some(({ key }) => key === open)}
      >
        {part.map((entry) => (
          <Done key={entry.key} entry={entry} />
        ))}
      </TimelineRun>
    );
  });
}

function Sheet({
  note = "Jede Kurve zeigt den Verlauf über 21 Tage, der Ring darauf den Tag, an dem es geschah. Ab dem Doppelten sind Kurven verkleinert: Wie viel es war, sagt der Betrag.",
  when = "2026",
  className,
  children,
}: {
  note?: string | null;
  when?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className="w-full">
      <CardBar>
        <Heading level={3} size="label">
          Was mehr oder weniger Umsatz brachte
        </Heading>
        <span className="ms-auto text-sm text-fg-muted">{when}</span>
      </CardBar>
      {/* On the edge of the title over it. */}
      <CardContent className={cn("px-5 py-2", className)}>{children}</CardContent>
      {note !== null && <CardFooter className="block px-5 text-pretty">{note}</CardFooter>}
    </Card>
  );
}

/**
 * A year of what a shop did, newest first, and what came of it. Six of fifty have something to show
 * for it, each with the shape it had and how much it was; what is between them is counted and folded.
 */
export const Default: Story = {
  render: () => (
    <Sheet>
      <Timeline variant="dated">{parts(entries)}</Timeline>
    </Sheet>
  ),
};

/** In the other set of colours, for a page that keeps to one hue. */
export const Accent: Story = {
  name: "In Indigo",
  render: () => (
    <Sheet>
      <Timeline variant="dated">{parts(entries, "accent")}</Timeline>
    </Sheet>
  ),
};

/** A run stands open where the page's address opens one of its entries. */
export const RunOpen: Story = {
  parameters: { visual: { viewport: { width: 1120, height: 1330 } } },
  render: () => (
    <Sheet>
      <Timeline variant="dated">{parts(entries, undefined, entries[5]!.key)}</Timeline>
    </Sheet>
  ),
};

/** Names as long as they come, days nobody counted, nothing at all, thirty times the usual. */
export const HardestData: Story = {
  name: "The hardest data",
  parameters: { visual: { viewport: { width: 1120, height: 840 } } },
  render: () => (
    <Sheet>
      <Timeline variant="dated">{parts(hardest)}</Timeline>
    </Sheet>
  ),
};

/** Nothing brought anything: one line says it. One entry alone has no rail. */
export const Quiet: Story = {
  name: "Nothing, and one alone",
  parameters: { visual: { viewport: { width: 1120, height: 420 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      <Sheet note={null} when="Januar bis November 2026">
        <Timeline variant="dated">{parts(calm)}</Timeline>
      </Sheet>
      <Sheet when="November 2026">
        <Timeline variant="dated">{parts(alone)}</Timeline>
      </Sheet>
    </div>
  ),
};

const lastYear = entries
  .slice(2, 16)
  .map((entry) => ({ ...entry, day: `2025${entry.day.slice(4)}` }));

/** Past New Year the entries stand under their year. */
export const TwoYears: Story = {
  parameters: { visual: { viewport: { width: 1120, height: 760 } } },
  render: () => (
    <Sheet when="seit September 2025" className="pt-4">
      <Timeline variant="dated">
        <TimelineGroup label="2026" dateTime="2026">
          {parts(entries.slice(32, 47))}
        </TimelineGroup>
        <TimelineGroup label="2025" dateTime="2025">
          {parts(lastYear)}
        </TimelineGroup>
      </Timeline>
    </Sheet>
  ),
};

/** On a phone the day stands over the name, and why there is no figure under it. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1660 } } },
  render: Default.render,
};

export const PhoneHardest: Story = {
  name: "Phone, the hardest data",
  parameters: { visual: { viewport: { width: 390, height: 1400 } } },
  render: HardestData.render,
};
