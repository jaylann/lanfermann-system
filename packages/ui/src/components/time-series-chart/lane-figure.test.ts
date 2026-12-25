import { describe, expect, it } from "vitest";

import { chartFormat } from "@/internal/chart/format";
import type { GroupStretch, GroupStretches } from "@/internal/chart/group";
import { signedFormat } from "@/internal/chart/steps";
import type { HeldPoint } from "@/internal/chart/stretches";
import { usualPaint } from "@/internal/chart/usual";

import { type BeyondStyle, type Lane, laneFigure, sumOf } from "./lane-figure";

const held = (value: number | null, usual: number | null, unusual = false): HeldPoint => ({
  value,
  usual,
  unusual,
});

const style: BeyondStyle = {
  signed: signedFormat("de-DE"),
  written: chartFormat("de-DE").written,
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
  index: 0,
  own: { from: "", to: "" },
  from,
  to,
  start: 0,
  end: 1,
  day: "",
});
const atRest: GroupStretches = { placed: [], lit: null, beyond: null, totalSum: 400 };
const read = (from: number, to: number, amount?: number, masked = false): GroupStretches => ({
  placed: [],
  lit: stretch(from, to),
  totalSum: 400,
  beyond: amount === undefined ? null : { amount, masked },
});

const say = (points: readonly HeldPoint[], lanes: GroupStretches, more: Partial<Lane> = {}) =>
  laneFigure(
    {
      points,
      sum: sumOf(points.map(({ value }) => value)),
      role: "part",
      numbers: chartFormat("de-DE"),
      locale: "de-DE",
      words,
      style,
      ...more,
    },
    lanes,
  );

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
    expect(say(points, atRest, { role: "total" } as const).aside).toBeUndefined();
    expect(say(points, { ...atRest, totalSum: null }).aside).toBeUndefined();
    // A share that rounds to nought and is not says so.
    expect(say(points, { ...atRest, totalSum: 40_000 }).aside?.replace(/\s/g, " ")).toBe("< 1 %");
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
    const total = { role: "total" } as const;
    expect(say(points, read(1, 1, 73), total)).toMatchObject({ text: "+73", tone: green });
    // Its own line dips there, or shows nothing.
    expect(say(points, read(2, 2, 73), total)).toMatchObject({ text: "+73", tone: undefined });
    expect(say(points, read(3, 3, 73), total)).toMatchObject({ text: "+73", tone: undefined });
  });

  it("does not write out in the sum what one of its parts hides", () => {
    const total = { role: "total" } as const;
    expect(say(points, read(1, 1, 73, true), total)).toMatchObject({ text: "+40" });
    const masked = { ...total, style: { ...style, masked: { before: "", after: " €" } } };
    expect(say(points, read(1, 1, -73, true), masked)).toMatchObject({ sign: "−" });
  });

  it("gives what stands beside a chart's line neither a share nor the sum's part", () => {
    const beside = { role: undefined };
    expect(say(points, atRest, beside)).toMatchObject({ text: "130", aside: undefined });
    expect(say([held(40, null)], read(0, 0, 73), beside).text).toBe("nicht bekannt");
  });

  it("hides the figure and keeps the sign where it is masked", () => {
    const masked = { style: { ...style, masked: { before: "", after: " €" } } };
    expect(say(points, read(2, 2), masked)).toMatchObject({ sign: "−", masked: { after: " €" } });
    expect(say(points, atRest, masked).aside).toBeUndefined();
  });
});
