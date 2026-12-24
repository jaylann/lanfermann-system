import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { markWidth } from "./mark-layout";
import { layNames, MOST_NAMED, NAME, NAME_TIERS, nameOf, textWidth } from "./mark-names";
import type { ChartMarker, MarkerFlag } from "./markers";

type Listed = ChartMarker & { key: number; masked?: boolean };

const POINTS = 365;
const xs = Array.from({ length: POINTS }, (_, index) => index / (POINTS - 1));
const DATE = "30. Nov.";
const dates = () => DATE;

/** Named marks on days of a year. */
const on = (days: Record<number, Partial<Listed>>): MarkerFlag<Listed>[] =>
  Object.entries(days).map(([index, marker], key) => {
    const markers = [{ at: 0, label: "Neue Website", key, ...marker }];
    return { index: Number(index), markers, moments: markers };
  });
const spread = (count: number, short = "Neue Website") =>
  on(
    Object.fromEntries(
      Array.from({ length: count }, (_, at) => [Math.round(((at + 0.5) / count) * 364), { short }]),
    ),
  );
const drawn = (flags: readonly MarkerFlag<Listed>[], tier: number) =>
  layNames(flags, xs, dates).find(({ tiers }) => tiers.includes(tier))!;
const tierOf = (width: number) => NAME_TIERS.findLastIndex((from) => from <= width);

describe("the names of marks", () => {
  it("stand all beside their chips, or none", () => {
    const flags = spread(8);
    for (const { names, rows } of layNames(flags, xs, dates)) {
      expect([0, flags.length]).toContain(names.length);
      expect(rows > 0).toBe(names.length > 0);
      expect(rows).toBeLessThanOrEqual(NAME.most);
    }
    // Room for all in a wide plot, for none on a phone.
    expect(drawn(flags, tierOf(1500)).names).toHaveLength(8);
    expect(drawn(flags, 0).names).toHaveLength(0);
  });

  it("have a layout for every width, each once", () => {
    const tiers = layNames(spread(8), xs, dates).flatMap((layout) => layout.tiers);
    expect(tiers.toSorted((a, b) => a - b)).toEqual(NAME_TIERS.map((_, tier) => tier));
  });

  it("are none where more than twelve count", () => {
    const wide = tierOf(1500);
    expect(drawn(spread(MOST_NAMED, "a"), wide).names).toHaveLength(MOST_NAMED);
    expect(drawn(spread(MOST_NAMED + 1, "a"), wide).names).toHaveLength(0);
  });

  it("take one row where they fit in one", () => {
    expect(drawn(on({ 60: {}, 180: {}, 300: {} }), tierOf(1200)).rows).toBe(1);
  });

  it("stand after their chips, and before them towards the plot's end", () => {
    const { names } = drawn(on({ 20: {}, 180: {}, 362: {} }), tierOf(1200));
    const sides = names.toSorted((a, b) => a.index - b.index).map(({ before }) => before);
    expect(sides).toEqual([false, false, true]);
  });

  it("lie under each other's lines the furthest first", () => {
    const { names, rows } = drawn(on({ 340: {}, 348: {}, 356: {} }), tierOf(1000));
    expect(rows).toBeGreaterThan(1);
    expect(names.map(({ row }) => row)).toEqual(
      names.map(({ row }) => row).toSorted((a, b) => b - a),
    );
  });

  it("name every one of a day that counts, and count the rest of it once", () => {
    const [flag] = on({ 180: {} });
    const second = { at: 0, label: "Bericht", key: 1 };
    const minor = { at: 0, label: "Suche", key: 2, minor: true };
    const day = { ...flag!, markers: [...flag!.markers, second] };
    const { names } = layNames([day], xs, dates, { others: () => [minor] }).at(-1)!;
    expect(names.map(({ marker, markers }) => [marker.key, markers.length])).toEqual(
      expect.arrayContaining([
        [0, 2],
        [1, 1],
      ]),
    );
  });

  it("are the short one, or the whole label", () => {
    expect(nameOf({ at: 0, label: "Tickets und Audioguide", short: "Tickets" })).toBe("Tickets");
    expect(nameOf({ at: 0, label: "Tickets und Audioguide" })).toBe("Tickets und Audioguide");
  });

  it("say the day they are given, and are as wide as it", () => {
    const [flag] = on({ 300: {} });
    const [{ marker }] = [{ marker: flag!.markers[0]! }];
    const said = layNames([flag!], xs, ({ key }, index) => `${key}/${index}`).at(-1)!;
    expect(said.names).toEqual([expect.objectContaining({ marker, date: "0/300" })]);
    // Too long for any plot, on either side of its chip.
    expect(layNames([flag!], xs, () => "x".repeat(400)).flatMap(({ names }) => names)).toEqual([]);
  });

  it("reach past the plot's start only as far as they may", () => {
    // Before its chip, since a line stands right after it, and close to the start.
    const flags = on({ 40: {}, 48: { short: "Neue Website mit Kalender" } });
    const wide = tierOf(1400);
    const at = (before?: number) =>
      layNames(flags, xs, dates, { before }).find(({ tiers }) => tiers.includes(wide))!;
    const starts = ({ names }: ReturnType<typeof at>) =>
      names
        .filter(({ before }) => before)
        .map(({ x, marker, markers }) => {
          const chip = x * 1400 - markWidth(markers) / 2 - NAME.gap;
          return chip - textWidth(nameOf(marker)) - NAME.part - textWidth(DATE);
        });
    for (const start of starts(at())) expect(start).toBeGreaterThanOrEqual(-NAME.over.start);
    for (const start of starts(at(0))) expect(start).toBeGreaterThanOrEqual(0);
  });

  it("don't stand over the line of something else that begins beside their chip", () => {
    // Another two rows are there anyway, for the three at the end.
    const flags = on({ 60: {}, 340: {}, 348: {}, 356: {} });
    const wide = tierOf(1200);
    const spans = [{ from: 62, to: 120, marker: flags[0]!.markers[0]! }].map((span) => ({
      ...{ ...span, startsBefore: false, endsAfter: false },
    }));
    const of = (those: typeof spans) => {
      const { names, rows } = layNames(flags, xs, dates, { spans: those }).find(({ tiers }) =>
        tiers.includes(wide),
      )!;
      const { row, before } = names.find(({ index }) => index === 60)!;
      return { row, before, rows };
    };
    expect(of([])).toMatchObject({ row: 0, before: false });
    const aside = of(spans);
    expect(aside.row > 0 || aside.before).toBe(true);
    // No row is added for that.
    expect(aside.rows).toBe(of([]).rows);
  });

  it("have a place that says nothing about a masked value", () => {
    const masked = (value: string) =>
      layNames(
        on({ 100: { value, masked: true }, 130: { value, masked: true }, 160: {} }),
        xs,
        dates,
      );
    const places = (value: string) =>
      masked(value).map(({ tiers, names }) => [
        tiers,
        names.map(({ row, before }) => [row, before]),
      ]);
    expect(places("+9\u202f€")).toEqual(places("+1.234.567\u202f€"));
  });
});

/** The same numbers on every run. */
function seeded(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

describe("names in a crowd", () => {
  const random = seeded(11);
  const words = [
    "Start",
    "Regen",
    "Neue Website",
    "„Stadt am Fluss“ eröffnet",
    "Wochenmagazin",
    "€ 29,00",
  ];
  const crowds = Array.from({ length: 400 }, () => {
    const days = Array.from({ length: 1 + Math.floor(random() * 9) }, () =>
      // Half of them in the last quarter, as things that happen come in clusters.
      Math.floor((random() < 0.5 ? 0.75 + random() / 4 : random()) * (POINTS - 1)),
    );
    return on(
      Object.fromEntries(
        days.map((day) => [day, { short: words[Math.floor(random() * words.length)]! }]),
      ),
    );
  });

  /** Where a chip and its name stand in a plot `width` px wide. */
  const boxOf = (
    { x, marker, markers, before, aside }: ReturnType<typeof drawn>["names"][number],
    width: number,
  ) => {
    const half = markWidth(markers) / 2;
    const long = textWidth(nameOf(marker)) + NAME.part + textWidth(DATE);
    // A chip that steps aside for a line takes its name along.
    const at = x * width + aside;
    return before
      ? { name: [at - half - NAME.gap - long, at - half - NAME.gap], chip: [at - half, at + half] }
      : { name: [at + half + NAME.gap, at + half + NAME.gap + long], chip: [at - half, at + half] };
  };

  it("never touch in a row, are never crossed by a line, and stay by the plot", () => {
    let seen = 0;
    for (const flags of crowds)
      for (const { tiers, names } of layNames(flags, xs, dates))
        for (const tier of tiers) {
          const [from, to] = [NAME_TIERS[tier]!, NAME_TIERS[tier + 1] ?? 1900];
          for (const width of [from, (from + to) / 2, to - 1])
            for (const one of names) {
              seen += 1;
              const box = boxOf(one, width);
              expect(Math.min(...box.name)).toBeGreaterThanOrEqual(-NAME.over.start);
              expect(Math.max(...box.name)).toBeLessThanOrEqual(width + NAME.over.end);
              for (const other of names) {
                if (other === one) continue;
                const its = boxOf(other, width);
                if (other.row === one.row) {
                  const [a, b] = [
                    [...box.name, ...box.chip],
                    [...its.name, ...its.chip],
                  ];
                  expect(Math.max(...a) < Math.min(...b) || Math.min(...a) > Math.max(...b)).toBe(
                    true,
                  );
                }
                // The line of one further out runs down through this row.
                if (other.row > one.row) {
                  const line = other.x * width;
                  expect(line < box.name[0]! || line > box.name[1]!).toBe(true);
                }
              }
            }
        }
    expect(seen).toBeGreaterThan(2000);
  });
});

it("has the same tiers in the styles, each hiding what is not laid out for it", () => {
  const css = readFileSync(join(import.meta.dirname, "../../styles/chart.css"), "utf8");
  const block = css.slice(
    css.indexOf("@utility chart-names"),
    css.indexOf("@property --marks-full"),
  );
  const rules = [
    ...block.matchAll(/@container \(([^)]*)\) \{\s*&:not\(\[data-tiers~="(\d+)"\]\)/g),
  ];
  expect(rules.map(([, , tier]) => Number(tier))).toEqual(NAME_TIERS.map((_, tier) => tier));
  rules.forEach(([, query], tier) => {
    const [from, to] = [NAME_TIERS[tier]!, NAME_TIERS[tier + 1]];
    expect(query).toBe(
      tier === 0
        ? `width < ${to}px`
        : to === undefined
          ? `width >= ${from}px`
          : `${from}px <= width < ${to}px`,
    );
  });
});
