import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Shortfall } from "@/components/shortfall/shortfall";
import { LocaleProvider } from "@/locale/locale";

import { TimeSeriesChart, type TimeSeriesChartProps } from "./time-series-chart";

type Day = {
  tag: string;
  besuche: number | null;
  ueblich: number | null;
  mehr?: boolean;
  weiter?: number;
};

/** Too early to say, as usual, twice more, nobody counted, once less. */
const days: Day[] = [
  { tag: "2026-11-10", besuche: 90, ueblich: null },
  { tag: "2026-11-11", besuche: 131, ueblich: 127.6 },
  { tag: "2026-11-12", besuche: 520, ueblich: 127.6, mehr: true },
  { tag: "2026-11-13", besuche: 300, ueblich: 134.3, mehr: true },
  { tag: "2026-11-14", besuche: null, ueblich: 171.8 },
  { tag: "2026-11-15", besuche: 60, ueblich: 188.5, mehr: true },
];

const series = [{ key: "besuche", label: "Besuche", usual: "ueblich", unusual: "mehr" }] as const;
const chart = (props: Partial<TimeSeriesChartProps<Day>> = {}) => (
  <TimeSeriesChart
    label="Besuche pro Tag"
    data={days}
    x="tag"
    series={series}
    format={{ maximumFractionDigits: 0 }}
    {...props}
  />
);
const draw = (node: ReactNode) => renderToStaticMarkup(node).replaceAll("\u00a0", " ");
const html = (props?: Partial<TimeSeriesChartProps<Day>>) => draw(chart(props));
const shapes = (markup: string) =>
  [...markup.matchAll(/data-shape="([^"]*)"/g)].map(([, shape]) => shape);
const key = (markup: string) =>
  /data-slot="time-series-chart-usual-key"[^>]*>(?:<span[^>]*><\/span>)?([^<]*)/.exec(markup)?.[1];
/** The hidden table, a row an array of its cells. */
const table = (markup: string) =>
  [...markup.matchAll(/<tr>(.*?)<\/tr>/g)].map(([, row]) =>
    [...row!.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(([, cell]) =>
      cell!.replace(/<[^>]+>/g, ""),
    ),
  );

describe("a TimeSeriesChart by itself, held against its usual level", () => {
  it("draws its line as a chart of a group does: a piece for each run beyond it", () => {
    const drawn = shapes(html());
    expect(drawn).toEqual(expect.arrayContaining(["ground", "base", "quiet", "area-0", "area-1"]));
    expect(drawn).not.toContain("line");
  });

  it("says over the plot what the grey is, and since when anybody knows it", () => {
    expect(key(html())).toBe("üblich, ab 11. Nov.");
    expect(key(html({ data: days.slice(1) }))).toBe("üblich");
    expect(key(html({ data: days.slice(1, 2) }))).toBe("wie sonst");
    // Nobody knows it: the line is no grey one, and has no key.
    expect(key(html({ data: days.slice(0, 1) }))).toBeUndefined();
    expect(key(draw(<LocaleProvider locale="en">{chart()}</LocaleProvider>))).toBe(
      "usual, from Nov 11",
    );
  });

  it("says it of the days it was held against something on, and of no other", () => {
    const [early, , ...rest] = days;
    const uncounted = { tag: "2026-11-11", besuche: null, ueblich: 127.6 };
    // Known on the 11th, and counted from the 12th on.
    expect(key(html({ data: [early!, uncounted, ...rest] }))).toBe("üblich, ab 12. Nov.");
    // Nothing was held against anything: it is no line "as ever", and none in grey either.
    for (const data of [[early!, uncounted], days.map((day) => ({ ...day, besuche: null }))]) {
      const markup = html({ data });
      expect(key(markup)).toBeUndefined();
      expect(markup).not.toContain("usual-key");
      expect(table(markup)[0]).toEqual(["Zeitpunkt", "Besuche"]);
    }
    const quiet = (data: Day[]) => /<path[^>]*data-shape="quiet"[^>]*>/.exec(html({ data }))?.[0];
    expect(quiet(days)).not.toContain("stroke-fg ");
    expect(
      quiet([early!, { ...early!, tag: "2026-11-11" }, { ...uncounted, tag: "2026-11-12" }]),
    ).toContain("stroke-fg ");
  });

  it("says no sum, and draws its markers", () => {
    const markup = html({ markers: [{ at: "2026-11-12", label: "Bericht" }] });
    expect(markup).toContain('data-slot="time-series-chart-flag"');
    // 1,101 is what all of them came to.
    expect(markup).not.toContain("1.101");
  });

  it("works the difference out from the two figures it stands beside", () => {
    expect(table(html())).toEqual([
      ["Zeitpunkt", "Besuche", "üblich", "gegenüber üblich"],
      ["Di., 10. Nov. 2026", "90", "–", "–"],
      ["Mi., 11. Nov. 2026", "131", "128", "–"],
      // 520 less 127.6 is 392.4, and 520 less 128 is 392; 300 less 134.3 is 165.7, and not 166.
      ["Do., 12. Nov. 2026", "520", "128", "+392"],
      ["Fr., 13. Nov. 2026", "300", "134", "+166"],
      ["Sa., 14. Nov. 2026", "–", "–", "–"],
      ["So., 15. Nov. 2026", "60", "189", "−129"],
    ]);
  });

  it("does so where rounding alone would say one more", () => {
    // 520 less 127.5 is 392.5, which is written 393; of 520 and 128 a reader makes 392.
    const half = days.map((day) => (day.besuche === 520 ? { ...day, ueblich: 127.5 } : day));
    expect(table(html({ data: half }))[3]).toEqual(["Do., 12. Nov. 2026", "520", "128", "+392"]);
  });

  it("keeps every figure to itself where they are hidden", () => {
    const markup = html({ masked: true });
    expect(table(markup)[3]!.slice(1)).toEqual(["Ausgeblendet", "Ausgeblendet", "Ausgeblendet"]);
    expect(markup).not.toMatch(/392|520/);
  });

  it("is held against nothing on its way to a target, nor turned over", () => {
    expect(shapes(html({ reversed: true }))).toContain("line");
    const way = html({ passing: { key: "ueblich", label: "nach dem Bericht" } });
    expect(shapes(way)).toContain("line");
    expect(key(way)).toBeUndefined();
    // Without any of it, all is as it was.
    expect(html({ series: [{ key: "besuche", label: "Besuche" }] })).not.toContain("usual");
  });

  it("keeps an even axis for what stands beside it", () => {
    const beside = (node: ReactNode) =>
      draw(
        <Shortfall label="Bis zum Ziel" from={60} to={200} steps={[]} orientation="vertical">
          {node}
        </Shortfall>,
      );
    const spiked = days.map((day, at) => (at === 0 ? { ...day, besuche: 9000 } : day));
    expect(html({ data: spiked })).toContain("time-series-chart-cut");
    expect(beside(chart({ data: spiked }))).not.toContain("time-series-chart-cut");
  });
});

describe("the last day of a course nobody estimates further", () => {
  const plain = [{ key: "besuche", label: "Besuche" }] as const;
  const passing = { key: "ueblich", label: "nach dem Bericht" } as const;
  const lane = (markup: string) =>
    /data-slot="time-series-chart-lane".*?<p[^>]*>(.*?)<\/p>/
      .exec(markup)?.[1]
      ?.replace(/<[^>]+>/g, "")
      .trim();

  it("is named by its date, since it may be weeks ago", () => {
    const course = html({ data: days.slice(0, 4), series: plain, passing });
    expect(lane(course)).toBe("13. November 300");
    expect(course).not.toMatch(/heute|Heute/);
  });

  it("is today's where the chart says so, or where it goes on from there", () => {
    const own = { words: { way: { today: "Heute" } } } as const;
    expect(lane(html({ data: days.slice(0, 4), series: plain, passing, ...own }))).toBe(
      "Heute 300",
    );
    const ahead = { key: "weiter" } as const;
    expect(lane(html({ data: days.slice(0, 4), series: plain, passing, ahead }))).toBe("Heute 300");
  });
});
