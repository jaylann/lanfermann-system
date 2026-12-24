import { describe, expect, it } from "vitest";

import { fanOf, marksOf, spread } from "./fan-shape";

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
