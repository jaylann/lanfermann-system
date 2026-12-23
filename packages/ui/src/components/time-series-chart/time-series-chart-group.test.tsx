import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";

import { TimeSeriesChart } from "./time-series-chart";
import { TimeSeriesChartGroup } from "./time-series-chart-group";

const visits = [16, 17, 18, 19, 20].map((date) => ({
  tag: `2026-11-${date}`,
  besuche: date * 1000,
}));
// Another source, which knows two days less.
const speed = visits.slice(2).map(({ tag }, index) => ({ tag, tempo: 1.5 + index }));

const group = (
  <TimeSeriesChartGroup
    label="Website"
    markers={[{ at: "2026-11-18", label: "Neue Startseite online" }]}
  >
    <TimeSeriesChart
      label="Besuche"
      data={visits}
      x="tag"
      series={[{ key: "besuche", label: "Besuche" }]}
    />
    <TimeSeriesChart
      label="Tempo"
      data={speed}
      x="tag"
      series={[{ key: "tempo", label: "Tempo" }]}
    />
  </TimeSeriesChartGroup>
);

const count = (html: string, part: string) => html.split(part).length - 1;

describe("the marks of a TimeSeriesChartGroup in a strip, on a server", () => {
  const marked = (marks?: "names" | "chips", minor?: boolean) =>
    renderToStaticMarkup(
      <TimeSeriesChartGroup
        label="Website"
        marks={marks}
        markers={[{ at: "2026-11-18", label: "Neue Startseite online", minor }]}
      >
        {(group.props as { children: ReactNode }).children}
      </TimeSeriesChartGroup>,
    );

  it("is what it was where nobody asks for one", () => {
    expect(marked()).toBe(renderToStaticMarkup(group));
    expect(marked()).not.toContain("chart-strip");
  });

  it("hides what its marks did where one of its charts hides its figures", () => {
    const listed = (masked?: boolean) =>
      renderToStaticMarkup(
        <TimeSeriesChartGroup
          label="Website"
          marks="names"
          markers={[{ at: "2026-11-18", label: "Neue Startseite online", value: "+320" }]}
        >
          <TimeSeriesChart label="Besuche" data={visits} x="tag" series={[]} masked={masked} />
          <TimeSeriesChart label="Tempo" data={speed} x="tag" series={[]} />
        </TimeSeriesChartGroup>,
      );
    expect(listed()).toContain("+320");
    expect(listed(true)).not.toContain("+320");
    expect(listed(true)).toContain("Neue Startseite online");
  });

  it("keeps the room of the strip and of its list before the charts have joined", () => {
    const html = marked(undefined, false);
    expect(html).toBe(marked("names", false));
    // In the group's own head, and in each chart until the first is known.
    expect(count(html, 'data-slot="chart-strip-room"')).toBe(3);
    expect(count(html, 'data-slot="chart-strip-names"')).toBe(1);
    // The widest plot has a row of names, a narrow one its chips: 40px each.
    expect(html).toMatch(/style="height:40px"/);
    expect(html).not.toContain("data-flagged");
  });
});

describe("a TimeSeriesChartGroup on a server, which knows no chart's days but its own", () => {
  const html = renderToStaticMarkup(group);

  it("is one figure with every chart's name and axis", () => {
    expect(count(html, "<figure")).toBe(3);
    expect(count(html, 'role="presentation"')).toBe(2);
    expect(count(html, "aria-label=")).toBe(2);
    expect(count(html, ">Besuche<")).toBe(1);
    expect(count(html, ">Tempo<")).toBe(1);
    expect(html).toContain("20.000");
  });

  it("draws no line on a range that may not be the group's, and names no day", () => {
    expect(html).not.toContain("<path");
    expect(html).not.toContain("time-series-chart-dot");
    expect(html).toContain('data-slot="time-series-chart-group-day"');
    expect(count(html, "tabindex")).toBe(0);
  });

  it("keeps the room for the flags, the figures and the dates", () => {
    expect(html).toContain("data-flagged");
    expect(html).toContain(">00.000<");
    // Every weekday of the range, stacked: letters differ in width.
    for (const day of ["Mo.,", "Di.,", "Mi.,", "Do.,", "Fr.,"]) expect(html).toContain(`>${day}<`);
  });

  it("keeps no room for flags where its markers have none", () => {
    const until = (end: string) =>
      renderToStaticMarkup(
        <TimeSeriesChartGroup
          label="Website"
          markers={[{ at: "2026-11-17", until: end, label: "Zeitraum", flag: false }]}
        >
          <TimeSeriesChart label="Besuche" data={visits} x="tag" series={[]} />
        </TimeSeriesChartGroup>,
      );
    expect(until("2026-11-19")).not.toContain("data-flagged");
    // One whose end cannot be read is a moment, and has a flag.
    expect(until("bald")).toContain("data-flagged");
  });

  it("gives a rank without data its baseline at the foot, as any chart", () => {
    const noData = (reversed: boolean) =>
      renderToStaticMarkup(
        <TimeSeriesChartGroup label="Website">
          <TimeSeriesChart label="Rang" data={[]} x="tag" series={[]} reversed={reversed} />
        </TimeSeriesChartGroup>,
      );
    expect(noData(true)).toBe(noData(false));
  });

  it("writes no figure while masked, not even in the room it keeps", () => {
    const masked = renderToStaticMarkup(<MaskProvider masked>{group}</MaskProvider>);
    expect(masked).not.toContain("00.000");
    expect(masked).toContain('data-slot="masked-value"');
  });
});

describe("a TimeSeriesChartGroup with stretches on a server", () => {
  const weeks = [2, 9, 16, 23].map((date, index) => ({
    woche: `2026-11-${String(date).padStart(2, "0")}`,
    bestellungen: 100 + index,
    ueblich: 90,
    auffaellig: index === 2,
  }));
  const lanes = (props: Partial<Parameters<typeof TimeSeriesChartGroup>[0]> = {}) =>
    renderToStaticMarkup(
      <TimeSeriesChartGroup
        label="Bestellungen"
        stretches={[
          { from: "2026-11-17", to: "2026-11-19", label: "Bericht im Vereinsheft", href: "#heft" },
          { from: "2026-11-03", to: "2026-11-05" },
          { from: "bald", to: "2026-11-05", label: "Ohne Tag" },
        ]}
        {...props}
      >
        <TimeSeriesChart
          label="Suche"
          data={weeks}
          x="woche"
          series={[
            { key: "bestellungen", label: "Bestellungen", usual: "ueblich", unusual: "auffaellig" },
          ]}
        />
      </TimeSeriesChartGroup>,
    );

  /** The numbers beside the plot of a lane with these values, a week each. */
  const numbersOf = (values: readonly number[], usual: number | null, zero = true) => {
    const html = renderToStaticMarkup(
      <TimeSeriesChartGroup label="Bestellungen" stretches={[]}>
        <TimeSeriesChart
          label="Suche"
          data={values.map((bestellungen, index) => ({
            woche: new Date(Date.UTC(2026, 0, 5 + index * 7)),
            bestellungen,
            ueblich: usual,
          }))}
          x="woche"
          zero={zero}
          series={[{ key: "bestellungen", label: "Bestellungen", usual: "ueblich" }]}
        />
      </TimeSeriesChartGroup>,
    );
    return [...html.matchAll(/class="sr-only">([\d.]+)</g)].map(([, text]) =>
      Number(text!.replace(".", "")),
    );
  };

  it("gives way for a start in a short line too, whose usual nobody knows yet", () => {
    const numbers = numbersOf([2310, 300, 280, 310, 290, 305, 270, 260, 300, 310], null);
    expect(numbers).toContain(200);
    expect(numbers).toContain(2310);
  });

  it("has room for the usual level on an axis that does not begin at nought", () => {
    expect(Math.max(...numbersOf([40, 60, 50, 55], 100, false))).toBeGreaterThanOrEqual(100);
  });

  it("has its list whole, in the order of the days, and says where nothing is noted", () => {
    const html = lanes();
    const rows = html.split("<li ").slice(1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain("3. bis 5. Nov.");
    expect(rows[0]).toContain("Nichts vermerkt");
    expect(rows[1]).toContain("17. bis 19. Nov.");
    expect(rows[1]).toContain('href="#heft"');
    // The place in the caller's list, whatever the order on the page.
    expect(rows[1]).toContain('data-stretch="0"');
    expect(html).not.toContain("Ohne Tag");
  });

  it("speaks English under an English locale of its own words", () => {
    expect(lanes({ locale: "en-GB" })).toContain("17 bis 19 Nov");
  });

  it("claims nothing before its charts have told", () => {
    const html = lanes();
    // The words stand unseen in the column, for the room they take, and nowhere in the list.
    const list = html.slice(html.indexOf("<ol "));
    expect(list).not.toContain("wie sonst");
    expect(list).not.toContain("nicht bekannt");
    expect(html).not.toContain("<path");
  });

  it("has no list, no key to press and no room for chips where nothing stood out", () => {
    const html = lanes({ stretches: [] });
    expect(html).not.toContain("<button");
    expect(html).not.toContain("data-stretched");
    expect(html).toContain("data-lanes");
  });

  it("leaves a group without stretches as it is, whatever its rows say of the usual", () => {
    const plain = renderToStaticMarkup(
      <TimeSeriesChartGroup label="Bestellungen">
        <TimeSeriesChart
          label="Suche"
          data={weeks}
          x="woche"
          series={[{ key: "bestellungen", label: "Bestellungen" }]}
        />
      </TimeSeriesChartGroup>,
    );
    expect(lanes({ stretches: undefined })).toBe(plain);
    for (const mark of ["data-lanes", "data-stretched", "group-lift", "stretch"])
      expect(plain).not.toContain(mark);
  });
});
