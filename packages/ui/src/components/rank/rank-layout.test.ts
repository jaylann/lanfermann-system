import { describe, expect, it } from "vitest";

import {
  breakShape,
  hasRoom,
  markedPlaces,
  rankLayout,
  type RankPlace,
  type RankReach,
  type RankSize,
  rankSizes,
  scaleNumber,
  standingOf,
} from "./rank-layout";

const SIZES: RankSize[] = ["sm", "md", "lg"];

/** What is drawn at `width`: the marks that have room there, our disc, and the way. */
function drawnAt(
  { place, of, reach }: { place: RankPlace; of: number; reach?: RankReach },
  size: RankSize,
  width: number = rankSizes[size].least,
) {
  const layout = rankLayout(standingOf(place, of, reach), size)!;
  const marks = layout.marks
    .filter((mark) => hasRoom(mark, width))
    .map((mark) => ({ ...mark, at: mark.at.at(width) }));
  return {
    ...layout,
    own: layout.own.at(width),
    way:
      layout.way && hasRoom(layout.way, width)
        ? {
            from: layout.way.from.at(width),
            to: layout.way.to.at(width),
            tail: layout.way.tail && {
              from: layout.way.tail.from.at(width),
              to: layout.way.tail.to.at(width),
            },
          }
        : null,
    breaks: layout.breaks.map(({ at, isOnWay }) => ({ at: at.at(width), isOnWay })),
    words: layout.words?.at(width) ?? null,
    marks,
    places: (kind: string) => marks.filter((mark) => mark.kind === kind).map((mark) => mark.place),
  };
}

const FIELDS = [1, 2, 3, 5, 7, 10, 11, 14, 28, 60, 99, 340, 1000, 4200, 250_000];
const placesOf = (of: number) => [
  ...new Set([1, 1.4, 1.6, 2, 2.5, of / 3, of / 2, of - 1, of - 0.6, of - 0.4, of, of + 1, of * 9]),
];
const reachesOf = (of: number): (RankReach | undefined)[] => [
  undefined,
  1,
  2,
  Math.ceil(of / 4),
  of - 1,
  of,
  [1, Math.ceil(of / 3)],
  [of - 2, of - 1],
  [Math.ceil(of / 3), of],
];

/** Every place in every list with every reach. */
const standings = FIELDS.flatMap((of) =>
  [...placesOf(of).filter((place) => place >= 1), "beyond" as const].flatMap((place) =>
    reachesOf(of).map((reach) => ({ place, of, reach })),
  ),
);
/** Each of them at each size and some widths. */
const cases = SIZES.flatMap((size) =>
  (size === "sm" ? [rankSizes.sm.least] : [rankSizes[size].least, 333, 471.5, 1200]).flatMap(
    (width) => standings.map((standing) => ({ size, width, ...standing })),
  ),
);

describe("where the marks of a rank stand", () => {
  it("is nowhere where nobody knows the place", () => {
    for (const size of SIZES) expect(rankLayout(standingOf(null, 10, 3), size)).toBeNull();
  });

  it("keeps every mark, the way and the break inside the drawing", () => {
    const outside = cases.filter(({ size, width, ...given }) => {
      const c = rankSizes[size];
      const { own, way, breaks, marks, words } = drawnAt(given, size, width);
      const ends = [
        ...marks.flatMap(({ at, size: across }) => [at - across / 2, at + across / 2]),
        own - c.disc / 2,
        own + c.disc / 2,
        ...(way === null ? [] : [way.from, way.to]),
        ...breaks.flatMap(({ at }) => [
          at - breakShape(size).width / 2,
          at + breakShape(size).width / 2,
        ]),
        ...(words === null ? [] : [words]),
      ];
      return ends.some((x) => !Number.isFinite(x) || x < -0.01 || x > width + 0.01);
    });
    expect(outside).toEqual([]);
  });

  it("lets no two marks touch", () => {
    const touching = cases.filter(({ size, width, ...given }) => {
      const { own, marks, way, breaks } = drawnAt(given, size, width);
      const c = rankSizes[size];
      const around = (at: number, across: number) => ({
        from: at - across / 2,
        to: at + across / 2,
      });
      const all = [
        ...marks.map((mark) => around(mark.at, mark.size)),
        around(own, c.disc),
        ...(way ? [way] : []),
        ...(way?.tail ? [way.tail] : []),
        ...breaks.map(({ at }) => around(at, breakShape(size).width)),
      ].sort((a, b) => a.from - b.from);
      return all.some((one, i) => {
        const next = all[i + 1];
        return next !== undefined && next.from - one.to < 0.8;
      });
    });
    expect(touching).toEqual([]);
  });

  it("draws a ring for whatever is within reach, and an arrow where it has room", () => {
    const wrong = cases.filter(({ size, width, ...given }) => {
      const { reach, of } = standingOf(given.place, given.of, given.reach);
      const { way, places } = drawnAt(given, size, width);
      if (!reach) return way !== null || places("ring").length > 0;
      const nearest = reach.best > of ? reach.last : Math.min(reach.last, of);
      if (places("ring").at(-1) !== nearest) return true;
      return way !== null && way.to - way.from < rankSizes[size].way - 0.2;
    });
    expect(wrong).toEqual([]);
  });

  it("has an arrow from the next place on in a card, from the second in a table", () => {
    expect(drawnAt({ place: 3, of: 10, reach: 2 }, "lg").way).not.toBeNull();
    expect(drawnAt({ place: 3, of: 10, reach: 2 }, "md").way).not.toBeNull();
    expect(drawnAt({ place: 3, of: 10, reach: 2 }, "sm").way).toBeNull();
    expect(drawnAt({ place: 3, of: 10, reach: 1 }, "sm").way).not.toBeNull();
    // Closer than that there is the ring and our disc, and nothing between them.
    expect(drawnAt({ place: 3.6, of: 10, reach: 3 }, "lg").way).toBeNull();
    expect(drawnAt({ place: 3.6, of: 10, reach: 3 }, "lg", 640).way).not.toBeNull();
  });

  it("keeps the ring of a near goal whole, clear of our disc and no further than that", () => {
    for (const size of SIZES)
      for (const of of [5, 10, 14, 28, 60])
        for (let tenths = 11; tenths <= of * 10; tenths += 1) {
          const place = tenths / 10;
          const reach = Math.ceil(place) - 1;
          const { own, marks } = drawnAt({ place, of, reach }, size);
          const ring = marks.find((mark) => mark.kind === "ring")!;
          const { disc, near } = rankSizes[size];
          const beside = (disc + ring.size) / 2 + near;
          const exact = drawnAt({ place, of }, size).own;
          const say = `${place} of ${of} at ${size}`;
          expect(own - ring.at, say).toBeGreaterThanOrEqual(beside - 0.01);
          // Either it stands at its place, or right beside the ring.
          if (size === "sm" && Math.abs(own - exact) > 0.01)
            expect(own - ring.at, say).toBeCloseTo(beside, 5);
        }
  });

  it("leaves the ring at its place, however near our disc is", () => {
    // At `sm` alone: elsewhere the list begins further in where a ring stands at its first place.
    const { marks } = drawnAt({ place: 10, of: 10 }, "sm");
    for (const [place, reach] of [
      [1.4, 1],
      [3.6, 3],
    ] as const) {
      const near = drawnAt({ place, of: 10, reach }, "sm").marks;
      const ring = near.find((mark) => mark.kind === "ring")!;
      expect(ring.at).toBeCloseTo(marks.find((mark) => mark.place === reach)!.at, 5);
    }
  });

  it("moves both ends of a stretch where the end of the list pushes our disc against it", () => {
    for (const [size, place, of, reach] of [
      ["sm", 13.4, 14, [12, 13]],
      ["sm", 19.4, 20, [17, 19]],
      ["md", 22.4, 23, [21, 22]],
      ["lg", 27.4, 28, [26, 27]],
    ] as const) {
      const { marks, places, words } = drawnAt({ place, of, reach }, size);
      expect(places("ring"), `${place} of ${of}`).toEqual([...reach]);
      const [first, nearest] = marks.filter((mark) => mark.kind === "ring");
      const clear = first!.size + rankSizes[size].near - 0.01;
      expect(nearest!.at - first!.at).toBeGreaterThanOrEqual(clear);
      expect(words).toBeCloseTo(first!.at - first!.size / 2, 5);
    }
  });

  it("keeps our disc off the ring down to the narrowest card", () => {
    for (const size of ["md", "lg"] as const)
      for (const { place, of, reach } of standings) {
        const { own, marks } = drawnAt({ place, of, reach }, size, rankSizes[size].floor);
        const ring = marks.findLast((mark) => mark.kind === "ring");
        if (ring) expect(own - ring.at).toBeGreaterThan((rankSizes[size].disc + ring.size) / 2);
      }
  });

  it("draws the first ring of a stretch in the narrowest card only where it is clear of the nearest", () => {
    const { floor, least } = rankSizes.lg;
    const stretch = { place: 3, of: 20, reach: [1, 2] as const };
    expect(drawnAt(stretch, "lg", floor).places("ring")).toEqual([2]);
    expect(drawnAt(stretch, "lg", least).places("ring")).toEqual([1, 2]);
    for (const size of ["md", "lg"] as const)
      for (const given of standings) {
        const both = drawnAt(given, size, rankSizes[size].floor).marks.filter(
          (mark) => mark.kind === "ring",
        );
        if (both.length === 2)
          expect(both[1]!.at - both[0]!.at).toBeGreaterThanOrEqual(both[0]!.size);
      }
  });

  it("marks the first place before a stretch as soon as the card is wide enough", () => {
    const stretch = { place: 40, of: 60, reach: [2, 20] as const };
    expect(drawnAt(stretch, "lg", 280).places("stop")).not.toContain(1);
    expect(drawnAt(stretch, "lg", 900).places("stop")).toContain(1);
  });

  it("marks the first place wherever neither our disc nor a ring stands beside it", () => {
    const first = (place: number, of: number, reach?: RankReach) =>
      SIZES.map((size) => drawnAt({ place, of, reach }, size).marks[0]?.place);
    expect(first(11, 60, 10)).toEqual([1, 1, 1]);
    expect(first(9, 28, [3, 6])).toEqual([1, 1, 1]);
    expect(first(3.6, 10, 3)).toEqual([1, 1, 1]);
  });

  it("stands the mark of the first place on the edge", () => {
    for (const size of ["md", "lg"] as const) {
      const c = rankSizes[size];
      const edge = (given: { place: number; of: number; reach?: RankReach }) => {
        const { marks, own } = drawnAt(given, size, 400);
        return Math.min(...marks.map((m) => m.at - m.size / 2), own - c.disc / 2);
      };
      expect(edge({ place: 1, of: 10 })).toBe(0);
      expect(edge({ place: 6.4, of: 10, reach: [1, 4] })).toBe(0);
      expect(edge({ place: 6.4, of: 10, reach: 3 })).toBe(0);
      expect(edge({ place: 1.4, of: 10, reach: 1 })).toBe(0);
      expect(drawnAt({ place: 6.4, of: 10, reach: [1, 4] }, size).words).toBe(0);
    }
  });

  it("stands a place on one line down the column of a table, whatever its row draws", () => {
    const at = (place: RankPlace, reach?: RankReach) =>
      drawnAt({ place, of: 10, reach }, "sm").marks.find((mark) => mark.place === 9)?.at;
    expect(at(1)).toBe(at(7.9, 4));
    expect(at(1)).toBe(at("beyond"));
    expect(at(1)).toBe(at(27, 9));
  });

  it("never lets the one before the last pass for the last", () => {
    for (const size of SIZES)
      for (const of of [3, 10, 14, 28, 60, 340]) {
        const { own, marks } = drawnAt({ place: of - 1, of }, size);
        const last = marks.find((mark) => mark.place === of);
        expect(last, `${of} at ${size}`).toBeDefined();
        expect(last!.at).toBeGreaterThan(own);
      }
    // A mean that rounds to the last one stands on it.
    expect(drawnAt({ place: 13.8, of: 14 }, "sm").places("stop")).not.toContain(14);
  });

  it("draws no arrow without its shaft in a card as narrow as the smallest phone's", () => {
    for (const size of ["md", "lg"] as const)
      for (const { place, of, reach } of standings)
        for (let width = rankSizes[size].floor; width < rankSizes[size].least; width += 10) {
          const { way } = drawnAt({ place, of, reach }, size, width);
          if (way && !way.tail)
            expect(way.to - way.from).toBeGreaterThan(rankSizes[size].head + rankSizes[size].line);
        }
  });

  it("breaks the list before a place past its end", () => {
    for (const size of SIZES) {
      const c = rankSizes[size];
      const { own, breaks, way, marks } = drawnAt({ place: 27, of: 10, reach: 10 }, size);
      const goal = marks.find((mark) => mark.kind === "ring");
      expect(own - goal!.at).toBeCloseTo(c.past, 5);
      // The way shows on both sides of the one break: an arrow, and a piece as long as it is thick.
      expect(breaks).toHaveLength(1);
      expect(way!.to - way!.from).toBeGreaterThan(c.head + c.line);
      expect(way!.to).toBeLessThan(breaks[0]!.at);
      expect(way!.tail!.from).toBeGreaterThan(breaks[0]!.at);
      expect(way!.tail!.to - way!.tail!.from).toBeGreaterThan(c.line);
      expect(drawnAt({ place: 10, of: 10 }, size).breaks).toEqual([]);
    }
  });

  it("breaks the list and the way where the goal is past the end as well", () => {
    for (const size of SIZES) {
      const { own, breaks, way, marks, places } = drawnAt({ place: 63, of: 10, reach: 22 }, size);
      const goal = marks.find((mark) => mark.kind === "ring")!.at;
      expect(places("ring")).toEqual([22]);
      expect(breaks.map(({ isOnWay }) => isOnWay)).toEqual([false, true]);
      expect(breaks[0]!.at).toBeLessThan(goal);
      expect(breaks[1]!.at).toBeGreaterThan(goal);
      expect(breaks[1]!.at).toBeLessThan(own);
      expect(way).toBeNull();
    }
  });

  it("marks a stretch within reach at both ends in a long list", () => {
    expect(drawnAt({ place: 212, of: 340, reach: [100, 150] }, "lg").places("ring")).toEqual([
      100, 125, 150,
    ]);
    expect(drawnAt({ place: 212, of: 340, reach: [110, 160] }, "lg").places("ring")).toEqual([
      110, 160,
    ]);
  });

  it("draws rings side by side whole, or a stretch by its two ends", () => {
    const rings = (of: number, reach: RankReach, size: RankSize) =>
      drawnAt({ place: of - 2, of, reach }, size)
        .marks.filter((mark) => mark.kind === "ring")
        .map((mark) => [mark.place, mark.size]);
    expect(rings(10, [2, 4], "sm")).toEqual([2, 3, 4].map((place) => [place, 7]));
    expect(rings(28, [3, 6], "lg")).toEqual([3, 6].map((place) => [place, 12]));
    // Two ends side by side get smaller, by whole px all round, so that they stay on the line.
    expect(rings(28, [5, 6], "lg")).toEqual([5, 6].map((place) => [place, 8]));
    expect(rings(14, [9, 10], "sm")).toEqual([9, 10].map((place) => [place, 5]));
    for (const { size, width, ...given } of cases)
      for (const mark of drawnAt(given, size, width).marks)
        if (mark.kind === "ring") expect((rankSizes[size].disc - mark.size) % 2).toBe(0);
  });

  it("numbers every place of ten, and the round ones of more", () => {
    const numbers = (place: RankPlace, of: number, width: number = rankSizes.lg.least) =>
      rankLayout(standingOf(place, of), "lg")!
        .numbers.filter((one) => hasRoom(one, width))
        .map((one) => one.place);
    expect(numbers(3, 10)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(numbers(27, 10)).toHaveLength(10);
    // 40 would stand under a 38 and read as its number, until the two are far enough apart.
    expect(numbers(38, 60)).toEqual([1, 10, 20, 30, 50, 60]);
    expect(numbers(38, 60, 480)).toEqual([1, 10, 20, 30, 40, 50, 60]);
    expect(numbers(5.02, 28)).toContain(5);
    expect(numbers(9, 28)).toEqual([1, 5, 15, 20, 25, 28]);
    expect(numbers(9, 28, 480)).toEqual([1, 5, 10, 15, 20, 25, 28]);
    expect(rankLayout(standingOf(3, 10), "md")!.numbers).toEqual([]);
    expect(numbers(1, 1)).toEqual([]);
  });

  it("stands the number of our own place under our disc, also where a near goal moves that", () => {
    const { own, marks, numbers } = drawnAt({ place: 10, of: 60, reach: 9 }, "lg");
    const ten = numbers.find((one) => one.place === 10)!.at.at(rankSizes.lg.least);
    expect(ten).toBeCloseTo(own, 5);
    expect(ten - marks.find((mark) => mark.kind === "ring")!.at).toBeGreaterThan(14);
  });

  it("keeps the number of our own place clear of those beside it", () => {
    const close = [220, 250, 280, 333, 640].flatMap((width) =>
      [14, 28, 60, 99, 100, 340, 1000, 4200].flatMap((of) =>
        markedPlaces(of, 270, 26).flatMap((place) => {
          if (place === 1) return [];
          const shown = rankLayout(standingOf(place, of, place - 1), "lg")!
            .numbers.filter((one) => hasRoom(one, width))
            .map((one) => ({ place: one.place, at: one.at.at(width) }));
          const i = shown.findIndex((one) => one.place === place);
          const wide = (n: number) => String(n).length * scaleNumber.digit;
          return [shown[i - 1], shown[i + 1]].flatMap((other) =>
            i >= 0 &&
            other &&
            Math.abs(other.at - shown[i]!.at) < (wide(other.place) + wide(place)) / 2
              ? [`${place} and ${other.place} of ${of} at ${width}`]
              : [],
          );
        }),
      ),
    );
    expect(close).toEqual([]);
  });
});

describe("what is within reach", () => {
  const reachOf = (place: RankPlace, reach?: RankReach, of = 10) =>
    standingOf(place, of, reach).reach;

  it("is cut to what lies above the place", () => {
    expect(reachOf(3, [1, 5])).toEqual({ best: 1, last: 2 });
    expect(reachOf(3.6, [1, 5])).toEqual({ best: 1, last: 3 });
    expect(reachOf(3, 3)).toBeNull();
    expect(reachOf(3, 5)).toBeNull();
    expect(reachOf(1, 1)).toBeNull();
    expect(reachOf(1.4, 1)).toEqual({ best: 1, last: 1 });
  });

  it("takes a stretch either way round, and a place past the end", () => {
    expect(reachOf(8, [4, 2])).toEqual({ best: 2, last: 4 });
    expect(reachOf(63, 22)).toEqual({ best: 22, last: 22 });
    expect(reachOf("beyond", [8, 10])).toEqual({ best: 8, last: 10 });
  });

  it("is nothing where nobody knows the place, or the reach is no number", () => {
    expect(reachOf(null, 3)).toBeNull();
    expect(reachOf(8)).toBeNull();
    expect(reachOf(8, Number.NaN)).toBeNull();
  });
});

describe("a standing", () => {
  it("knows a place past the end from one on the list", () => {
    expect(standingOf(10, 10).isPast).toBe(false);
    expect(standingOf(10.2, 10).isPast).toBe(true);
    expect(standingOf("beyond", 10)).toMatchObject({ isPast: true, place: "beyond" });
  });

  it("holds against numbers that are none", () => {
    expect(standingOf(Number.NaN, 10).place).toBeNull();
    // A 0 is how many a source says "not ranked", and must not come first.
    expect(standingOf(0, 10).place).toBeNull();
    expect(standingOf(-3, 10).place).toBeNull();
    expect(standingOf(3, 10, null).reach).toBeNull();
    expect(standingOf(3, Number.NaN).of).toBe(1);
    expect(standingOf(3, 0).of).toBe(1);
  });
});

describe("the places that are marked", () => {
  it("are all of them while they fit, then the round ones, always with both ends", () => {
    expect(markedPlaces(1, 200, 10)).toEqual([1]);
    expect(markedPlaces(5, 200, 10)).toEqual([1, 2, 3, 4, 5]);
    expect(markedPlaces(60, 240, 10)).toEqual([1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60]);
    expect(markedPlaces(28, 100, 10)).toEqual([1, 5, 10, 15, 20, 25, 28]);
  });

  it("never stand closer than they may, however long the list is", () => {
    for (const of of [2, 9, 33, 101, 777, 12_345, 3_000_000]) {
      const places = markedPlaces(of, 200, 10);
      expect(places[0]).toBe(1);
      expect(places.at(-1)).toBe(of);
      places.slice(1).forEach((place, i) => {
        expect(((place - places[i]!) * 200) / (of - 1)).toBeGreaterThanOrEqual(10);
      });
    }
  });
});
