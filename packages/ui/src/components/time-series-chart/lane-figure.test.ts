import { describe, expect, it } from "vitest";

import { chartFormat } from "@/internal/chart/format";
import type { GroupStretch, GroupStretches } from "@/internal/chart/group";
import { signedFormat } from "@/internal/chart/steps";
import type { HeldPoint } from "@/internal/chart/stretches";
import { usualPaint } from "@/internal/chart/usual";

import { type BeyondStyle, laneFigure } from "./lane-figure";

const held = (value: number | null, usual: number | null, unusual = false): HeldPoint => ({
  value,
  usual,
  unusual,
});

const style: BeyondStyle = {
  signed: signedFormat("de-DE"),
  colors: undefined,
  better: undefined,
  masked: undefined,
};
const words = {
  missing: "Keine Daten",
  countUnknown: "nicht bekannt",
  asUsual: "wie sonst",
  usualAt: (value: string) => `üblich ${value}`,
};
const stretch = (from: number, to: number): GroupStretch => ({
  ...{ index: 0, own: { from: "", to: "" }, from, to, start: 0, end: 1, day: "" },
});
const atRest: GroupStretches = { placed: [], lit: null, told: false, beyond: null, whole: 400 };
const read = (from: number, to: number, amount?: number, masked = false): GroupStretches => ({
  ...{ placed: [], lit: stretch(from, to), told: true, whole: 400 },
  beyond: amount === undefined ? null : { amount, masked },
});

const say = (
  points: readonly HeldPoint[],
  lanes: GroupStretches,
  more: Partial<Parameters<typeof laneFigure>[0]> = {},
) =>
  laneFigure({
    ...{ points, lanes, words, style, locale: "de-DE", total: false },
    sum: points.reduce<number | null>(
      (sum, { value }) => (value === null ? sum : (sum ?? 0) + value),
      null,
    ),
    numbers: chartFormat("de-DE"),
    ...more,
  });

const points = [
  held(40, null),
  held(60, 20, true),
  held(10, 20, true),
  held(20, 21),
  held(null, 20),
];
const [green, red] = [usualPaint("more").text, usualPaint("less").text];

describe("what stands beside a lane", () => {
  it("is its sum and its share of all while nothing is read", () => {
    const { text, aside } = say(points, atRest);
    expect([text, aside?.replace(/\s/, " ")]).toEqual(["130", "33 %"]);
    expect(say(points, atRest, { total: true }).aside).toBeUndefined();
    expect(say(points, { ...atRest, whole: null }).aside).toBeUndefined();
    // A share that rounds to nought and is not says so.
    expect(say(points, { ...atRest, whole: 40_000 }).aside?.replace(/\s/g, " ")).toBe("< 1 %");
    expect(say([held(0, 0)], atRest).aside?.replace(/\s/, " ")).toBe("0 %");
  });

  it("is how much it was beyond its usual while a stretch is read, with its sign", () => {
    expect(say(points, read(1, 1))).toMatchObject({ text: "+40", tone: green, sign: "+" });
    expect(say(points, read(2, 2))).toMatchObject({ text: "−10", tone: red, sign: "−" });
    expect(say(points, read(1, 2))).toMatchObject({ text: "+30", tone: green });
  });

  it("tells as ever, not known and not counted apart", () => {
    expect(say(points, read(3, 4)).text).toBe("wie sonst");
    expect(say(points, read(0, 0)).text).toBe("nicht bekannt");
    expect(say(points, read(4, 4)).text).toBe("Keine Daten");
    expect(say([held(null, null)], atRest).text).toBe("Keine Daten");
    expect(say([held(null, null)], read(0, 0)).words).toBe(true);
  });

  it("adds the parts up for the sum of all, in a colour only where its own line has it", () => {
    const total = { total: true };
    expect(say(points, read(1, 1, 73), total)).toMatchObject({ text: "+73", tone: green });
    // Its own line dips there, or shows nothing.
    expect(say(points, read(2, 2, 73), total)).toMatchObject({ text: "+73", tone: undefined });
    expect(say(points, read(3, 3, 73), total)).toMatchObject({ text: "+73", tone: undefined });
  });

  it("does not write out in the sum what one of its parts hides", () => {
    const total = { total: true };
    expect(say(points, read(1, 1, 73, true), total)).toMatchObject({ text: "+40" });
    const masked = { ...total, style: { ...style, masked: { before: "", after: " €" } } };
    expect(say(points, read(1, 1, -73, true), masked)).toMatchObject({ sign: "−" });
  });

  it("hides the figure and keeps the sign where it is masked", () => {
    const masked = { style: { ...style, masked: { before: "", after: " €" } } };
    expect(say(points, read(2, 2), masked)).toMatchObject({ sign: "−", masked: { after: " €" } });
    expect(say(points, atRest, masked).aside).toBeUndefined();
  });
});
