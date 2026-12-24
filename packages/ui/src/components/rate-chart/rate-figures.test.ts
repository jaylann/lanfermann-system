import { describe, expect, it } from "vitest";

import {
  asideOf,
  FIGURE,
  FIGURE_WIDTHS,
  figuresOf,
  figureWidth,
  OUT,
  struckBy,
} from "./rate-figures";
import { courseOf, type RateStretch } from "./rate-reading";
import { busy, holes, months, shop, tiny, weeks } from "./story-data";

const read = (data: readonly RateStretch[]) => courseOf(data, { zone: "Europe/Berlin" });

describe("the figures in the plot", () => {
  const height = 190;
  const place = ({ domain: [low, high] }: ReturnType<typeof read>) => {
    const up = (share: number) => (share - low) / (high - low);
    return up;
  };

  it("name the furthest of each run beyond chance, on its own side", () => {
    const course = read(shop);
    const figures = figuresOf(course.stretches, place(course), height);
    expect(figures.map(({ one, side }) => [one.index, side]).toSorted()).toEqual(
      [
        [1, "above"],
        [3, "above"],
        [5, "below"],
        [8, "below"],
      ].toSorted(),
    );
  });

  it("never lie on the ground of a neighbour, nor on one another", () => {
    for (const data of [shop, holes, weeks, months, tiny, busy]) {
      const course = read(data);
      const up = place(course);
      const figures = figuresOf(course.stretches, up, height);
      /** From where to where one reaches across a plot `width` px wide. */
      const box = ({ one, free }: (typeof figures)[number], width: number) => {
        const middle = one.x * width + asideOf(free, width);
        return [middle - FIGURE / 2, middle + FIGURE / 2] as const;
      };
      for (const width of [240, ...FIGURE_WIDTHS.slice(1), 1200]) {
        const shown = figures.filter((one) => one.from <= width);
        for (const [index, figure] of shown.entries()) {
          const { one, side } = figure;
          const [from, to] = box(figure, width);
          expect(from).toBeGreaterThanOrEqual(-0.01);
          expect(to).toBeLessThanOrEqual(width + 0.01);
          // Its mark is over or under it.
          expect(one.x * width).toBeGreaterThanOrEqual(from - 0.01);
          expect(one.x * width).toBeLessThanOrEqual(to + 0.01);
          for (const other of course.stretches) {
            const at = other.x * width;
            if (!other.room || at < from + 0.01 || at > to - 0.01) continue;
            const way = side === "above" ? 1 : -1;
            const edge = way * up(side === "above" ? other.room.high : other.room.low);
            expect(edge * height).toBeLessThanOrEqual(way * up(one.share!) * height + OUT + 0.01);
          }
          for (const other of shown.slice(index + 1)) {
            const level = Math.abs(up(one.share!) - up(other.one.share!)) * height;
            if (other.side !== side || level > 20) continue;
            const [a, b] = box(other, width);
            expect(b <= from + 0.01 || a >= to - 0.01).toBe(true);
          }
        }
      }
    }
  });

  it("have the room their longest text takes, and never less than a share does", () => {
    expect(figureWidth([])).toBe(FIGURE);
    expect(figureWidth(["10,6 %", "0,31 %", "< 0,1 %"])).toBe(FIGURE);
    expect(figureWidth(["98,7 %", "174,6 %"])).toBeGreaterThan(FIGURE);
    // Two of them no longer stand side by side where two narrower ones do.
    const course = read(shop);
    const shown = (wide: number) =>
      figuresOf(course.stretches, place(course), height, wide).filter(({ from }) => from === 0);
    expect(shown(110).length).toBeLessThan(shown(FIGURE).length);
  });

  it("give way to a level that would run through them, and to no other", () => {
    const course = read(shop);
    const up = place(course);
    const figures = figuresOf(course.stretches, up, height);
    const struck = (px: number) =>
      struckBy(up(course.stretches[3]!.share!) + px / height, figures, up, height);
    // Its figure stands 10 to 22px over the mark of 10,6 %.
    expect([-3, 0, 3, 9, 16, 23, 25].map((px) => struck(px).includes(3))).toEqual([
      ...[false, false, true, true, true, true, false],
    ]);
    // Under it on the other side.
    const low = up(course.stretches[5]!.share!) * height;
    expect(struckBy((low - 16) / height, figures, up, height)).toContain(5);
    expect(struckBy((low + 16) / height, figures, up, height)).not.toContain(5);
  });

  it("stand aside where the ground comes up on one side of their mark", () => {
    const course = read(holes);
    const { free, from } = figuresOf(course.stretches, place(course), height).find(
      ({ one }) => one.index === 10,
    )!;
    expect(from).toBeLessThanOrEqual(640);
    expect(asideOf(free, Math.max(240, from))).toBeLessThan(0);
    expect(asideOf(free, 2000)).toBe(0);
  });
});
