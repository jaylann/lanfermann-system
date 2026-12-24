import { describe, expect, it } from "vitest";

import { textWidth } from "@/internal/text-width";

import {
  besideUsual,
  clearMarks,
  fanOf,
  linesOf,
  marksOf,
  placed,
  rowsOf,
  shortened,
  spread,
} from "./fan-shape";
import type { PlacedEvent } from "./impact";

const run = (...sums: number[]) => ({ sums: [0, ...sums] });

describe("fanOf", () => {
  /** How far the ground reaches after some days, read off its outline. */
  const reach = (fan: ReturnType<typeof fanOf>, day: number) => {
    const points = fan.ground
      .slice(1, -1)
      .split("L")
      .map((point) => point.split(",").map(Number) as [number, number]);
    const upper = points.slice(0, points.length / 2);
    const x = (day / fan.days) * 1000;
    const next = upper.findIndex(([place]) => place >= x - 1e-6);
    const [a, b] = [upper[Math.max(0, next - 1)]!, upper[next]!];
    return b[0] === a[0] ? b[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  };

  it("holds every line that is said to be chance, on every one of its days", () => {
    const chance = [run(4, 9, 3, -2, 11), run(-8, -3, -9), run(1, 1, 2, 3, 5, 14, 9)];
    const fan = fanOf([run(60, 90)], chance);
    for (const { sums } of chance)
      sums.forEach((sum, day) => {
        if (day > 0) expect(reach(fan, day)).toBeLessThanOrEqual(fan.at(Math.abs(sum)) * 1000 + 1);
      });
  });

  it("spans the longest line, and puts nought where all of them start", () => {
    const fan = fanOf([run(10, 30)], [run(1, -1, 1, 2)]);
    expect(fan.days).toBe(4);
    expect(fan.lineOf(run(10, 30))).toMatch(new RegExp(`^M0,${(fan.at(0) * 1000).toFixed(0)}`));
    expect(fan.at(30)).toBe(0);
  });

  it("has no ground without a line in it, and does not fall over nothing", () => {
    expect(fanOf([run(5)], []).ground).toBe("");
    const empty = fanOf([], [run(0, 0)]);
    expect(empty.ground).toBe("");
    expect(empty.at(0)).toBe(0.5);
  });
});

describe("spread", () => {
  it("leaves rows alone that have room", () => {
    expect(spread([0, 40, 90], 30)).toEqual([0, 40, 90]);
  });

  it("moves two that are too near by the same", () => {
    expect(spread([50, 60], 30)).toEqual([40, 70]);
  });

  it("keeps the order and the room of a crowd, around its middle", () => {
    const places = spread([10, 10, 11, 12, 100], 20);
    places
      .slice(1)
      .forEach((place, row) => expect(place - places[row]!).toBeGreaterThanOrEqual(20));
    expect(places[4]).toBe(100);
    expect((places[0]! + places[3]!) / 2).toBeCloseTo(10.75);
  });

  it("carries a push on to the row before", () => {
    expect(spread([0, 25, 26], 20)).toEqual([0, 25, 26].map((_, row) => 17 - 20 + row * 20));
  });
});

describe("marksOf", () => {
  it.each([
    [14, [7, 14]],
    [7, [7]],
    [28, [7, 14, 21, 28]],
    [12, [12]],
    [1, [1]],
  ])("marks %i days", (days, marks) => {
    expect(marksOf(days)).toEqual(marks);
  });
});

describe("rowsOf", () => {
  const event = (key: number, ...sums: number[]) =>
    ({ ...run(...sums), key, id: `e${key}`, amount: sums.at(-1)! }) as unknown as PlacedEvent;
  const rows = (moved: readonly PlacedEvent[], chance: readonly PlacedEvent[]) =>
    rowsOf(moved, chance, fanOf(moved, chance));

  it("names nine, and counts the others at the middle of their ends", () => {
    const moved = Array.from({ length: 12 }, (_, at) => event(at, 5, 120 - at * 10));
    const own = rows(moved, [event(20, 1, -1, 1)]);
    expect(own.map(({ kind }) => kind)).toEqual([
      ...Array.from({ length: 9 }, () => "event"),
      ...["more", "chance"],
    ]);
    const more = own.find(({ kind }) => kind === "more")!;
    expect(more.events).toHaveLength(3);
    expect(more.y).toBeCloseTo(fanOf(moved, [event(20, 1, -1, 1)]).at(20));
    expect(more.x).toBeCloseTo(2 / 3);
  });

  it("stand in the order of what each brought, the falls under chance", () => {
    const own = rows([event(0, 90), event(1, -60), event(2, 30)], [event(3, 4)]);
    expect(own.map(({ id }) => id)).toEqual(["event e0", "event e2", "chance", "event e1"]);
  });

  it("names the usual only where no ground lies around it", () => {
    expect(rows([event(0, 90)], []).map(({ id }) => id)).toEqual(["event e0", "usual"]);
    expect(rows([], [])).toEqual([]);
  });

  it("have names of their own, whatever the caller calls an event", () => {
    const called = ["more", "chance", "usual"].map((id, at) => ({ ...event(at, 90 - at), id }));
    const ids = rows(called, [event(3, 4)]).map(({ id }) => id);
    expect(new Set(ids).size).toBe(4);
  });

  it("take the room they need over and under the drawing", () => {
    const crowd = rows(
      Array.from({ length: 9 }, (_, at) => event(at, 100 - at)),
      [],
    );
    const { tops, over, under } = placed(crowd, 200, 34);
    expect(tops[0]! + over).toBeGreaterThanOrEqual(14);
    expect(tops.at(-1)! + 14).toBeLessThanOrEqual(200 + 24 + under);
  });
});

describe("besideUsual", () => {
  const side = (...ends: number[]) => {
    const moved = ends.map(
      (amount) => ({ ...run(amount / 2, amount), amount }) as unknown as PlacedEvent,
    );
    return besideUsual(fanOf(moved, []), moved, 260);
  };
  it("is where no line runs near its end", () => {
    expect(side(100)).toBe("over");
    expect(side(100, 5)).toBe("under");
    expect(side(-100, -5)).toBe("over");
    expect(side(100, 5, -5)).toBeNull();
  });
});

describe("clearMarks", () => {
  const write = (day: number) => `nach ${day} Tagen`;

  it("keeps them apart at every width, whatever the days", () => {
    for (const days of [2, 3, 4, 7, 8, 10, 14, 21, 28, 30, 45, 56, 60, 90, 120, 180, 360, 365]) {
      const marks = clearMarks(days, "Beginn", write);
      for (let width = 236; width < 1600; width += 7) {
        let end = textWidth("Beginn", 12);
        for (const { day, from } of marks) {
          if (from > width) continue;
          const own = textWidth(write(day), 12);
          const left = day === days ? width - own : (day / days) * width - own / 2;
          expect(left - end, `${day} of ${days} at ${width}px`).toBeGreaterThan(11);
          end = left + own;
        }
      }
    }
  });

  it("always says the last day, and one half way before the others", () => {
    const at = new Map(clearMarks(56, "Beginn", write).map(({ day, from }) => [day, from]));
    expect(at.get(56)).toBe(0);
    expect(at.get(28)!).toBeLessThan(at.get(14)!);
  });
});

describe("shortened", () => {
  const cut = (name: string, room = 280) => shortened(name, "4. Mai", 14, room);
  const press = "Verbrauchermagazin: Testsieger unter zwölf Hofröstereien, und was danach kam";

  it("leaves a name alone that has the room with its day", () => {
    expect(cut("Testsieger im Magazin")).toBe("Testsieger im Magazin");
    expect(linesOf("Testsieger im Magazin", "4. Mai", 14, 280)).toBe(1);
  });

  it("ends at a whole word, without its comma, so that the day still stands on the second line", () => {
    for (let room = 168; room <= 280; room += 8) {
      const name = cut(press, room);
      expect(linesOf(name, "4. Mai", 14, room), `${room}px`).toBeLessThanOrEqual(2);
      if (name !== press) expect(press).toMatch(new RegExp(`^${name.slice(0, -1)}[ ,]`));
    }
  });

  it("cuts a word at a letter only where not even the first one has the room", () => {
    const name = cut("Kaffeeröstereibesichtigungsterminvereinbarung".repeat(3));
    expect(name).toMatch(/^Kaffeeröstereibesichtigung.+…$/);
    expect(linesOf(name, "4. Mai", 14, 280)).toBe(2);
  });
});
