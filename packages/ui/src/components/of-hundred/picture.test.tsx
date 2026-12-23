import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { gridOf, MarkKey, Picture, type PictureSize } from "./picture";
import type { MarkRun } from "./share";

const sizes: readonly PictureSize[] = ["md", "lg"];

const draw = (runs: readonly MarkRun[], size: PictureSize = "md", few = false) =>
  renderToStaticMarkup(<Picture runs={runs} size={size} few={few} />);

const boxOf = (html: string) =>
  /viewBox="([^"]+)"/.exec(html)?.[1]?.split(" ").map(Number) as [number, number, number, number];

/** Where the discs of one kind stand, and how thick they are. */
function discsOf(html: string, kind: string) {
  const path = new RegExp(`<path data-mark="${kind}"[^>]*>`).exec(html)?.[0] ?? "";
  const width = Number(/stroke-width="([\d.]+)"/.exec(path)?.[1]);
  return [...path.matchAll(/M([\d.]+) ([\d.]+)h0/g)].map(([, x, y]) => ({
    x: Number(x),
    y: Number(y),
    r: width / 2,
  }));
}

describe("gridOf", () => {
  it("stands in rows of ten up to a hundred", () => {
    for (const count of [1, 9, 10, 13, 48, 88, 100]) expect(gridOf(count, "md").across).toBe(10);
  });

  it("keeps eleven and twelve in one row, with room between them", () => {
    for (const size of sizes) {
      for (const count of [11, 12]) {
        const { across, pitch, start } = gridOf(count, size);
        expect(across).toBe(count);
        expect(pitch).toBeGreaterThan(2 * start);
      }
    }
  });

  it("is as fine as more than a hundred need, in whole pixels", () => {
    for (const size of sizes) {
      for (let count = 101; count <= 1000; count += 1) {
        const { across, pitch } = gridOf(count, size);
        expect(across ** 2).toBeGreaterThanOrEqual(count);
        // A square, but for the row that is not full.
        expect(Math.ceil(count / across)).toBeGreaterThanOrEqual(across - 1);
        expect(Number.isInteger(pitch)).toBe(true);
        expect(pitch).toBeGreaterThanOrEqual(4);
      }
    }
  });
});

describe("Picture", () => {
  it("draws every mark once, inside its box, and as wide whatever it holds", () => {
    for (const size of sizes) {
      const wide = boxOf(draw([{ kind: "lit", count: 1 }], size))[2];
      for (const lit of [1, 3, 12, 34, 100, 137, 620, 1000]) {
        for (const rest of [0, 7, 66, 100, 168]) {
          const html = draw(
            [
              { kind: "lit", count: lit },
              { kind: "rest", count: rest },
            ],
            size,
          );
          const [left, top, width, height] = boxOf(html);
          const discs = [...discsOf(html, "lit"), ...discsOf(html, "rest")];
          expect(discs).toHaveLength(lit + rest);
          expect(new Set(discs.map(({ x, y }) => `${x} ${y}`)).size).toBe(lit + rest);
          expect(width).toBe(wide);
          for (const { x, y, r } of discs) {
            expect(x - r).toBeGreaterThanOrEqual(left);
            expect(x + r).toBeLessThanOrEqual(left + width);
            expect(y - r).toBeGreaterThanOrEqual(top);
            expect(y + r).toBeLessThanOrEqual(top + height);
          }
        }
      }
    }
  });

  it("keeps marks that count apart, however many there are", () => {
    for (const size of sizes) {
      for (const count of [100, 101, 620, 1000]) {
        const [first, second] = discsOf(draw([{ kind: "lit", count }], size), "lit");
        expect(second!.x - first!.x - 2 * first!.r).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("makes the one among hundreds twice as large as a point beside it", () => {
    const html = draw([
      { kind: "lit", count: 1 },
      { kind: "rest", count: 999 },
    ]);
    expect(discsOf(html, "lit")[0]!.r).toBeGreaterThanOrEqual(2 * discsOf(html, "rest")[0]!.r);
  });

  it("never draws a rarer one larger than one of a hundred", () => {
    for (const size of sizes) {
      const one = (of: number) =>
        discsOf(
          draw(
            [
              { kind: "lit", count: 1 },
              { kind: "rest", count: of - 1 },
            ],
            size,
          ),
          "lit",
        )[0]!.r;
      const sizesOf = [100, 101, 120, 170, 480, 1000].map(one);
      expect(sizesOf).toEqual([...sizesOf].sort((a, b) => b - a));
    }
  });

  it("keeps too few small however fine the marks are, and apart", () => {
    for (const count of [6, 100, 315, 1000]) {
      const [few] = discsOf(draw([{ kind: "lit", count }], "md", true), "lit");
      const [full] = discsOf(draw([{ kind: "lit", count }]), "lit");
      expect(few!.r).toBeLessThanOrEqual(full!.r);
      expect(2 * few!.r).toBeLessThan(gridOf(count, "md").pitch);
    }
  });

  it("has the very mark of the picture as its key", () => {
    for (const count of [40, 401]) {
      const runs = [
        { kind: "lit", count },
        { kind: "later", count: 38 },
      ] as const;
      const key = renderToStaticMarkup(<MarkKey runs={runs} kind="lit" few={false} size="md" />);
      expect(discsOf(key, "lit")[0]!.r).toBe(discsOf(draw(runs), "lit")[0]!.r);
      // The room of a full one, so the counts after it stand on one line in every part.
      expect(boxOf(key)).toEqual([0, 0, 9, 9]);
    }
  });

  it("draws those who have not decided as rings, each with whole dashes", () => {
    const html = draw([{ kind: "open", count: 26 }]);
    const path = /<path data-mark="open"[^>]*>/.exec(html)?.[0] ?? "";
    expect(path.match(/M/g)).toHaveLength(26);
    const [dash = 0, gap = 0] =
      /stroke-dasharray="([\d. ]+)"/.exec(path)?.[1]?.split(" ").map(Number) ?? [];
    const r = Number(/a([\d.]+) /.exec(path)?.[1]);
    expect((2 * Math.PI * r) / (dash + gap)).toBeCloseTo(5);
  });

  it("is decoration: the sentence says what it shows", () => {
    expect(draw([{ kind: "lit", count: 5 }])).toContain('aria-hidden="true"');
  });
});
