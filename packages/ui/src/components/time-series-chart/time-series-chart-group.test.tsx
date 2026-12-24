import { type ComponentType, createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";

import { TimeSeriesChart } from "./time-series-chart";
import { TimeSeriesChartGroup } from "./time-series-chart-group";
import { TimeSeriesChartRow, TimeSeriesChartRowItem } from "./time-series-chart-row";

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
  const series = [
    { key: "bestellungen", label: "Bestellungen", usual: "ueblich", unusual: "auffaellig" },
  ] as const;
  const lane = <TimeSeriesChart key="suche" label="Suche" data={weeks} x="woche" series={series} />;
  /** A component of the caller's, which the group does not look into. */
  const Behind = () => lane;
  const listOf = (html: string) => html.slice(html.indexOf("<ol "));
  /** What is seen beside each lane, without the room that is kept for other figures. */
  const saidOf = (html: string) =>
    html
      .split('data-slot="time-series-chart-head"')
      .slice(1)
      .map((head) => /<span class="col-start-1 row-start-1 [^"]*">(.*?)<\/span>/.exec(head)![1]!)
      .map((said) => said.replace(/<[^>]+>/g, ""));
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
        {props.children ?? lane}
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

  it("claims nothing of charts it does not see before they have told", () => {
    const html = lanes({ stretch: 0, children: <Behind /> });
    // The words stand unseen in the column, for the room they take, and nowhere in the list.
    const list = listOf(html);
    expect(list).not.toContain("wie sonst");
    expect(list).not.toContain("nicht bekannt");
    expect(html).not.toContain("<path");
    // A stretch is read, so its sum over the whole time would be the wrong figure.
    expect(saidOf(html)).toEqual([""]);
    expect(saidOf(lanes({ children: <Behind /> }))).toEqual(["406"]);
  });

  it("names no chart in its list while others may still come", () => {
    const whole = (
      <TimeSeriesChart key="all" total label="Insgesamt" {...{ data: weeks, x: "woche", series }} />
    );
    const html = lanes({ stretch: 0, children: [whole, <Behind key="behind" />] });
    // The whole is no part of itself, and its figure without a name would be one of nobody knows what.
    expect(listOf(html)).not.toMatch(/\+\d/);
    expect(listOf(html)).not.toContain("_8rem_");
    // Alone among those it sees, with nothing to come, it is all there is, and needs no name.
    expect(listOf(lanes({ children: whole }))).toMatch(/\+12/);
    expect(listOf(lanes({ children: whole }))).toContain("_8rem_");
  });

  it("says nothing of a stretch beside a chart it does not see that begins on another day", () => {
    const earlier = ["2026-10-19", "2026-10-26", ...weeks.map(({ woche }) => woche)];
    const Post = () => (
      <TimeSeriesChart
        label="Post"
        data={earlier.map((woche) => ({
          woche,
          bestellungen: woche === "2026-11-16" ? 58 : 50,
          ueblich: 50,
          auffaellig: woche === "2026-11-16",
        }))}
        {...{ x: "woche", series }}
      />
    );
    // By the days of the lane it sees the stretch is the third week, and by its own the fifth.
    expect(saidOf(lanes({ stretch: 0, children: [lane, <Post key="post" />] }))).toEqual([
      "+12",
      "",
    ]);
    expect(saidOf(lanes({ children: [lane, <Post key="post" />] }))).toEqual(["406", "308"]);
  });

  it("knows such a row where a Server Component wrote it", () => {
    // There the row itself has run, and the client part it ends in comes as a lazy one.
    const written = TimeSeriesChartRow({
      label: "Rundbriefe",
      children: <TimeSeriesChartRowItem at="2026-11-04">A</TimeSeriesChartRowItem>,
    });
    const arrives = createElement(
      {
        $$typeof: Symbol.for("react.lazy"),
        _payload: null,
        _init: () => written.type as unknown,
      } as unknown as ComponentType,
      { ...(written.props as object), key: "row" },
    );
    const total = (
      <TimeSeriesChart key="all" total label="Insgesamt" {...{ data: weeks, x: "woche", series }} />
    );
    const html = lanes({ stretch: 0, children: [total, lane, arrives] });
    expect(html).toContain('aria-label="Rundbriefe"');
    expect(saidOf(html)).toEqual(["+12", "+12"]);
    expect(html).not.toMatch(/time-series-chart-row-item" class="[^"]*invisible/);
    // What tells the group stays between the two.
    expect(html).toBe(lanes({ stretch: 0, children: [total, lane, written] }));
    expect(html).not.toMatch(/groupRow|grouprow/i);
  });

  it("leaves the caller's figures to a chart of one line", () => {
    const both = (
      <TimeSeriesChart
        label="Suche"
        data={weeks.map((week) => ({ ...week, telefon: 5 }))}
        x="woche"
        series={[...series, { key: "telefon", label: "Telefon" }]}
        beyond={[40]}
      />
    );
    expect(listOf(lanes({ stretch: 0, children: both }))).not.toContain("+40");
    expect(lanes({ stretch: 0, children: both })).not.toContain("+40");
  });

  it("says in its list what the charts among its children had, as they say it once they stand", () => {
    const rows = lanes().split("<li ").slice(1);
    expect(rows[0]).toContain("wie sonst");
    expect(rows[1]).toContain("+12");
    expect(rows[1]).toContain('aria-pressed="false"');
  });

  it("says the figures of the stretch it is given, and not those of the whole time", () => {
    const html = lanes({ stretch: 0 });
    expect(saidOf(html)).toEqual(["+12"]);
    expect(html).toContain('aria-pressed="true"');
    expect(saidOf(lanes({ defaultStretch: 1 }))).toEqual(["wie sonst"]);
    // One that lies nowhere in the range is none.
    expect(saidOf(lanes({ stretch: 2 }))).toEqual(["406"]);
  });

  describe("the figure of the whole", () => {
    /** The whole stood out by 20, of which the search had 12 and the post, as ever, 8. */
    const two = (total: boolean | "own", props: { beyond?: (number | null)[] } = {}) =>
      saidOf(
        lanes({
          stretch: 0,
          children: [
            <TimeSeriesChart
              key="all"
              label="Insgesamt"
              total={total}
              data={weeks.map((week) => ({
                ...week,
                bestellungen: week.bestellungen + 48,
                ueblich: 130,
              }))}
              {...{ x: "woche", series, ...props }}
            />,
            lane,
            <TimeSeriesChart
              key="post"
              label="Post"
              data={weeks.map((week) => ({ ...week, bestellungen: 48, auffaellig: false }))}
              {...{ x: "woche", series }}
            />,
          ],
        }),
      );

    it("is what its parts add up to", () => {
      expect(two(true)).toEqual(["+12", "+12", "wie sonst"]);
    });

    it("is its own line's where that is asked for", () => {
      expect(two("own")).toEqual(["+20", "+12", "wie sonst"]);
    });

    it("is the caller's where one is given", () => {
      expect(two(true, { beyond: [31] })).toEqual(["+31", "+12", "wie sonst"]);
      expect(two("own", { beyond: [null] })).toEqual(["wie sonst", "+12", "wie sonst"]);
    });
  });

  it("takes the caller's figure for a stretch that began before the first point", () => {
    const before = [{ from: "2026-10-20", to: "2026-11-05", label: "Messe" }];
    const early = (beyond?: (number | null | undefined)[]) =>
      lanes({
        stretches: before,
        stretch: 0,
        children: (
          <TimeSeriesChart
            label="Suche"
            data={weeks.map((week) => ({ ...week, auffaellig: true }))}
            beyond={beyond}
            {...{ x: "woche", series }}
          />
        ),
      });
    // Two weeks in October are not on the plot, and nobody added them up.
    expect(saidOf(early())).toEqual(["+10"]);
    expect(saidOf(early([undefined]))).toEqual(["+10"]);
    expect(saidOf(early([174]))).toEqual(["+174"]);
    expect(listOf(early([174]))).toContain("+174");
    expect(listOf(early([null]))).toContain("wie sonst");
  });

  it("has no line for a key where nobody knows what is usual", () => {
    const key = "chart-group-key";
    expect(lanes()).toContain(key);
    const unknown = weeks.map(({ woche, bestellungen }) => ({ woche, bestellungen }));
    const plain = (
      <TimeSeriesChart
        label="Suche"
        data={unknown}
        x="woche"
        series={[{ key: "bestellungen", label: "Bestellungen" }]}
      />
    );
    expect(lanes({ children: plain })).not.toContain(key);
    // Of a chart it does not see nobody can say so yet: the line stays until it has told.
    expect(lanes({ children: <Behind /> })).toContain(key);
  });

  it("places a row of one's own on the days of its charts", () => {
    const html = lanes({
      children: [
        lane,
        <TimeSeriesChartRow key="row" label="Rundbriefe">
          <TimeSeriesChartRowItem at="2026-11-04">A</TimeSeriesChartRowItem>
          <TimeSeriesChartRowItem at="2026-11-29">B</TimeSeriesChartRowItem>
          <TimeSeriesChartRowItem at="2026-12-24">C</TimeSeriesChartRowItem>
        </TimeSeriesChartRow>,
      ],
    });
    const items = html.split('data-slot="time-series-chart-row-item"').slice(1);
    // In the middle of the first and of the last of four weeks; the third is out of their range.
    expect(items.map((item) => /left:([\d.]+%)/.exec(item)?.[1])).toEqual(["12.5%", "87.5%"]);
    expect(html).toContain('aria-label="Rundbriefe"');
    // It is no chart that may still come: the figures are said beside it.
    expect(saidOf(html)).toEqual(["406"]);
  });

  it("keeps the height of such a row until its days are known", () => {
    const html = lanes({
      children: [
        <Behind key="behind" />,
        <TimeSeriesChartRow key="row" label="Rundbriefe">
          <TimeSeriesChartRowItem at="2026-11-04">A</TimeSeriesChartRowItem>
        </TimeSeriesChartRow>,
      ],
    });
    expect(html).toMatch(/time-series-chart-row-item" class="[^"]*invisible/);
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
