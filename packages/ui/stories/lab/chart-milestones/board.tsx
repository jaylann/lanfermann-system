/** A card as an app draws a range at a glance, with one of the concepts over its chart. */

import "./chart-milestones.css";

import { useLayoutEffect, useMemo, useRef, useState } from "react";

import { Card, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { StatChange } from "@/components/stat/stat";
import { StatTab, StatTabsList } from "@/components/stat/stat-tabs";
import { Tabs } from "@/components/tabs/tabs";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";
import { cn } from "@/lib/cn";

import { milestones, visitorDays } from "./data";
import { markedDays, type Plot, spansOf } from "./place";
import { type Reach, REFINED, type RefinedName } from "./refined";

export type BoardProps = {
  concept: RefinedName;
  range?: 28 | 90;
  density?: keyof typeof milestones;
  /** With the figures over the chart, as the hub's card has them. */
  figures?: boolean;
  title?: string;
  /** Holds the pointer on this day, for a still. */
  held?: string;
  /** Holds it on the whole mark. */
  whole?: boolean;
  className?: string;
};

/** Reads where the plot and the points of its line stand. The kit itself will not measure. */
function usePlot(count: number) {
  const box = useRef<HTMLDivElement>(null);
  const [plot, setPlot] = useState<Plot | null>(null);
  useLayoutEffect(() => {
    const root = box.current;
    const element = root?.querySelector<HTMLElement>('[data-slot="time-series-chart-plot"]');
    if (!root || !element) return;
    const read = () => {
      const outer = root.getBoundingClientRect();
      const inner = element.getBoundingClientRect();
      const d = element.querySelector('path[data-series="besucher"][data-shape="line"]');
      // Every curve ends on a point: the last pair of each command.
      const pairs = (d?.getAttribute("d") ?? "")
        .split(/(?=[MLC])/)
        .map((part) => part.match(/-?[\d.]+/g)?.map(Number) ?? [])
        .filter((numbers) => numbers.length >= 2)
        .map((numbers) => numbers.slice(-2) as [number, number]);
      if (pairs.length !== count) return;
      setPlot({
        left: inner.left - outer.left,
        top: inner.top - outer.top,
        width: inner.width,
        height: inner.height,
        points: pairs.map(([x, y]) => ({
          x: (x / 1000) * inner.width,
          y: (y / 1000) * inner.height,
        })),
      });
    };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(element);
    return () => watch.disconnect();
  }, [count]);
  return { box, plot };
}

const DAY = new Intl.DateTimeFormat("de-DE", {
  weekday: "short",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

export function Board({
  concept: name,
  range = 90,
  density = "sparse",
  figures = false,
  title,
  held,
  whole,
  className,
}: BoardProps) {
  const concept = REFINED[name];
  const rows = useMemo(() => visitorDays(range), [range]);
  const days = useMemo(() => rows.map(({ day }) => day), [rows]);
  const { box, plot } = usePlot(rows.length);
  const items = milestones[density];
  const total = rows.reduce((sum, { besucher }) => sum + besucher, 0);
  const { Layer } = concept;
  const [flag, setFlag] = useState<Reach>(null);
  const [pointer, setPointer] = useState<Reach>(null);
  const [kept, setKept] = useState<Reach>(null);
  const hold = (next: Reach) =>
    setKept((was) => (was?.index === next?.index && was?.whole === next?.whole ? null : next));
  const reach =
    kept ?? flag ?? pointer ?? (held ? { index: days.indexOf(held), whole: whole ?? false } : null);
  const now = reach ? rows[reach.index] : undefined;
  const figure = now?.besucher ?? total;
  const before = (times: number) =>
    now ? <span className="tabular-nums">Davor {Math.round(now.davor * times)}</span> : null;
  return (
    <Card className={className}>
      <CardContent className="@container flex flex-col gap-5">
        {figures && (
          <Tabs defaultValue="besucher">
            <StatTabsList layout="container" aria-label="Kennzahlen">
              <StatTab
                value="besucher"
                label="Besucher"
                change={
                  before(1) ?? (
                    <StatChange render={<span />} trend="up" tone="positive">
                      +18 %
                    </StatChange>
                  )
                }
              >
                <RollingNumber value={figure} />
              </StatTab>
              <StatTab
                value="aufrufe"
                label="Aufrufe"
                change={
                  before(2.7) ?? (
                    <StatChange render={<span />} trend="up" tone="positive">
                      +11 %
                    </StatChange>
                  )
                }
              >
                <RollingNumber value={Math.round(figure * 2.7)} />
              </StatTab>
              <StatTab
                value="dauer"
                label="Verweildauer"
                change={
                  (now ? <span>&nbsp;</span> : null) ?? (
                    <StatChange render={<span />} trend="down" tone="negative">
                      −4 %
                    </StatChange>
                  )
                }
              >
                1:35
              </StatTab>
            </StatTabsList>
          </Tabs>
        )}
        <div className="flex flex-col gap-3">
          <Heading level={2} size="label">
            {now ? DAY.format(new Date(`${now.day}T00:00:00Z`)) : (title ?? "Besucher pro Tag")}
          </Heading>
          <div ref={box} className="relative" style={{ paddingTop: concept.above }}>
            <TimeSeriesChart
              data={rows}
              x="day"
              series={[
                { key: "besucher", label: "Besucher" },
                { key: "davor", label: "Davor", kind: "comparison" },
              ]}
              label="Besucher pro Tag"
              variant="area"
              tone="accent"
              interval="day"
              readout={false}
              timeZone="Europe/Berlin"
              height={200}
              onPointClick={(point) => hold({ index: point.index, whole: false })}
              onActiveChange={(active) =>
                setPointer(active ? { index: active.index, whole: false } : null)
              }
              className={cn(
                "[&_[data-slot=chart-legend]]:hidden",
                concept.below > 0 && "[&_.chart-ticks]:mt-(--below)",
              )}
              style={{ "--below": `${concept.below}px` } as React.CSSProperties}
            />
            {plot && (
              <div
                className="pointer-events-none absolute"
                style={{ left: plot.left, top: plot.top, width: plot.width, height: plot.height }}
              >
                <Layer
                  plot={plot}
                  days={markedDays(items, days, plot)}
                  spans={spansOf(items, days, plot)}
                  reach={reach}
                  onReach={setFlag}
                  onHold={hold}
                />
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
